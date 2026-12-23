"use server";

import { refreshPublicContent } from "@/lib/public-cache";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasUpload, resolveImageField, uploadPublicImage } from "@/lib/uploads";
import { findOrCreateCity } from "@/lib/cities";
import { slugify } from "@/lib/utils";
import { missingVerificationFields } from "@/lib/verification";

/**
 * כל הפעולות כאן משתמשות ב-admin client (service role) בכוונה —
 * status/tier/is_featured/boost_score נעולים ל-authenticated ברמת
 * העמודה (0009_rls.sql), וזה כולל אדמינים: profiles.role='admin'
 * לא הופך את חיבור ה-DB לתפקיד Postgres שונה. requireStaff() הוא
 * קו ההגנה בפועל כאן, ולכן הוא הדבר הראשון בכל פעולה.
 */

/** פענוח שדה השעות מהטופס. קלט לא תקין מוחזר כרשימה ריקה ולא מפיל
    את היצירה — עסק בלי שעות עדיף על טופס שנכשל. */
function parseHours(raw: FormDataEntryValue | null) {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (h) => typeof h?.dayOfWeek === "number" && typeof h?.isClosed === "boolean",
    ) as { dayOfWeek: number; isClosed: boolean; opensAt: string; closesAt: string }[];
  } catch {
    return [];
  }
}

/**
 * הודעת שגיאה שמנהל יכול לפעול לפיה, במקום הודעת Postgres גולמית.
 * שגיאות מהטריגרים/פונקציות של 0021 כבר כתובות בעברית ועוברות כמו שהן.
 */
function explainDbError(error: { code?: string; message?: string } | null | undefined, fallback = "השמירה נכשלה. נסו שוב."): string {
  if (!error) return fallback;
  const msg = error.message ?? "";
  if (/[\u0590-\u05FF]/.test(msg)) return msg;
  if (error.code === "23503" && msg.includes("city")) return "העיר שנבחרה כבר לא קיימת. בחרו עיר מהרשימה או הוסיפו אותה מחדש.";
  if (error.code === "23503") return "אחד הפריטים שנבחרו (עיר או קטגוריה) כבר לא קיים. רעננו את העמוד ונסו שוב.";
  if (error.code === "23505") return "כבר קיים פריט עם הפרטים האלה. בדקו שהחברה לא נוספה כבר.";
  if (error.code === "22P02") return "אחד השדות מכיל ערך לא תקין. בדקו את הטלפון, הקואורדינטות והמספרים.";
  return `${fallback} (${msg})`;
}

/** קטגוריות מהטופס: רשימה בלי כפילויות, וראשית שחייבת להיות אחת מהן. */
function cleanCategorySelection(ids: unknown[], primary: unknown) {
  const unique = [...new Set(ids.map((v) => String(v ?? "").trim()).filter(Boolean))];
  const primaryId = typeof primary === "string" && unique.includes(primary) ? primary : unique[0] ?? null;
  return { ids: unique, primaryId };
}

/**
 * כתיבת הקטגוריות של חברה בפעולה אטומית אחת (set_business_categories,
 * 0021). מחיקה והכנסה בשתי קריאות השאירו חלון שבו לחברה אין קטגוריה,
 * ואם הקריאה השנייה נכשלה — היא נשארה כך.
 */
