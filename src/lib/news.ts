/**
 * חדשות ההשכרה נשמרות בטבלת articles תחת קטגוריית "חדשות הענף", כך
 * שאין צורך בטבלה נפרדת. המקור נשמר כפסקה האחרונה בגוף, בתבנית קבועה.
 */
export const NEWS_CATEGORY = { slug: "hadashot", name: "חדשות הענף", sort_order: 40 };
/** קיים = כתבות הפתיחה הועברו למסד, ומעכשיו רק הוא קובע מה מוצג. */
export const NEWS_IMPORTED_KEY = "news.imported";

export interface NewsSource { name: string; url: string }

const SOURCE = /^מקור: (.+?) \| (https?:\/\/\S+)$/;

export function splitSource(content: string[] = []): { body: string[]; source: NewsSource | null } {
  const match = content.at(-1)?.match(SOURCE);
  return match
    ? { body: content.slice(0, -1), source: { name: match[1], url: match[2] } }
    : { body: content, source: null };
}

export const sourceLine = (s: NewsSource) => `מקור: ${s.name.replace(/[|\n]/g, " ").trim()} | ${s.url}`;

export function formatNewsDate(iso?: string | null): string {
  return iso
    ? new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" })
    : "";
}
