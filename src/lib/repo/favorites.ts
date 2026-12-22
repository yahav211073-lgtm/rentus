import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getBusinessCardsByIds } from "@/lib/repo/search";
import type { BusinessCard } from "@/types/domain";

/**
 * מועדפים — למשתמשים מחוברים בלבד (החלטת מוצר).
 *
 * הטבלה וה-RLS קיימים מאז 0004/0009: כל משתמש קורא וכותב רק את השורות
 * שלו. לכן כל הגישה כאן היא בלקוח של המשתמש ולא במפתח השירות.
 */
export const getFavoriteIds = cache(async (userId: string): Promise<string[]> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("favorites")
    .select("business_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[getFavoriteIds] query failed:", error.code, error.message);
    return [];
  }
  return (data ?? []).map((r) => r.business_id as string);
});

/** החברות השמורות, מהאחרונה לראשונה. חברה שירדה מפרסום לא מוצגת. */
export async function getFavoriteBusinesses(userId: string): Promise<BusinessCard[]> {
  return getBusinessCardsByIds(await getFavoriteIds(userId));
}
