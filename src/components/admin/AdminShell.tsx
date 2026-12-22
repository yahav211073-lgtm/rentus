"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight, BarChart3, Bell, Briefcase, FileText, LayoutDashboard, LayoutGrid, LogOut, Megaphone,
  Menu, MessageCircle, MessageSquareQuote, Newspaper, Search, Settings, Star, Users, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";

/**
 * מעטפת הניהול — שחזור של מבנה הרפרנס (Femly):
 *  סרגל צד בהיר עם לוגו, קבוצות "תפריט" / "כללי", פס כחול על הפריט הפעיל
 *  ותג ספירה כהה; סרגל עליון עם חיפוש (⌘K), כפתורי אייקון ופרופיל;
 *  כרטיס כהה בתחתית הסרגל. במובייל הסרגל נפתח כמגירה.
 *
 * המעטפת קבועה על כל המסך (fixed) כדי לא לרשת את הכותרת, הפוטר וסרגל
 * התחתון של האתר הציבורי — הן לא שייכות לממשק ניהול.
 */

type Item = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; badge?: string };

const MENU: Item[] = [
  { href: "/admin", label: "סקירה כללית", icon: LayoutDashboard, exact: true },
  { href: "/admin/businesses", label: "חברות", icon: Briefcase, badge: "pending" },
  { href: "/admin/categories", label: "קטגוריות וערים", icon: LayoutGrid },
  { href: "/admin/leads", label: "פניות", icon: MessageCircle, badge: "leads" },
  { href: "/admin/ads", label: "מודעות ובאנרים", icon: Megaphone },
  { href: "/admin/articles", label: "מאמרים ומדריכים", icon: FileText },
  { href: "/admin/news", label: "חדשות ההשכרה", icon: Newspaper },
  { href: "/admin/reviews", label: "ביקורות עסקים", icon: MessageSquareQuote, badge: "reviews" },
  { href: "/admin/testimonials", label: "ביקורות על האתר", icon: Star, badge: "testimonials" },
  { href: "/admin/analytics", label: "אנליטיקה", icon: BarChart3 },
];
const GENERAL: Item[] = [
  { href: "/admin/settings", label: "הגדרות מערכת", icon: Settings },
  { href: "/admin/users", label: "משתמשים", icon: Users },
];

const ROLE_LABEL: Record<string, string> = { admin: "מנהל ראשי", moderator: "מנהל תוכן", editor: "עורך" };

export type AdminBadges = Record<string, number>;

