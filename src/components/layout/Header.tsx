"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, BookOpen, ChevronDown, Home, ImageOff, Info, LayoutGrid, LogOut, Menu, Newspaper, Phone, Search, UserRound, X, type LucideIcon } from "lucide-react";

import { ButtonLink } from "@/components/ui/Button";
import { TopUtilityBar } from "@/components/layout/TopUtilityBar";
import { useScrolledPast } from "@/lib/hooks/browser-state";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";
import { businessCountLabel, cn } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth";
import type { Category } from "@/types/domain";

const STAFF_ROLES = ["admin", "moderator", "editor"];

function dashboardHrefFor(role: string) {
  return STAFF_ROLES.includes(role) ? "/admin" : "/business/dashboard";
}

/**
 * ניווט עליון.
 *
 * שלוש החלטות שנובעות מבעיות שהיו כאן:
 *
 * 1. אין כפתור "הצטרפות" בניווט הדסקטופ. הוספת עסק היא בקשה שעוברת
 *    אישור, לא פעולה מיידית — וכפתור ראשי בניווט הבטיח אחרת. הנתיב
 *    נשאר זמין מהתפריט הנייד, מהפוטר ומעמודי בעלי העסקים.
 *
 * 2. במובייל היו שלושה פריטים שנלחמו על אותו רוחב (חיפוש, כניסה,
 *    המבורגר) והכפתורים נדחסו זה על זה. עכשיו במובייל יש שני כפתורים
 *    בלבד, וכל השאר עבר לתוך המגירה.
 *
 * 3. תפריט-העל נפתח ב-hover בדסקטופ אבל גם במקלדת (focus/Enter),
 *    נסגר ב-Escape, ומציג תמונות קטגוריה אמיתיות במקום אייקון גנרי.
 */

const NAV_LINKS = [
  { label: "ראשי", href: "/" },
  { label: "כל הקטגוריות", href: "/categories" },
  { label: "חיפוש חברות", href: "/search" },
  { label: "מדריכים", href: "/blog" },
  { label: "חדשות ההשכרה", href: "/news" },
  { label: "אודות", href: "/about" },
  { label: "צור קשר", href: "/contact" },
];

// תפריט הדסקטופ מרנדר את "ראשי" לפני כפתור תפריט-העל, ואת השאר אחריו —
// כפתור תפריט-העל עצמו לא חלק מהמערך כי הוא לא קישור רגיל.
const DESKTOP_LINKS_AFTER_MEGA = NAV_LINKS.slice(2);