async function saveCategories(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  businessId: string,
  selection: { ids: string[]; primaryId: string | null },
) {
  const { error } = await supabase.rpc("set_business_categories", {
    p_business_id: businessId,
    p_category_ids: selection.ids,
    p_primary_id: selection.primaryId,
  });
  if (!error || (error.code !== "PGRST202" && error.code !== "42883")) return error;

  // מסד בלי מיגרציה 0021: אותה כתיבה בשלושה צעדים (לא אטומית). מוחקים
  // רק את מה שהוסר, מעדכנים ראשית ומוסיפים חדשות — כך כשל באמצע לא
  // משאיר את החברה בלי אף קטגוריה.
  const { error: delErr } = selection.ids.length
    ? await supabase.from("business_categories").delete().eq("business_id", businessId)
        .not("category_id", "in", `(${selection.ids.join(",")})`)
    : await supabase.from("business_categories").delete().eq("business_id", businessId);
  if (delErr) return delErr;
  if (!selection.ids.length) return null;
  const { error: upErr } = await supabase.from("business_categories").upsert(
    selection.ids.map((id) => ({ business_id: businessId, category_id: id, is_primary: id === selection.primaryId })),
    { onConflict: "business_id,category_id" },
  );
  return upErr;
}

/** עיר מהטופס: מזהה עיר קיימת, או שם עיר חדשה שנוצרת (או נמצאת) כאן. */
async function resolveCity(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  cityId: unknown,
  newCityName: unknown,
): Promise<{ ok: true; id: string | null } | { ok: false; error: string }> {
  const id = String(cityId ?? "").trim();
  if (id) return { ok: true, id };
  const name = String(newCityName ?? "").trim();
  if (!name) return { ok: true, id: null };
  const city = await findOrCreateCity(supabase, name);
  if (!city.ok) return { ok: false, error: `עיר: ${city.error}` };
  if (city.created) {
    refreshPublicContent();
    revalidatePath("/admin/categories");
    revalidatePath("/", "layout");
  }
  return { ok: true, id: city.id };
}

/** רענון כל מה שמושפע משינוי סטטוס של עסק — כולל העמוד הציבורי שלו. */
function refreshBusiness(slug?: string | null) {
  refreshPublicContent();
  revalidatePath("/admin/businesses");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/search");
  revalidatePath("/categories");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/business/dashboard");
  if (slug) revalidatePath(`/business/${slug}`);
}

/**
 * התראה לבעל העסק על החלטת המנהל.
 *
 * זו החוליה שסוגרת את הזרימה: בלעדיה בעל העסק היה צריך לנחש אם
 * הבקשה אושרה. נכתבת ב-admin client כי היא נוצרת עבור משתמש אחר,
 * וכישלון שלה לא מבטל את האישור עצמו.
 */
async function notifyOwner(
  businessId: string,
  payload: { title: string; body: string; link: string; type: string },
) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return;

  const { data } = await supabase
    .from("businesses").select("owner_id").eq("id", businessId).maybeSingle();

  if (!data?.owner_id) return;

  await supabase.from("notifications").insert({
    user_id: data.owner_id,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    link: payload.link,
  });
}

export async function approveBusiness(businessId: string) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data, error } = await supabase
    .from("businesses")
    .update({ status: "published", rejection_reason: null })
    .eq("id", businessId)
    .select("slug, name")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  await notifyOwner(businessId, {
    type: "business.approved",
    title: "העסק שלכם אושר ופורסם",
    body: `${data?.name ?? "העסק"} מופיע עכשיו באתר ויכול לקבל פניות.`,
    link: data?.slug ? `/business/${data.slug}` : "/business/dashboard",
  });

  refreshBusiness(data?.slug);
  return { ok: true };
}

export async function rejectBusiness(businessId: string, reason: string) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data, error } = await supabase
    .from("businesses")
    .update({ status: "rejected", rejection_reason: reason.trim() || null })
    .eq("id", businessId)
    .select("slug, name")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  await notifyOwner(businessId, {
    type: "business.rejected",
    title: "הבקשה לא אושרה",
    body: reason.trim()
      ? `${data?.name ?? "העסק"}: ${reason.trim()}`
      : `${data?.name ?? "העסק"} לא אושר לפרסום. ניתן לתקן את הפרטים ולהגיש שוב.`,
    link: "/business/dashboard",
  });

  refreshBusiness(data?.slug);
  return { ok: true };
}

