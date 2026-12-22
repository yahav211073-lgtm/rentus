/**
 * חדשות ההשכרה נשמרות בטבלת articles תחת קטגוריית "חדשות הענף", כך
 * שאין צורך בטבלה נפרדת. כל מקור נשמר כפסקה בסוף הגוף, בתבנית קבועה.
 */
export const NEWS_CATEGORY = { slug: "hadashot", name: "חדשות הענף", sort_order: 40 };
/** קיים = כתבות הפתיחה הועברו למסד, ומעכשיו רק הוא קובע מה מוצג. */
export const NEWS_IMPORTED_KEY = "news.imported";

export interface NewsSource { name: string; url: string }

const SOURCE = /^מקור: (.+?) \| (https?:\/\/\S+)$/;

/** מפריד את שורות המקור שבסוף הגוף. `source` הוא הראשי, הראשון ברשימה. */
export function splitSource(content: string[] = []): { body: string[]; source: NewsSource | null; sources: NewsSource[] } {
  const sources: NewsSource[] = [];
  let end = content.length;
  for (let match; end > 0 && (match = content[end - 1].match(SOURCE)); end--) {
    sources.unshift({ name: match[1], url: match[2] });
  }
  return { body: content.slice(0, end), source: sources[0] ?? null, sources };
}

export const sourceLine = (s: NewsSource) => `מקור: ${s.name.replace(/[|\n]/g, " ").trim()} | ${s.url}`;

export function formatNewsDate(iso?: string | null): string {
  return iso
    ? new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" })
    : "";
}
