import { createHash } from "node:crypto";
import { starterNews } from "@/data/news";

/**
 * כתבות הפתיחה שהועברו לניהול לפני הבדיקה המשפטית (LEGAL-AUDIT.md)
 * נשמרו במסד בנוסח שהוחלף. כאן מוצג במקומן הנוסח החדש, באתר ובניהול,
 * וגם שמירה בניהול שומרת אותו.
 *
 * ההחלפה חלה רק אם הגוף זהה לחלוטין לנוסח הישן (לפי טביעת SHA-256),
 * ולכן כתבה שהמנהל ערך לעולם לא נדרסת.
 */
const OLD_BODIES: Record<string, string> = {
  "news-housing-starts-2026": "19cf04530a65582b",
  "news-ai-telematics-hire": "3946c37bc26a67c6",
  "news-israel-300000-cars": "ee0e7451cae22e6f",
  "news-ara-forecast-2026": "ca856017314b9374",
  "news-era-report-2026": "4d7d5971827ff107",
};

export function replacedNews(slug: string, content: string[]) {
  if (!OLD_BODIES[slug]) return null;
  const hash = createHash("sha256").update(content.join("\n")).digest("hex").slice(0, 16);
  return hash === OLD_BODIES[slug] ? (starterNews.find((n) => n.slug === slug) ?? null) : null;
}
