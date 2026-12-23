import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/domain";

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string | null;
  role: UserRole;
}

/** המשתמש המחובר + הפרופיל שלו, או null אם אין סשן / Supabase לא מוגדר. cache(): גם ה-layout וגם העמוד קוראים. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    fullName: profile?.full_name ?? null,
    role: (profile?.role as UserRole) ?? "user",
  };
});

const STAFF_ROLES: UserRole[] = ["admin", "moderator", "editor"];

/** ההרשאות שמוגדרות בטבלת permissions (0010_seed.sql). "admin" = מנהל ראשי בלבד. */
export type StaffPermission =
  | "businesses.manage" | "reviews.moderate" | "leads.view" | "content.manage"
  | "taxonomy.manage" | "settings.manage" | "ads.manage" | "admin";

/**
 * שער הרשאה לפעולות ניהול. proxy.ts כבר חוסם גישה לנתיבי /admin
 * במי שאינו staff, אבל Server Actions נקראות גם ישירות (לא רק דרך
 * ניווט לעמוד) — לכן כל פעולת ניהול חייבת לבדוק שוב בעצמה, ולא
 * לסמוך על ההגנה בנתיב. זו הבדיקה ש-createSupabaseAdminClient()
 * מניח שכבר קרתה (ראו ההערה שם).
 *
 * `permission` חובה: פעולות הניהול כותבות עם service_role, שעוקף RLS,
 * ולכן בלי בדיקה כאן כל עורך תוכן היה יכול לבצע כל פעולה. מנהל ראשי
 * עובר תמיד; לשאר התפקידים שואלים את has_permission() במסד, על סשן
 * המשתמש. כל תקלה בבדיקה נחשבת "אין הרשאה".
 */
export async function requireStaff(permission: StaffPermission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user && STAFF_ROLES.includes(user.role) && (user.role === "admin" || await hasPermission(permission))) {
    return user;
  }
  throw new Error("אין הרשאה לפעולה זו.");
}

async function hasPermission(permission: StaffPermission): Promise<boolean> {
  if (permission === "admin") return false;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("has_permission", { perm: permission });
  return !error && data === true;
}