export async function setBusinessArchived(businessId: string, archived: boolean) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data, error } = await supabase
    .from("businesses")
    .update({ status: archived ? "archived" : "published" })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();

  refreshBusiness(data?.slug);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface BusinessAdminUpdate {
  name: string;
  tagline: string | null;
  description: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  status: string;
  tier: string;
  isFeatured: boolean;
  isSponsored: boolean;
  isVerified: boolean;
  boostScore: number;
  /** כל הקטגוריות שנבחרו. חברה אחת יכולה להופיע בכמה קטגוריות. */
  categoryIds: string[];
  primaryCategoryId: string | null;
  cityId: string | null;
  /** שם עיר שאינה ברשימה — נוצרת בשמירה. נבדק רק כש-cityId ריק. */
  newCityName?: string | null;
  social: Record<string, string>;
}

export async function updateBusinessAdmin(businessId: string, update: BusinessAdminUpdate) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  // רשתות ריקות לא נשמרות בכלל — כך עמוד העסק לא צריך לסנן אותן,
  // והוא לעולם לא מציג כפתור רשת שמוביל לשום מקום.
  const social = Object.fromEntries(
    Object.entries(update.social).filter(([, v]) => v.trim().length > 0),
  );

  if (!update.name.trim()) return { ok: false, error: "שם העסק הוא שדה חובה." };

  const city = await resolveCity(supabase, update.cityId, update.newCityName);
  if (!city.ok) return city;

  const { data, error } = await supabase
    .from("businesses")
    .update({
      name: update.name,
      tagline: update.tagline,
      description: update.description,
      address: update.address,
      latitude: update.latitude,
      longitude: update.longitude,
      phone: update.phone,
      whatsapp: update.whatsapp,
      email: update.email,
      website: update.website,
      city_id: city.id,
      social,
      status: update.status,
      tier: update.tier,
      is_featured: update.isFeatured,
      is_sponsored: update.isSponsored,
      is_verified: update.isVerified,
      boost_score: update.boostScore,
    })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();

  if (error) return { ok: false, error: explainDbError(error) };

  const catError = await saveCategories(
    supabase, businessId, cleanCategorySelection(update.categoryIds, update.primaryCategoryId),
  );
  if (catError) return { ok: false, error: `הפרטים נשמרו, אבל הקטגוריות לא: ${explainDbError(catError)}` };

  refreshBusiness(data?.slug);
  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}

/**
 * הוספת עסק ישירות מהניהול — הזרימה שבה מנהל מדבר עם לקוח בטלפון
 * ובונה לו את הפרופיל בעצמו, בלי שהלקוח יעבור דרך הרשמה. נוצר כבר
 * "פורסם" ובלי owner_id; כשבעל העסק יפתח חשבון, מקשרים אותו ידנית.
 */
