"use server";

import { refreshPublicContent } from "@/lib/public-cache";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { checkWebUrl, resolveImageField } from "@/lib/uploads";

const MAX_LENGTH = { name: 120, tagline: 160, description: 4000, address: 200, phone: 20, whatsapp: 20, email: 254 };

/**
 * עדכון פרטי עסק מהדשבורד של הבעלים. משתמשים בלקוח המחובר לסשן
 * (לא ה-admin client) בכוונה — כך ש-RLS וה-GRANT העמודתי מ-0009_rls.sql
 * הם קו ההגנה האמיתי: גם אם מישהו ישלח שדה status דרך devtools,
 * הבסיס נתונים פשוט יתעלם ממנו (העמודה לא ב-GRANT של authenticated).
 *
 * אותו עיקרון חל על תמונות, שעות ושירותים למטה: כולם כותבים דרך
 * לקוח הסשן, ולא ה-admin client — RLS על business_hours/business_services
 * (0009_rls.sql, owns_business()) הוא שמונע מבעל עסק לגעת בעסק שאינו שלו.
 */
export async function updateBusiness(businessId: string, formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "החיבור למסד הנתונים לא הוגדר." };

  const field = (name: string) => {
    const v = formData.get(name);
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };

  /* ההעלאה לאחסון רצה עם service_role ולכן RLS לא מגן עליה: בלי בדיקת
     בעלות כאן, כל מי שקורא לפעולה ישירות היה יכול להעלות קבצים. */
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "צריך להתחבר מחדש כדי לשמור." };
  const { data: owned } = await supabase
    .from("businesses").select("id").eq("id", businessId).eq("owner_id", user.id).maybeSingle();
  if (!owned) return { ok: false, error: "אין הרשאה לערוך את החברה הזו." };

  if (!field("name")) return { ok: false, error: "שם החברה הוא שדה חובה." };
  for (const [key, max] of Object.entries(MAX_LENGTH)) {
    if ((field(key)?.length ?? 0) > max) return { ok: false, error: "אחד השדות ארוך מדי." };
  }
  const website = checkWebUrl(field("website") && !/^[a-z]+:/i.test(field("website")!) ? `https://${field("website")}` : field("website"));
  if (!website.ok) return { ok: false, error: "כתובת האתר אינה תקינה." };

  const cover = await resolveImageField(formData, {
    fileKey: "cover", urlKey: "__none__", clearKey: "coverClear", folder: `owner/${businessId}`,
  });
  if (!cover.ok) return { ok: false, error: cover.error };

  const logo = await resolveImageField(formData, {
    fileKey: "logo", urlKey: "__none__", clearKey: "logoClear", folder: `owner/${businessId}`,
  });
  if (!logo.ok) return { ok: false, error: logo.error };

  const update: Record<string, unknown> = {
    name: field("name"),
    tagline: field("tagline"),
    description: field("description"),
    address: field("address"),
    phone: field("phone"),
    whatsapp: field("whatsapp"),
    email: field("email"),
    website: website.url,
  };
  // undefined = לא נגעו בשדה התמונה; שומרים על הערך הקיים.
  if (cover.url !== undefined) update.cover_url = cover.url;
  if (logo.url !== undefined) update.logo_url = logo.url;

  const { error } = await supabase
    .from("businesses")
    .update(update)
    .eq("id", businessId);

  if (error) return { ok: false, error: "השמירה נכשלה. נסו שוב." };

  refreshPublicContent();
  revalidatePath("/business/dashboard");
  return { ok: true };
}

/**
 * שעות פעילות. מחיקה-והוספה-מחדש של כל השבוע בכל שמירה — פשוט
 * ונכון: העריכה כאן היא שורה אחת ליום (בלי טווחים כפולים), בדיוק
 * כמו שהתצוגה ב-OpeningHours.tsx מניחה ומציגה בפועל.
 */
