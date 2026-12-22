import { createHmac } from "crypto";
import { cookies, headers } from "next/headers";

/**
 * מזהה מבקר אנונימי.
 *
 * מה זה כן: ערך אקראי שנוצר פעם אחת ונשמר בעוגייה first-party.
 * הוא מאפשר לספור "כמה אנשים" במקום "כמה טעינות עמוד", ולכבד
 * הגבלת תדירות של פופאפים.
 *
 * מה זה לא: לא fingerprint, לא כתובת IP, ולא מקושר לזהות.
 * הגולש יכול לאפס אותו בניקוי עוגיות, וזו בדיוק הכוונה.
 *
 * SameSite=Lax ו-httpOnly — הערך לא נחוץ ל-JavaScript בדפדפן,
 * ולכן אין סיבה לחשוף אותו לסקריפטים.
 */

const COOKIE = "index_vid";
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function getVisitorHash(): Promise<string> {
  const store = await cookies();
  const existing = store.get(COOKIE)?.value;
  if (existing) return existing;

  const fresh = crypto.randomUUID();

  try {
    store.set(COOKIE, fresh, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: ONE_YEAR,
      path: "/",
    });
  } catch {
    // נקרא מהקשר שאסור לו לכתוב עוגיות — מחזירים ערך חד-פעמי
  }

  return fresh;
}

/**
 * מפתח להגבלת קצב לפי מקור הבקשה.
 *
 * מגבלה שנשענת רק על עוגייה נעקפת במחיקתה. כתובת ה-IP עצמה לא נשמרת:
 * נשמר HMAC קצוץ שלה, עם מפתח שמשלב את התאריך, כך שהערך מתחלף בכל יום
 * ואי אפשר לקשר בעזרתו בין ימים. מתואר במדיניות הפרטיות.
 */
export async function getSourceKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return keyedHash(`${new Date().toISOString().slice(0, 10)}|${ip}`);
}

export function keyedHash(value: string): string {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "dev").update(value).digest("hex").slice(0, 24);
}
