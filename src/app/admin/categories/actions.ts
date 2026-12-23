"use server";

import { refreshPublicContent } from "@/lib/public-cache";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { resolveImageField } from "@/lib/uploads";
import { cleanCityName, findOrCreateCity } from "@/lib/cities";

/**
 * ניהול קטגוריות וערים.
 *
 * תמונת הקטגוריה היא לא קישוט — היא מה שמוצג בכל מקום שבו קטגוריה
 * מופיעה: רצועת עמוד הבית, תפריט הקטגוריות, עמוד /categories והתפריט
 * הנייד. לכן היא עוברת דרך אותו נתיב העלאה כמו כל תמונה אחרת באתר.
 *
 * revalidatePath("/", "layout") נדרש כי הקטגוריות נטענות ב-layout
 * השורשי (לתפריט העליון) — רענון של עמוד בודד לא היה מעדכן אותן.
 */
function refreshCategoryViews() {
  refreshPublicContent();
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/search");
}

type AdminClient = NonNullable<ReturnType<typeof createSupabaseAdminClient>>;

/**
 * בדיקת קטגוריית אב לפני שמירה — אותם כללים שהטריגר במסד אוכף (0021),
 * כדי שהמנהל יקבל הסבר ברור לפני שהשרת מסרב:
 *   · לא לעצמה ולא לאחת מתתי-הקטגוריות שלה (מעגל)
 *   · רק תחת קטגוריה ראשית (האתר מציג שתי רמות)
 *   · קטגוריה שיש לה תתי-קטגוריות נשארת ראשית
 */
async function validateParent(
  supabase: AdminClient, categoryId: string | null, parentId: string | null,
): Promise<string | null> {
  if (!parentId) return null;
  if (categoryId && parentId === categoryId) return "קטגוריה לא יכולה להיות קטגוריית האב של עצמה.";

  const { data: parent } = await supabase
    .from("categories").select("id, parent_id").eq("id", parentId).maybeSingle();
  if (!parent) return "קטגוריית האב שנבחרה כבר לא קיימת.";
  if (parent.parent_id) {
    return parent.parent_id === categoryId
      ? "אי אפשר לשייך קטגוריה לאחת מתתי-הקטגוריות שלה."
      : "אפשר לבחור כקטגוריית אב רק קטגוריה ראשית.";
  }

  if (categoryId) {
    const { count } = await supabase
      .from("categories").select("id", { count: "exact", head: true }).eq("parent_id", categoryId);
    if ((count ?? 0) > 0) {
      return "לקטגוריה הזו יש תתי-קטגוריות, ולכן היא חייבת להישאר קטגוריה ראשית. העבירו קודם את תתי-הקטגוריות.";
    }
  }
  return null;
}

export async function createCategory(formData: FormData) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "שם הקטגוריה הוא שדה חובה." };

  const image = await resolveImageField(formData, {
    fileKey: "image", urlKey: "__none__", folder: "categories",
  });
  if (!image.ok) return { ok: false, error: image.error };

  const parentId = String(formData.get("parentId") ?? "") || null;
  const parentError = await validateParent(supabase, null, parentId);
  if (parentError) return { ok: false, error: parentError };

  const { error } = await supabase.from("categories").insert({
    name,
    slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`,
    parent_id: parentId,
    image_url: image.url ?? null,
  });

  refreshCategoryViews();
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** שינוי שם ותמונה לקטגוריה קיימת. */
export async function updateCategory(id: string, formData: FormData) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const image = await resolveImageField(formData, {
    fileKey: "image", urlKey: "__none__", clearKey: "imageClear", folder: "categories",
  });
  if (!image.ok) return { ok: false, error: image.error };

  const patch: Record<string, unknown> = {};

  const name = String(formData.get("name") ?? "").trim();
  if (name) patch.name = name;
  // undefined = לא נגעו בשדה התמונה; null = ביקשו להסיר אותה.
  if (image.url !== undefined) patch.image_url = image.url;

  /* שינוי מיקום בהיררכיה. ה-slug לא משתנה, ולכן הכתובת הציבורית
     /category/<slug> ממשיכה לעבוד אחרי ההעברה. */
  if (formData.has("parentId")) {
    const parentId = String(formData.get("parentId") ?? "") || null;
    const parentError = await validateParent(supabase, id, parentId);
    if (parentError) return { ok: false, error: parentError };
    patch.parent_id = parentId;
  }

  if (Object.keys(patch).length === 0) return { ok: true };

  const { error } = await supabase.from("categories").update(patch).eq("id", id);

  refreshCategoryViews();
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function toggleCategoryActive(id: string, isActive: boolean) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { error } = await supabase.from("categories").update({ is_active: isActive }).eq("id", id);
  refreshCategoryViews();
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCategory(id: string) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  // קטגוריית אב נמחקת יחד עם כל תתי-הקטגוריות שלה (on delete cascade
  // ב-0002). מחיקה כזו מוחקת בשקט גם את השיוכים של הילדים, ולכן חוסמים.
  const { count: childCount } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", id);
  if ((childCount ?? 0) > 0) {
    return {
      ok: false,
      error: `לקטגוריה יש ${childCount} תתי-קטגוריות. העבירו אותן לקטגוריה אחרת או מחקו אותן קודם.`,
    };
  }

  // בדיקה לפני מחיקה: קטגוריה עם עסקים משויכים היא מחיקה שמשנה את
  // האתר הציבורי בלי שהמנהל התכוון לכך. עדיף להשבית אותה.
  const { count } = await supabase
    .from("business_categories")
    .select("business_id", { count: "exact", head: true })
    .eq("category_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: `לקטגוריה משויכים ${count} עסקים. הסירו את השיוך או השביתו אותה במקום למחוק.`,
    };
  }

  const { error } = await supabase.from("categories").delete().eq("id", id);
  refreshCategoryViews();
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function createCity(formData: FormData) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const name = cleanCityName(formData.get("name"));
  if (!name) return { ok: false, error: "שם העיר הוא שדה חובה." };

  // אותו מסלול כמו הוספת עיר מתוך טופס החברה: ניקוי רווחים ומניעת כפילות
  const city = await findOrCreateCity(supabase, name);
  if (!city.ok) return { ok: false, error: city.error };

  refreshPublicContent();
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return city.created ? { ok: true } : { ok: false, error: `העיר «${name}» כבר קיימת ברשימה.` };
}

export async function deleteCity(id: string) {
  await requireStaff("taxonomy.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { count } = await supabase
    .from("businesses")
    .select("id", { count: "exact", head: true })
    .eq("city_id", id);

  if ((count ?? 0) > 0) {
    return { ok: false, error: `${count} עסקים משויכים לעיר הזו. שנו את שיוכם לפני המחיקה.` };
  }

  const { error } = await supabase.from("cities").delete().eq("id", id);
  refreshPublicContent();
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return error ? { ok: false, error: error.message } : { ok: true };
}