export function Header({
  user, brandName, tagline, logoUrl, categories, phone, unread = 0,
}: {
  user: CurrentUser | null;
  brandName: string;
  tagline: string;
  logoUrl?: string | null;
  categories: Category[];
  phone: string;
  unread?: number;
}) {
  const scrolled = useScrolledPast(24);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const megaRef = useRef<HTMLDivElement>(null);

  /* סגירת התפריטים במעבר עמוד. בזמן הרינדור ולא ב-useEffect,
     אחרת התפריט נשאר פתוח לפריים אחד מעל העמוד החדש. */
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
    setMegaOpen(false);
  }

  /* נעילת גלילה + סימון מודאלי גלובלי. הסימון הוא מה שמוריד
     מהמסך את הכפתורים הצפים שאחרת יושבים על המגירה. */
  useModalLock(mobileOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMegaOpen(false); setMobileOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* האות לאווטאר: מהשם המלא אם יש, אחרת מהמייל. trim לפני החיתוך
     כי שם שמתחיל ברווח היה מייצר עיגול ריק. */
  const initial =
    (user?.fullName?.trim()?.[0] ?? user?.email?.trim()?.[0] ?? "").toUpperCase() || null;

  return (
    <>
      {/* מעטפת שקופה + סרגל-גלולה בפנים, במבנה של bizspace.digital:
          ה-header עצמו לא צבוע והוא רק המחזיק הדביק, והצבע, הרדיוס
          והצל יושבים על הסרגל שבתוכו. זה מה שגורם לניווט להיראות
          כמו רכיב שמרחף מעל העמוד ולא כמו פס שמודבק לראש המסך.

          רקע חצי-שקוף עם backdrop-blur ולא לבן מלא — כך התוכן נראה
          זולג מתחתיו בגלילה, וזו כל התחושה של הדפוס הזה. הרקע מתהדק
          בגלילה כי טקסט מעל תמונה בהירה דרך שכבה של 72% לא עומד
          בניגודיות. */}
      <header className="glass-navy fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top,0px)]">
        <TopUtilityBar brandName={brandName} tagline={tagline} phone={phone} />

        <div>
          <div
            className={cn(
              /* 52px במובייל ולא 62: הגלולה היא רצועה קבועה שגונבת גובה
                 מכל גלילה בעמוד, וב-390px היא הייתה תופסת כמעט 8% מהמסך
                 בשביל לוגו ושני אייקונים. 52 עדיין נותן יעד מגע של 44px
                 לכפתורים שבתוכה. */
              "mx-auto flex h-14 max-w-[1480px] items-center gap-2 ps-4 pe-2 transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] xs:gap-3 sm:h-[68px] sm:gap-4 sm:px-6 lg:px-8",
              /* רצועת זכוכית נייבי מקצה לקצה, כמו בהדמיות. בגלילה היא
                 מתהדקת מעט בדסקטופ. */
              scrolled && "sm:h-[60px]",
            )}
          >
            {/* לוגו */}
            {/* כשיש לוגו מוצג רק הלוגו. הלוגו כבר מכיל את שם המותג,
                והצמדת שם טקסטואלי לצידו יוצרת כפילות — ובמקרה של שם
                קצר במיוחד גם נראית כמו תקלה. */}
            <Link href="/" className="flex min-w-0 shrink items-center gap-2.5" aria-label="לעמוד הבית">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={brandName} className="h-7 w-auto max-w-[132px] rounded-md object-contain xs:h-8 xs:max-w-[150px] sm:h-10 sm:max-w-[190px]" />
              ) : (
                <>
                  <span className="flex min-w-0 flex-col leading-none">
                    <span className="truncate font-display text-xl font-extrabold tracking-tight text-brand-900 lg:text-white sm:text-2xl">
                      {brandName.toUpperCase()}
                    </span>
                    <span className="mt-1 hidden truncate text-2xs font-medium text-white/60 sm:block">
                      {tagline}
                    </span>
                  </span>
                </>
              )}
            </Link>

            {/* ניווט דסקטופ — הפריט הפעיל מקבל קפסולת טורקיז שגולשת בין
                הפריטים (layoutId), כמו בסרגל הצף במובייל. */}
            <nav className="hidden flex-1 items-center gap-0.5 lg:flex" aria-label="ניווט ראשי">
              <NavPill href="/" active={pathname === "/"}>ראשי</NavPill>

              <div
                ref={megaRef}
                className="relative"
                onMouseEnter={() => setMegaOpen(true)}
                onMouseLeave={() => setMegaOpen(false)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setMegaOpen(false);
                }}
              >
                <button
                  type="button"
                  onClick={() => setMegaOpen((v) => !v)}
                  onFocus={() => setMegaOpen(true)}
                  aria-expanded={megaOpen}
                  aria-haspopup="true"
                  className={cn(
                    "relative inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-base font-semibold transition-colors",
                    isCategoryPath(pathname) ? "text-white" : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {isCategoryPath(pathname) && <ActiveCapsule />}
                  <span className="relative">קטגוריות ציוד</span>
                  <ChevronDown
                    className={cn("relative h-4 w-4 transition-transform duration-300", megaOpen && "rotate-180")}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {megaOpen && <MegaMenu categories={categories} />}
                </AnimatePresence>
              </div>

              {DESKTOP_LINKS_AFTER_MEGA.map((l) => (
                <NavPill key={l.href} href={l.href} active={pathname.startsWith(l.href)}>
                  {l.label}
                </NavPill>
              ))}
            </nav>

            {/* פעולות */}
            <div className="ms-auto flex shrink-0 items-center gap-1.5 lg:ms-0">
              {/* אייקון החיפוש הוא מובייל בלבד. בדסקטופ שורת החיפוש
                  המלאה יושבת בהירו מיד מתחת, ואייקון שמוביל לאותו
                  מקום רק גונב תשומת לב משני כפתורי הפעולה שלצידו. */}
              {/* מובייל: שלוש עיגולים לבנים (חיפוש / התראות / פרופיל) כמו
                  ברפרנס — עיגול לבן, צל רך, ותג מספר אדום להתראות. */}
              <div className="flex items-center gap-2 lg:hidden">
                <Link href="/search" aria-label="חיפוש"
                  className="grid h-10 w-10 place-items-center rounded-full bg-white text-brand-900 shadow-[0_8px_18px_-10px_rgb(12_29_64/0.45)] ring-1 ring-white transition-transform active:scale-95">
                  <Search className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
                </Link>
                {user && (
                  <Link href={dashboardHrefFor(user.role)} aria-label={unread > 0 ? `${unread} התראות חדשות` : "התראות"}
                    className="relative grid h-10 w-10 place-items-center rounded-full bg-white text-brand-900 shadow-[0_8px_18px_-10px_rgb(12_29_64/0.45)] ring-1 ring-white transition-transform active:scale-95">
                    <Bell className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
                    {unread > 0 && (
                      <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger-500 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </Link>
                )}
                <Link href={user ? dashboardHrefFor(user.role) : "/login"} aria-label={user ? "האזור האישי" : "כניסה לאזור האישי"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white text-brand-900 shadow-[0_8px_18px_-10px_rgb(12_29_64/0.45)] ring-1 ring-white transition-transform active:scale-95">
                  {user && initial ? <span aria-hidden="true" className="text-sm font-bold leading-none">{initial}</span>
                    : <UserRound className="h-[1.1rem] w-[1.1rem]" strokeWidth={2.2} aria-hidden="true" />}
                </Link>
              </div>

              {user ? (
                <div className="hidden items-center gap-1 lg:flex">
                  <Link
                    href={dashboardHrefFor(user.role)}
                    title={user.fullName ?? "האזור האישי"}
                    aria-label={`האזור האישי של ${user.fullName ?? "המשתמש"}`}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    {/* האות הראשונה של שם המשתמש, לא אייקון גנרי.
                        אווטאר אישי הוא הסימן שאומר "אתה מחובר, וזה
                        החשבון שלך" — אייקון זהה לכולם לא אומר את זה.
                        נפילה לאות מהמייל כשאין שם מלא (הרשמה עם
                        Google לא תמיד מחזירה שם), ולאייקון רק כשאין
                        אפילו מייל. */}
                    {initial ? (
                      <span aria-hidden="true" className="text-sm font-bold leading-none">
                        {initial}
                      </span>
                    ) : (
                      <UserRound className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
                    )}
                  </Link>
                  <form action="/api/auth/signout" method="post">
                    <button
                      type="submit"
                      aria-label="התנתקות"
                      className="grid h-10 w-10 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              ) : (
                /* אייקון משתמש ולא קישור טקסט: זה הדפוס המוכר לאזור
                   אישי, והוא משאיר בפינה בדיוק כפתור טקסט אחד — הכתום
                   — שנקרא כפעולה הראשית. ה-aria-label נושא את המשמעות
                   שהטקסט נשא קודם, כך שקורא מסך לא מאבד כלום. */
                <Link
                  href="/login"
                  title="כניסה לאזור האישי"
                  aria-label="כניסה לאזור האישי"
                  className="hidden h-10 w-10 place-items-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10 lg:grid"
                >
                  <UserRound className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
                </Link>
              )}

              {/* כפתור אחד, לא שניים. "כניסה לבעלי עסקים" הוסר לבקשת
                  בעל האתר — בעל עסק קיים נכנס דרך "כניסה" הרגילה,
                  ו-/business/dashboard מנתב אותו משם לפי התפקיד. */}
              <div className="hidden items-center lg:flex">
                <ButtonLink href="/business/register" variant="accent" size="sm">
                  הצטרפות לחברות
                </ButtonLink>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="פתיחת תפריט"
                aria-expanded={mobileOpen}
                className="grid h-10 w-10 place-items-center rounded-full bg-navy-deep text-white shadow-[0_10px_20px_-8px_rgb(12_29_64/0.6)] transition-transform active:scale-95 lg:hidden"
              >
                <Menu className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
        categories={categories}
      />
    </>
  );
}

function isCategoryPath(pathname: string) {
  return pathname.startsWith("/categories") || pathname.startsWith("/category/");
}

/** קפסולת הפריט הפעיל. layoutId משותף = מעבר רך בין פריטים. */
function ActiveCapsule() {
  const reduced = useReducedMotion();
  return (
    <motion.span
      layoutId="desktop-nav-capsule"
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
      className="absolute inset-0 rounded-full bg-white/12 ring-1 ring-white/15 after:absolute after:inset-x-4 after:-bottom-[3px] after:h-[3px] after:rounded-full after:bg-accent-400"
      aria-hidden="true"
    />
  );
}

function NavPill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex h-10 items-center rounded-full whitespace-nowrap px-2.5 text-sm xl:px-4 xl:text-base font-semibold transition-colors",
        active ? "text-white" : "text-white/80 hover:bg-white/10 hover:text-white",
      )}
    >
      {active && <ActiveCapsule />}
      <span className="relative">{children}</span>
    </Link>
  );
}

