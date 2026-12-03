import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/utils";

/** "  תל   אביב " → "תל אביב". אותו נרמול כמו normalize_city_name במסד (0021). */
export function cleanCityName(raw: unknown): string {
  return String(raw ?? "").trim().replace(/\s+/g, " ");
}

function normalized(name: string) {
  return cleanCityName(name).toLowerCase();
}

export type CityResult =
  | { ok: true; id: string; created: boolean }
  | { ok: false; error: string };

/**
 * מחזיר עיר קיימת לפי שם, או יוצר אותה.
 *
 * משותף לניהול הערים (/admin/categories) ולשדה העיר בטופס החברה, כך
 * ששני המסלולים מנקים רווחים ומונעים כפילויות באותה דרך. הבדיקה מול
 * השמות הקיימים היא הקו הראשון; האינדקס הייחודי cities_name_normalized_key
 * (0021) סוגר מרוץ בין שני מנהלים שמוסיפים את אותה עיר באותו רגע —
 * ובמקרה כזה פשוט מחזירים את העיר שנוצרה ראשונה.
 *
 * ההרשאה נבדקת אצל הקורא (requireStaff), כמו בכל פעולת ניהול; הלקוח
 * שמועבר לכאן הוא לקוח השירות.
 */
export async function findOrCreateCity(supabase: SupabaseClient, rawName: unknown): Promise<CityResult> {
  const name = cleanCityName(rawName);
  if (!name) return { ok: false, error: "יש להזין שם עיר." };
  if (name.length > 60) return { ok: false, error: "שם העיר ארוך מדי (עד 60 תווים)." };

  const findExisting = async () => {
    const { data } = await supabase.from("cities").select("id, name, aliases");
    return (data ?? []).find(
      (c) =>
        normalized(c.name) === normalized(name) ||
        (c.aliases ?? []).some((a: string) => normalized(a) === normalized(name)),
    );
  };

  const existing = await findExisting();
  if (existing) return { ok: true, id: existing.id, created: false };

  const { data, error } = await supabase
    .from("cities")
    .insert({
      name,
      slug: `${slugify(name) || "city"}-${Math.random().toString(36).slice(2, 6)}`,
      // עיר שנוספה ידנית נכנסת לסוף הרשימה, אחרי הרשימה הרשמית
      sort_order: 10_000,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      const again = await findExisting();
      if (again) return { ok: true, id: again.id, created: false };
    }
    return { ok: false, error: `לא הצלחנו להוסיף את העיר «${name}». נסו שוב.` };
  }

  return { ok: true, id: data.id as string, created: true };
}
