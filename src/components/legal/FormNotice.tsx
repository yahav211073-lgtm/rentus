import Link from "next/link";
import { OPERATOR } from "@/lib/legal";

/**
 * הודעה ליד טופס שאוסף מידע אישי (סעיף 11 לחוק הגנת הפרטיות): האם
 * חובה למסור, מה קורה אם לא, למה המידע משמש, מי מקבל אותו ואילו
 * זכויות יש. הנוסח המלא במדיניות הפרטיות.
 */
export function FormNotice({ purpose, shared }: { purpose: string; shared?: string }) {
  return (
    <p className="text-xs leading-relaxed text-ink-600">
      אין חובה חוקית למסור את הפרטים, אבל בלי שדות החובה לא נוכל {purpose}. המידע נשמר אצל{" "}
      {OPERATOR.name}, מפעילת האתר, ואצל ספקי האחסון שלה. {shared ? `${shared} ` : ""}
      אפשר לבקש לעיין בו, לתקן או למחוק אותו. פרטים ב
      <Link href="/privacy" className="font-bold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>.
    </p>
  );
}
