/**
 * יעד הפניה פנימי בלבד, מתוך קלט חיצוני (?next=).
 *
 * הבדיקה עוברת דרך אותו מפענח כתובות של הדפדפן ולא דרך startsWith:
 * גם ‎//evil.com‎, גם ‎/\evil.com‎ וגם טאב או שורה חדשה באמצע מפוענחים
 * כמארח חיצוני, ובדיקת מחרוזת מפספסת חלק מהם.
 */
const BASE = "http://internal.invalid";

export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/")) return "/";
  try {
    const url = new URL(raw, BASE);
    const path = `${url.pathname}${url.search}${url.hash}`;
    return url.origin === BASE && !path.startsWith("//") ? path : "/";
  } catch {
    return "/";
  }
}