/* ============================================================================
   תפריט-על
   ============================================================================ */

function MegaMenu({ categories }: { categories: Category[] }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 10, scale: reduced ? 1 : 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: reduced ? 0 : 6, scale: reduced ? 1 : 0.99 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="glass-strong absolute top-full mt-3 w-[min(920px,92vw)] overflow-hidden rounded-[1.375rem] p-5"
      style={{ insetInlineStart: 0 }}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {categories.slice(0, 6).map((cat) => (
          <div key={cat.id}>
            <Link
              href={`/category/${cat.slug}`}
              className="group mb-2 flex items-center gap-3 rounded-sm p-1.5 transition-colors hover:bg-brand-50"
            >
              <span className="h-12 w-16 shrink-0 overflow-hidden rounded-sm bg-ink-100">
                {cat.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cat.imageUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center bg-brand-50 text-brand-400" aria-hidden="true">
                    <ImageOff className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-ink-800 group-hover:text-brand-700">
                  {cat.name}
                </span>
                <span className="block text-2xs text-ink-400">{businessCountLabel(cat.businessCount ?? 0)}</span>
              </span>
            </Link>
            {cat.children && cat.children.length > 0 && (
              <ul className="space-y-0.5 ps-1">
                {cat.children.slice(0, 4).map((sub) => (
                  <li key={sub.id}>
                    <Link
                      href={`/category/${sub.slug}`}
                      className="block rounded-xs px-2 py-1 text-xs text-ink-500 transition-colors hover:text-brand-700"
                    >
                      {sub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-4">
        <p className="text-xs text-ink-400">
          ציוד, רכבים, חללים וכלים להשכרה — במקום אחד
        </p>
        <Link href="/categories" className="text-xs font-bold text-brand-700 hover:text-brand-500">
          לכל הקטגוריות ←
        </Link>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   תפריט מובייל
   ============================================================================ */

const MENU_ICONS: Record<string, LucideIcon> = {
  "/": Home, "/categories": LayoutGrid, "/search": Search, "/blog": BookOpen,
  "/news": Newspaper, "/about": Info, "/contact": Phone,
};

/**
 * סרגל צד מזכוכית (Liquid Glass) — בהשראת "Glassy Sidebar V10":
 * לוח זכוכית כהה בצבעי המותג, פריטים כגלולות זכוכית, והפריט הפעיל
 * הופך ללשונית לבנה שמתמזגת בעמודה הלבנה שבקצה, עם כפתור הסגירה
 * בראשה ותווית אנכית בתחתיתה.
 */
function MobileMenu({
  open, onClose, user, categories,
}: { open: boolean; onClose: () => void; user: CurrentUser | null; categories: Category[] }) {
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(open, panelRef, onClose);

  const activeLink = NAV_LINKS.find((l) => (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href)));
  const initialLetter = (user?.fullName?.trim()?.[0] ?? user?.email?.trim()?.[0] ?? "").toUpperCase();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[84] bg-brand-950/40 backdrop-blur-[6px] lg:hidden"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="תפריט ניווט"
            tabIndex={-1}
            initial={{ x: reduced ? 0 : "-110%", opacity: reduced ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduced ? 0 : "-110%", opacity: reduced ? 0 : 1 }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="fixed bottom-3 left-3 top-3 z-[85] flex w-[min(88vw,360px)] overflow-hidden rounded-[2rem] bg-gradient-to-b from-navy/95 via-navy-deep/95 to-brand-950/95 text-white shadow-[0_30px_80px_-20px_rgb(5_12_28/0.8),inset_0_1px_0_rgb(255_255_255/0.25)] ring-1 ring-white/25 backdrop-blur-2xl lg:hidden"
            style={{ marginTop: "env(safe-area-inset-top, 0px)" }}
          >
            {/* תוכן */}
            <div className="flex min-w-0 flex-1 flex-col pb-3 pe-1 ps-3 pt-3">
              <div className="flex items-center gap-3 pe-1">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]">
                  <Home className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="font-display text-base font-extrabold">אינדקס</span>
                  <span className="truncate text-xs text-white/60">כל מה שמשכירים, במקום אחד</span>
                </span>
              </div>

              <Link
                href="/search"
                className="mt-3 flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm text-white/70 ring-1 ring-white/15 transition-colors hover:bg-white/15"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                חיפוש חברות…
              </Link>

              <nav className="mt-3 flex-1 overflow-y-auto overscroll-contain pe-1" aria-label="ניווט נייד">
                <ul className="space-y-1.5">
                  {NAV_LINKS.map((l) => {
                    const Icon = MENU_ICONS[l.href] ?? Home;
                    const isActive = activeLink?.href === l.href;
                    return (
                      <li key={l.href} className="relative">
                        <Link
                          href={l.href}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "relative flex min-h-12 items-center gap-3 px-4 text-[0.95rem] font-bold transition-colors",
                            isActive
                              ? "z-10 -me-3 rounded-s-full bg-white text-brand-900 pe-7"
                              : "rounded-full bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/15",
                          )}
                        >
                          <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden="true" />
                          {l.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <p className="mb-2 mt-5 px-2 text-2xs font-bold tracking-widest text-white/50">קטגוריות</p>
                <ul className="space-y-1.5">
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/category/${cat.slug}`}
                        className="flex items-center gap-3 rounded-full bg-white/[0.07] p-1.5 pe-4 ring-1 ring-white/10 transition-colors hover:bg-white/15"
                      >
                        <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white/15">
                          {cat.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={cat.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <span className="grid h-full w-full place-items-center text-white/70" aria-hidden="true">
                              <ImageOff className="h-4 w-4" strokeWidth={1.8} />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{cat.name}</span>
                        <span className="rounded-full bg-white/15 px-2 py-0.5 text-2xs font-bold tabular-nums">
                          {cat.businessCount ?? 0}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              {/* כרטיס משתמש / הצטרפות */}
              <div className="mt-3 space-y-2 pe-1">
                {user ? (
                  <div className="flex items-center gap-3 rounded-full bg-white/10 p-1.5 pe-3 ring-1 ring-white/15">
                    <Link
                      href={dashboardHrefFor(user.role)}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-300 to-accent-500 text-sm font-extrabold">
                        {initialLetter || <UserRound className="h-4 w-4" aria-hidden="true" />}
                      </span>
                      <span className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate text-sm font-bold">{user.fullName ?? "האזור האישי"}</span>
                        <span className="truncate text-2xs text-white/60">{user.email}</span>
                      </span>
                    </Link>
                    <form action="/api/auth/signout" method="post">
                      <button type="submit" aria-label="התנתקות" className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10">
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login" className="grid min-h-11 place-items-center rounded-full bg-white/12 text-sm font-bold ring-1 ring-white/20">
                      כניסה
                    </Link>
                    <Link href="/business/register" className="grid min-h-11 place-items-center rounded-full bg-gradient-to-br from-accent-300 to-accent-500 text-sm font-extrabold text-brand-950 shadow-lg shadow-accent-500/30">
                      הצטרפות לחברות
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* העמודה הלבנה בקצה: כפתור סגירה למעלה ותווית אנכית למטה */}
            <div className="relative flex w-14 shrink-0 flex-col items-center rounded-e-[2rem] bg-white pb-4 pt-3 text-brand-900">
              <button
                type="button"
                onClick={onClose}
                aria-label="סגירת תפריט"
                data-dialog-autofocus
                className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-navy to-navy-deep text-white shadow-lg shadow-navy-deep/40 transition-transform active:scale-95"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="mt-auto text-xs font-extrabold tracking-[0.3em] text-ink-300 [writing-mode:vertical-rl]">
                {activeLink?.label ?? "תפריט"}
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
