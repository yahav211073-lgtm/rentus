import { updateTag } from "next/cache";

/** התג של כל הקריאות הציבוריות למסד (createSupabasePublicClient). */
export const PUBLIC_TAG = "public-content";

/** לקרוא בכל Server Action שמשנה תוכן שגולשים רואים, אחרת השינוי יופיע רק אחרי כמה דקות. */
export function refreshPublicContent() {
  updateTag(PUBLIC_TAG);
}