export async function createBusinessAdmin(formData: FormData) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "שם העסק הוא שדה חובה." };

  /* לוגו אינו חובה. חברה בלי לוגו מוצגת עם הסמל של Rentus
     (DEFAULT_BUSINESS_LOGO, ברינדור בלבד — logo_url נשאר null), ולוגו
     שיועלה בהמשך מחליף אותו. אם הועלה קובץ והוא לא תקין — זו כן שגיאה. */
  let logoUrl: string | null = null;
  if (hasUpload(formData.get("logo"))) {
    const logo = await uploadPublicImage(formData.get("logo"), "admin");
    if (!logo.ok) return { ok: false, error: `לוגו: ${logo.error}` };
    logoUrl = logo.url;
  }

  let coverUrl: string | null = null;
  if (hasUpload(formData.get("cover"))) {
    const cover = await uploadPublicImage(formData.get("cover"), "admin");
    if (!cover.ok) return { ok: false, error: `תמונת שער: ${cover.error}` };
    coverUrl = cover.url;
  }

  const city = await resolveCity(supabase, formData.get("cityId"), formData.get("newCityName"));
  if (!city.ok) return city;

  const categories = cleanCategorySelection(formData.getAll("categoryIds"), formData.get("primaryCategoryId"));

  const slug = `${slugify(name) || "business"}-${Math.random().toString(36).slice(2, 7)}`;

  const { data: business, error } = await supabase
    .from("businesses")
    .insert({
      slug,
      name,
      tagline: String(formData.get("tagline") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
      address: String(formData.get("address") ?? "").trim() || null,
      phone: String(formData.get("phone") ?? "").trim() || null,
      whatsapp: String(formData.get("whatsapp") ?? "").trim() || null,
      email: String(formData.get("email") ?? "").trim() || null,
      city_id: city.id,
      /* פרסום ואימות הם שתי החלטות נפרדות. "פורסם" קובע אם החברה
         מופיעה באתר; "מאומת" הוא תג אמון בלבד. ברירת המחדל: מפורסם
         ולא מאומת — המנהל מסמן אימות במפורש כשבדק את הפרטים. */
      status: formData.get("publish") === "on" ? "published" : "draft",
      is_verified: formData.get("isVerified") === "on",
      logo_url: logoUrl,
      cover_url: coverUrl,
    })
    .select("id, slug")
    .single();

  if (error || !business) return { ok: false, error: explainDbError(error) };

  if (categories.ids.length > 0) {
    const catError = await saveCategories(supabase, business.id as string, categories);
    if (catError) {
      // החברה כבר נוצרה; מחזירים למסך העריכה שלה עם הסבר במקום ליצור כפולה בניסיון חוזר
      refreshBusiness(business.slug as string);
      return {
        ok: true,
        businessId: business.id as string,
        warning: `החברה נוצרה, אבל הקטגוריות לא נשמרו: ${explainDbError(catError)}`,
      };
    }
  }

  /* שעות פעילות. נכתבות רק כשסומן יום פתוח אחד לפחות — שבוע שכולו
     "סגור" הוא "לא מילאתי", וכתיבתו הייתה גורמת לדף העסק להציג
     טבלה שאומרת שהעסק סגור תמיד. */
  const hours = parseHours(formData.get("hours"));
  if (hours.some((h) => !h.isClosed)) {
    await supabase.from("business_hours").insert(
      hours.map((h) => ({
        business_id: business.id,
        day_of_week: h.dayOfWeek,
        is_closed: h.isClosed,
        opens_at: h.isClosed ? null : h.opensAt,
        closes_at: h.isClosed ? null : h.closesAt,
      })),
    );
  }

  refreshBusiness(business.slug as string);
  return { ok: true, businessId: business.id as string };
}

/**
 * הוספה/הסרה של עסק מ"חברות מומלצות" בעמוד הבית.
 *
 * פעולה נפרדת ולא עוד שדה בטופס העריכה: קידום הוא החלטה שמשנים
 * לעיתים קרובות ומתוך הרשימה — לא משהו שפותחים בשבילו עמוד עריכה
 * מלא. is_featured נעול ל-authenticated ברמת העמודה, ולכן גם כאן
 * admin client אחרי requireStaff().
 */
export async function setBusinessFeatured(businessId: string, featured: boolean) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data, error } = await supabase
    .from("businesses")
    .update({ is_featured: featured })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  refreshBusiness(data?.slug);
  return { ok: true };
}

/**
 * סימון עסק כמאומת.
 *
 * "מאומת" באתר הזה פירושו שהפרטים המהותיים הוזנו ונבדקו ידנית —
 * לוגו, טלפון, כתובת, שעות פעילות ואזורי שירות. לכן הפעולה מסרבת
 * לסמן עסק שחסר לו אחד מהם, ומחזירה בדיוק מה חסר: תג אמון שאפשר
 * להדביק על פרופיל ריק הוא תג חסר ערך.
 */
