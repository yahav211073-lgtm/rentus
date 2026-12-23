"use client";

import { imageUrl } from "@/lib/image-url";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, ChevronDown, Heart, ImageOff, LogOut, Menu, UserRound } from "lucide-react";

import { ButtonLink } from "@/components/ui/Button";
import { AreaPicker } from "@/components/layout/AreaPicker";
import { GlassSidebar } from "@/components/layout/GlassSidebar";
import { NAV_LINKS, dashboardHrefFor } from "@/components/layout/nav-links";
import { TopUtilityBar } from "@/components/layout/TopUtilityBar";
import { useScrolledPast } from "@/lib/hooks/browser-state";
import { businessCountLabel, cn } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth";
import type { SimpleArea, SimpleCity } from "@/lib/repo/taxonomy";
import type { Category } from "@/types/domain";

interface HeaderProps {
  user: CurrentUser | null;
  brandName: string;
  tagline: string;
  logoUrl?: string | null;
  categories: Category[];
  areas: SimpleArea[];
  cities: SimpleCity[];
  phone: string;
  unread?: number;
}

/**
 * הסרגל העליון. לבן נקי בראש העמוד, זכוכית חלבית בגלילה.
 *
 * מובייל (MobileHeader): תפריט ולוגו בימין, בורר אזור במרכז, התראות
 * ופרופיל בשמאל. דסקטופ: ניווט מלא עם תפריט-על לקטגוריות, שנפתח
 * גם במקלדת ונסגר ב-Escape.
 */
export function Header(props: HeaderProps) {
  const { user, brandName, tagline, categories, phone } = props;
  const scrolled = useScrolledPast(8);
  const [megaOpen, setMegaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  /* סגירה במעבר עמוד — בזמן הרינדור, כדי שהתפריט לא יישאר לפריים
     אחד מעל העמוד החדש. */
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setMegaOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMegaOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const initial = (user?.fullName?.trim()?.[0] ?? user?.email?.trim()?.[0] ?? "").toUpperCase() || null;

  return (
    <>
      <header data-scrolled={scrolled} className="glass-bar fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top,0px)]">
        <TopUtilityBar brandName={brandName} tagline={tagline} phone={phone} />

        <MobileHeader {...props} initial={initial} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />

        <div className="mx-auto hidden h-[68px] max-w-[1200px] items-center gap-6 px-8 lg:flex">
          <Logo {...props} />
          <nav className="flex flex-1 items-center gap-0.5" aria-label="ניווט ראשי">
            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setMegaOpen(false); }}
            >
              <button
                type="button" onClick={() => setMegaOpen((v) => !v)}
                aria-expanded={megaOpen} aria-haspopup="true"
                className={cn(NAV_ITEM, isCategoryPath(pathname) ? "text-accent-600" : "text-ink-800 hover:bg-ink-100")}
              >
                קטגוריות
                <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", megaOpen && "rotate-180")} aria-hidden="true" />
                {isCategoryPath(pathname) && <ActiveLine />}
              </button>
              <AnimatePresence>{megaOpen && <MegaMenu categories={categories} />}</AnimatePresence>
            </div>
            {NAV_LINKS.filter((l) => l.desktop).map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
                  className={cn(NAV_ITEM, active ? "text-accent-600" : "text-ink-800 hover:bg-ink-100")}>
                  {l.label}
                  {active && <ActiveLine />}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link href="/favorites" aria-label="מועדפים" title="מועדפים" className={ROUND}>
              <Heart className="h-5 w-5" aria-hidden="true" />
            </Link>
            <UserActions {...props} initial={initial} />
            {user && (
              <form action="/api/auth/signout" method="post">
                <button type="submit" aria-label="התנתקות" title="התנתקות" className={ROUND}>
                  <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
              </form>
            )}
            <ButtonLink href="/business/register" variant="accent" size="md">הצטרפות לחברות</ButtonLink>
          </div>
        </div>
      </header>

      <GlassSidebar open={menuOpen} onClose={() => setMenuOpen(false)} user={user} initial={initial} categories={categories} phone={phone} />
    </>
  );
}

const ROUND = "relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-field text-brand-900 transition-[transform,background-color] hover:bg-ink-200 active:scale-95";
const NAV_ITEM = "relative inline-flex h-11 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[0.9375rem] font-semibold transition-colors xl:px-4";

function MobileHeader({
  menuOpen, onMenu, ...props
}: HeaderProps & { initial: string | null; menuOpen: boolean; onMenu: () => void }) {
  return (
    <div className="flex h-14 items-center gap-2 px-4 sm:h-[68px] sm:px-6 lg:hidden">
      <button
        type="button" onClick={onMenu} aria-label="פתיחת תפריט" aria-expanded={menuOpen}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-white transition-transform active:scale-95"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>
      <Logo {...props} />
      <div className="flex min-w-0 flex-1 justify-center">
        <Suspense><AreaPicker areas={props.areas} cities={props.cities} /></Suspense>
      </div>
      <UserActions {...props} />
    </div>
  );
}

/** כשיש לוגו מוצג רק הוא — שם המותג כבר חלק ממנו. */
function Logo({ logoUrl, brandName }: Pick<HeaderProps, "logoUrl" | "brandName">) {
  return (
    <Link href="/" className="flex h-11 min-w-0 shrink items-center" aria-label="לעמוד הבית">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(logoUrl, 384)} fetchPriority="high" alt={brandName} className="h-11 w-auto max-w-[116px] object-contain lg:h-14 lg:max-w-[190px]" />
      ) : (
        <span className="truncate text-xl font-extrabold tracking-tight text-brand-900 sm:text-2xl">{brandName.toUpperCase()}</span>
      )}
    </Link>
  );
}

function UserActions({ user, unread = 0, initial }: Pick<HeaderProps, "user" | "unread"> & { initial: string | null }) {
  return (
    <>
      {user && (
        <Link href={dashboardHrefFor(user.role)} aria-label={unread > 0 ? `${unread} התראות חדשות` : "התראות"} className={ROUND}>
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger-500 px-1 text-[0.6875rem] font-bold leading-none text-white ring-2 ring-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
      )}
      <Link
        href={user ? dashboardHrefFor(user.role) : "/login"}
        aria-label={user ? `האזור האישי של ${user.fullName ?? "המשתמש"}` : "כניסה לאזור האישי"}
        className={ROUND}
      >
        {initial ? <span aria-hidden="true" className="text-base font-bold leading-none">{initial}</span>
          : <UserRound className="h-5 w-5" aria-hidden="true" />}
      </Link>
    </>
  );
}

function isCategoryPath(pathname: string) {
  return pathname.startsWith("/categories") || pathname.startsWith("/category/");
}

function ActiveLine() {
  const reduced = useReducedMotion();
  return (
    <motion.span
      layoutId="desktop-nav-line" aria-hidden="true"
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
      className="absolute inset-x-4 bottom-0 h-[3px] rounded-full bg-accent-500"
    />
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
      className="absolute top-full rounded-[var(--radius-banner)] bg-white shadow-[var(--shadow-float)] ring-1 ring-ink-900/5 w-[min(920px,92vw)] overflow-hidden p-5"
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
                    src={imageUrl(cat.imageUrl, 128)}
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
                <span className="block text-2xs text-ink-500">{businessCountLabel(cat.businessCount ?? 0)}</span>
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
        <p className="text-xs text-ink-500">
          ציוד, רכבים, חללים וכלים להשכרה — במקום אחד
        </p>
        <Link href="/categories" className="text-xs font-bold text-brand-700 hover:text-brand-500">
          לכל הקטגוריות ←
        </Link>
      </div>
    </motion.div>
  );
}