export function AdminShell({
  children, userName, role, email, badges = {}, brandName = "Rentus", logoUrl,
}: {
  children: React.ReactNode; userName: string; role: string; email?: string;
  badges?: AdminBadges; brandName?: string; logoUrl?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) { setLastPath(pathname); setOpen(false); }

  useModalLock(open);
  useDialogFocus(open, drawerRef, () => setOpen(false));

  // גלילה לראש התוכן במעבר עמוד (אזור הגלילה הוא ה-main ולא ה-window)
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [pathname]);

  // ⌘K / Ctrl+K — מיקוד בחיפוש, כמו הקיצור שמוצג ברפרנס
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const initials = userName.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "AD";
  const bell = (badges.pending ?? 0) + (badges.reviews ?? 0) + (badges.testimonials ?? 0) + (badges.leads ?? 0);

  const renderItem = (item: Item) => {
    const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    const count = item.badge ? badges[item.badge] ?? 0 : 0;
    return (
      <li key={item.href} className="relative">
        {active && <span aria-hidden="true" className="absolute inset-y-1.5 -end-4 w-[3px] rounded-full bg-brand-600" />}
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13.5px] transition-colors",
            active ? "font-bold text-ink-900" : "font-medium text-ink-400 hover:text-ink-800",
          )}
        >
          <item.icon className={cn("h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-brand-600" : "group-hover:text-ink-700")} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {count > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-md bg-brand-900 px-1.5 text-[10px] font-bold text-white tabular-nums">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      </li>
    );
  };

  const nav = (
    <nav aria-label="ניווט ניהול" className="space-y-6">
      <div>
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-[.14em] text-ink-400">תפריט</p>
        <ul className="space-y-0.5">{MENU.map(renderItem)}</ul>
      </div>
      <div>
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-[.14em] text-ink-400">כללי</p>
        <ul className="space-y-0.5">{GENERAL.map(renderItem)}</ul>
      </div>
    </nav>
  );

  const logo = (
    <Link href="/admin" className="flex items-center gap-2.5 px-3" aria-label={`${brandName} — סקירה כללית`}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-9 w-9 rounded-xl object-contain" />
      ) : (
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-b from-brand-600 to-brand-900 text-sm font-extrabold text-white">
          {brandName.slice(0, 1)}
        </span>
      )}
      <span className="font-display text-lg font-bold tracking-tight text-ink-900">{brandName}</span>
    </Link>
  );

  const siteCard = (
    <div className="adm-card-night relative mt-auto overflow-hidden p-4">
      <span aria-hidden="true" className="pointer-events-none absolute -end-6 -top-6 h-24 w-24 rounded-full bg-brand-600/30 blur-2xl" />
      <p className="text-sm font-semibold leading-snug">האתר הציבורי</p>
      <p className="mt-1 text-[11px] leading-snug text-white/60">כל שינוי כאן מתעדכן באתר בזמן אמת.</p>
      <Link href="/" target="_blank" rel="noopener"
        className="mt-3 flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-brand-600 to-brand-800 text-xs font-semibold text-white transition-transform hover:-translate-y-px">
        מעבר לאתר <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );

  return (
    <div className="adm fixed inset-0 z-[200] flex overflow-hidden" dir="rtl">
      <a href="#adm-main" className="skip-link rounded-xl bg-brand-900 px-5 py-3 text-sm font-bold text-white">דילוג לתוכן הראשי</a>

      {/* סרגל צד — דסקטופ */}
      <aside className="hidden w-[248px] shrink-0 flex-col gap-7 px-5 py-6 lg:flex">
        {logo}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-visible pe-1">{nav}</div>
        {siteCard}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pe-4 lg:py-4 lg:ps-0">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-transparent lg:rounded-[28px]">
          {/* סרגל עליון */}
          <header className="adm-card flex shrink-0 items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 lg:rounded-[22px]"
            style={{ paddingTop: "max(.625rem, env(safe-area-inset-top))" }}>
            <button type="button" onClick={() => setOpen(true)} aria-label="פתיחת תפריט ניהול" aria-expanded={open}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-100 lg:hidden">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <form role="search" className="relative min-w-0 max-w-md flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                const q = (new FormData(e.currentTarget).get("q") as string | null)?.trim();
                router.push(`/admin/businesses?status=all${q ? `&q=${encodeURIComponent(q)}` : ""}`);
              }}>
              <label htmlFor="adm-search" className="sr-only">חיפוש חברות</label>
              <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input ref={searchRef} id="adm-search" name="q" type="search" placeholder="חיפוש חברות ואנשי קשר"
                className="h-11 w-full rounded-full border border-transparent bg-ink-50 ps-11 pe-14 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-300 focus:bg-white" />
              <kbd aria-hidden="true" dir="ltr" className="pointer-events-none absolute end-4 top-1/2 hidden -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-ink-400 shadow-sm sm:block">⌘K</kbd>
            </form>
            <div className="ms-auto flex items-center gap-1 sm:gap-2">
              <Link href="/admin/businesses?status=pending" aria-label={bell > 0 ? `${bell} פריטים לטיפול` : "אין פריטים לטיפול"}
                className="relative grid h-11 w-11 place-items-center rounded-full text-ink-600 transition-colors hover:bg-ink-100">
                <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
                {bell > 0 && <span className="absolute end-2.5 top-2.5 h-2 w-2 rounded-full bg-danger-500 ring-2 ring-white" />}
              </Link>
              <div className="flex items-center gap-2.5 ps-1">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F4D9CF] text-xs font-bold text-[#8A4B3A]">{initials}</span>
                <span className="hidden min-w-0 leading-tight sm:block">
                  <span className="block max-w-36 truncate text-[13px] font-bold text-ink-900">{userName}</span>
                  <span className="block max-w-36 truncate text-[11px] text-ink-400">{email ?? ROLE_LABEL[role] ?? role}</span>
                </span>
              </div>
              <form action="/api/auth/signout" method="post" className="hidden sm:block">
                <button type="submit" aria-label="התנתקות" title="התנתקות"
                  className="grid h-11 w-11 place-items-center rounded-full text-ink-400 transition-colors hover:bg-danger-50 hover:text-danger-500">
                  <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </form>
            </div>
          </header>

          <div ref={scrollRef} id="adm-main" tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-4 lg:px-1">
            <main className="mx-auto w-full max-w-[1480px]">{children}</main>
          </div>
        </div>
      </div>

      {/* מגירת ניווט — מובייל */}
      {open && (
        <>
          <button type="button" onClick={() => setOpen(false)} aria-label="סגירת התפריט"
            className="fixed inset-0 z-[210] bg-brand-950/50 backdrop-blur-[2px] lg:hidden" />
          <div ref={drawerRef} role="dialog" aria-modal="true" aria-label="תפריט ניהול" tabIndex={-1}
            className="fixed inset-y-0 end-0 z-[211] flex w-[min(86vw,320px)] flex-col gap-6 bg-ink-50 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] shadow-2xl lg:hidden">
            <div className="flex items-center justify-between">
              {logo}
              <button type="button" onClick={() => setOpen(false)} aria-label="סגירת התפריט" data-dialog-autofocus
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-visible">{nav}</div>
            {siteCard}
            <form action="/api/auth/signout" method="post">
              <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink-500 hover:bg-danger-50 hover:text-danger-500">
                <LogOut className="h-[18px] w-[18px]" aria-hidden="true" /> התנתקות
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