export async function updateBusinessHours(
  businessId: string,
  days: { dayOfWeek: number; isClosed: boolean; opensAt: string | null; closesAt: string | null }[],
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "החיבור למסד הנתונים לא הוגדר." };

  const { error: delErr } = await supabase.from("business_hours").delete().eq("business_id", businessId);
  if (delErr) return { ok: false, error: "השמירה נכשלה. נסו שוב." };

  const rows = days
    .filter((d) => d.isClosed || (d.opensAt && d.closesAt))
    .map((d) => ({
      business_id: businessId,
      day_of_week: d.dayOfWeek,
      is_closed: d.isClosed,
      opens_at: d.isClosed ? null : d.opensAt,
      closes_at: d.isClosed ? null : d.closesAt,
    }));

  if (rows.length > 0) {
    const { error } = await supabase.from("business_hours").insert(rows);
    if (error) return { ok: false, error: "השמירה נכשלה. נסו שוב." };
  }

  refreshPublicContent();
  revalidatePath("/business/dashboard");
  return { ok: true };
}

/**
 * שירותים ומחירון — אותה גישת מחיקה-והוספה-מחדש, מהסיבה שהעריכה
 * היא תמיד "כל הרשימה בבת אחת" מהטופס, לא עדכון שורה בודדת.
 */
export async function updateBusinessServices(
  businessId: string,
  services: { name: string; description: string | null; price: number | null; priceUnit: string | null }[],
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "החיבור למסד הנתונים לא הוגדר." };

  const { error: delErr } = await supabase.from("business_services").delete().eq("business_id", businessId);
  if (delErr) return { ok: false, error: "השמירה נכשלה. נסו שוב." };

  const rows = services
    .filter((s) => s.name.trim())
    .map((s, i) => ({
      business_id: businessId,
      name: s.name.trim(),
      description: s.description?.trim() || null,
      price: s.price,
      price_unit: s.priceUnit?.trim() || null,
      sort_order: i,
    }));

  if (rows.length > 0) {
    const { error } = await supabase.from("business_services").insert(rows);
    if (error) return { ok: false, error: "השמירה נכשלה. נסו שוב." };
  }

  refreshPublicContent();
  revalidatePath("/business/dashboard");
  return { ok: true };
}

/**
 * סימון התראות כנקראו.
 *
 * גם כאן לקוח הסשן ולא ה-admin client: מדיניות notifications_own
 * מאפשרת עדכון רק לשורות של המשתמש עצמו, ולכן רשימת מזהים שהגיעה
 * מהדפדפן לא יכולה לגעת בהתראות של מישהו אחר גם אם תזויף.
 */
export async function markNotificationsRead(ids: string[]) {
  if (ids.length === 0) return { ok: true };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "החיבור למסד הנתונים לא הוגדר." };

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .in("id", ids)
    .is("read_at", null);

  refreshPublicContent();
  revalidatePath("/business/dashboard");
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * אזורי השירות של העסק — היכן הוא נותן שירות, להבדיל מהעיר שבה
 * הוא יושב. אותה גישת מחיקה-והוספה-מחדש כמו בשעות ובשירותים:
 * הרשימה קצרה, והיא נשמרת כמכלול ולא שורה-שורה.
 */
export async function updateServiceAreas(businessId: string, areaIds: string[]) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "החיבור למסד הנתונים לא הוגדר." };

  const { error: delErr } = await supabase
    .from("business_service_areas").delete().eq("business_id", businessId);
  if (delErr) return { ok: false, error: "השמירה נכשלה. נסו שוב." };

  if (areaIds.length > 0) {
    const { error } = await supabase
      .from("business_service_areas")
      .insert(areaIds.map((areaId) => ({ business_id: businessId, area_id: areaId })));
    if (error) return { ok: false, error: "השמירה נכשלה. נסו שוב." };
  }

  refreshPublicContent();
  revalidatePath("/business/dashboard");
  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}