export async function setBusinessVerified(businessId: string, verified: boolean) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  if (verified) {
    const { data: b } = await supabase
      .from("businesses")
      .select("logo_url, phone, address, city_id, business_hours(day_of_week), business_service_areas(area_id)")
      .eq("id", businessId)
      .maybeSingle();

    const missing = missingVerificationFields(b);
    if (missing.length > 0) {
      return { ok: false, error: `חסר כדי לאמת: ${missing.join(", ")}` };
    }
  }

  const { data, error } = await supabase
    .from("businesses")
    .update({ is_verified: verified })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  refreshBusiness(data?.slug);
  return { ok: true };
}

/**
 * עדכון הלוגו של עסק מהניהול.
 *
 * פעולה נפרדת מ-updateBusinessAdmin כי היא מקבלת FormData עם קובץ,
 * בעוד שאר הטופס נוסע כאובייקט. איחוד השניים היה מכריח את כל
 * הטופס לעבור ל-FormData בשביל שדה אחד.
 */
export async function updateBusinessLogo(businessId: string, formData: FormData) {
  await requireStaff("businesses.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  /* "הסרה" בשדה שולחת logoClear=1 → logo_url חוזר ל-null, ומיד מוצג
     הסמל של Rentus. בלי קובץ ובלי הסרה אין מה לשמור. */
  const logo = await resolveImageField(formData, {
    fileKey: "logo", urlKey: "__none__", clearKey: "logoClear", folder: "admin",
  });
  if (!logo.ok) return { ok: false, error: logo.error };
  if (logo.url === undefined) return { ok: false, error: "בחרו קובץ לוגו או לחצו \"הסרה\" כדי לחזור לסמל של Rentus." };

  const { data, error } = await supabase
    .from("businesses")
    .update({ logo_url: logo.url })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  refreshBusiness(data?.slug);
  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}

/**
 * מחיקה מוחלטת של עסק.
 *
 * נפרד לחלוטין מ-setBusinessArchived: ארכיון מסתיר, מחיקה מוחקת.
 * שתיהן קיימות בכוונה — רוב המקרים הם "להוריד מהאתר" וארכיון הוא
 * התשובה הנכונה להם, אבל אין דרך לנקות רשומת בדיקה או כפילות בלי
 * מחיקה אמיתית.
 *
 * מה נמחק יחד עם העסק: כל הטבלאות התלויות שמוגדרות
 * `on delete cascade` — קטגוריות, שעות, שירותים, מדיה, לידים
 * וביקורות. זה בלתי הפיך, ולכן הכפתור בממשק דורש הקלדת שם העסק.
 *
 * `is_admin` ולא `requireStaff`: מחיקה בלתי הפיכה של נכס מסחרי —
 * כולל הלידים שנצברו לו — היא לא פעולה שעורך תוכן צריך להחזיק.
 * זו אותה הפרדה שחסרה ב-deleteUserAccount ותוקנה שם.
 */
export async function deleteBusinessAdmin(businessId: string, confirmName: string) {
  const me = await requireStaff("businesses.manage");
  if (me.role !== "admin") {
    return { ok: false as const, error: "מחיקת עסק שמורה למנהל ראשי בלבד." };
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false as const, error: "אין חיבור למסד הנתונים." };

  const { data: business } = await supabase
    .from("businesses")
    .select("name, slug")
    .eq("id", businessId)
    .maybeSingle();

  if (!business) return { ok: false as const, error: "העסק לא נמצא." };

  /* אישור בשם ולא ב-confirm() של הדפדפן: דיאלוג "בטוח?" נלחץ
     אוטומטית, הקלדת שם דורשת לקרוא מה מוחקים. */
  if (confirmName.trim() !== business.name.trim()) {
    return { ok: false as const, error: "השם שהוקלד אינו תואם לשם העסק." };
  }

  const { error } = await supabase.from("businesses").delete().eq("id", businessId);
  if (error) return { ok: false as const, error: error.message };

  refreshBusiness(business.slug as string);
  return { ok: true as const };
}
