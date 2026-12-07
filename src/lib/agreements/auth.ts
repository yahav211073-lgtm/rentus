import { getCurrentUser, type CurrentUser } from "@/lib/auth";

/**
 * ניהול הסכמים מוגבל ל-role = 'admin' בלבד — לא כל צוות הניהול.
 * moderator/editor רשאים לנהל תוכן באתר, לא לחתום בשם ספק השירות
 * ולא לראות חוזים וחתימות.
 */
export async function getAgreementAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user && user.role === "admin" ? user : null;
}

export async function requireAgreementAdmin(): Promise<CurrentUser> {
  const user = await getAgreementAdmin();
  if (!user) throw new Error("אין הרשאה לפעולה זו.");
  return user;
}
