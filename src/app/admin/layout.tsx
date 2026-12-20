import { redirect } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getBrandSettings } from "@/lib/repo/branding";
import { AdminShell } from "@/components/admin/AdminShell";

/** פונט הרפרנס (Plus Jakarta Sans) ללטינית/מספרים; עברית נופלת ל-Heebo. */
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap",
});

/**
 * מעטפת האדמין.
 *
 * ההרשאה נבדקת כאן **בנוסף** ל-proxy.ts, ולא במקומו. זו לא כפילות
 * מיותרת: ה-proxy רץ ברמת הבקשה ומגן על הנתיב, אבל אם מישהו ישנה
 * את ה-matcher שלו בעתיד, השכבה הזו היא מה שמונע מהמסכים להיטען.
 * הגנה בשכבה אחת בלבד היא הגנה שנשברת בשקט ברפקטור הבא.
 *
 * שכבת ההגנה השלישית והחשובה ביותר היא requireStaff() בכל Server
 * Action — היא זו שמגנה על הכתיבה עצמה, לא רק על הצפייה במסך.
 */
const STAFF_ROLES = ["admin", "moderator", "editor"];

/** מספרי "ממתין לטיפול" לתגיות בסרגל הצד — ספירות head בלבד. */
async function getBadges(): Promise<Record<string, number>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return {};
  const head = (t: string) => supabase.from(t).select("id", { count: "exact", head: true });
  const [pending, leads, reviews, testimonials] = await Promise.all([
    head("businesses").eq("status", "pending"),
    head("leads").eq("status", "new"),
    head("reviews").eq("status", "pending"),
    head("testimonials").eq("status", "pending"),
  ]);
  return {
    pending: pending.count ?? 0, leads: leads.count ?? 0,
    reviews: reviews.count ?? 0, testimonials: testimonials.count ?? 0,
  };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/login?next=/admin");
  if (!STAFF_ROLES.includes(user.role)) redirect("/403");

  const [badges, brand] = await Promise.all([getBadges(), getBrandSettings()]);

  return (
    <div className={jakarta.variable}>
      <AdminShell
        userName={user.fullName ?? user.email ?? "מנהל"} email={user.email ?? undefined} role={user.role}
        badges={badges} brandName={brand.name} logoUrl={brand.logoUrl}
      >
        {children}
      </AdminShell>
    </div>
  );
}
