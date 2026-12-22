"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Home, LayoutGrid, Search, UserRound } from "lucide-react";
import { dashboardHrefFor } from "@/components/layout/nav-links";
import { cn } from "@/lib/utils";

/**
 * סרגל הניווט התחתון (מובייל וטאבלט) — גלולת Liquid Glass צפה.
 *
 * החומר עצמו (טשטוש, השתקפות, שפה) מוגדר ב-.liquid-glass; כאן נמצאת
 * ההתנהגות:
 * · הפריט הפעיל מתרומם 5px, ומאחוריו עדשת זכוכית שגולשת בקפיץ.
 * · הבחירה מיידית עם הלחיצה, לפני שהעמוד החדש נטען.
 * · כשתמונה עוברת מתחת לסרגל הוא נעשה אטום יותר (data-over), כדי
 *   שהתוויות יישארו קריאות.
 */
const ITEMS = [
  { key: "home", href: "/", label: "בית", Icon: Home },
  { key: "search", href: "/search", label: "חיפוש", Icon: Search },
  { key: "categories", href: "/categories", label: "קטגוריות", Icon: LayoutGrid },
  { key: "favorites", href: "/favorites", label: "מועדפים", Icon: Heart },
  { key: "account", href: "/login", label: "אזור אישי", Icon: UserRound },
] as const;

function keyFor(pathname: string) {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/search")) return "search";
  if (pathname.startsWith("/categor")) return "categories";
  if (pathname.startsWith("/favorites")) return "favorites";
  if (/^\/(login|signup|business\/dashboard)/.test(pathname)) return "account";
  return null;
}

/** האם תמונה, וידאו או משטח כהה נמצאים כרגע מאחורי הסרגל. */
function useOverMedia(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      timer = undefined;
      const el = ref.current;
      if (!el || el.offsetParent === null && getComputedStyle(el).display === "none") return;
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      const y = r.top + r.height / 2;
      setOver([0.2, 0.5, 0.8].some((f) =>
        document.elementsFromPoint(r.left + r.width * f, y)
          .some((n) => !el.contains(n) && (n.tagName === "IMG" || n.tagName === "VIDEO" || n.tagName === "FOOTER"))));
    };
    const onScroll = () => { timer ??= setTimeout(read, 140); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, [ref, enabled]);
  return over;
}

export function LiquidGlassBottomNav({ userRole }: { userRole?: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLUListElement>(null);
  const hidden = pathname.startsWith("/admin");
  const over = useOverMedia(ref, !hidden);
  const [pressed, setPressed] = useState<{ key: string; from: string } | null>(null);
  const current = pressed?.from === pathname ? pressed.key : keyFor(pathname);
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 460, damping: 30, mass: 0.9 };

  if (hidden) return null;

  return (
    <nav
      aria-label="ניווט מהיר"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] px-[1.125rem] lg:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
    >
      <ul
        ref={ref}
        data-over={over}
        className="liquid-glass pointer-events-auto mx-auto grid h-[4.125rem] max-w-md grid-cols-5 p-1"
      >
        {ITEMS.map(({ key, href, label, Icon }) => {
          const active = key === current;
          return (
            <li key={key}>
              <Link
                href={key === "account" && userRole ? dashboardHrefFor(userRole) : href}
                aria-current={active ? "page" : undefined}
                onClick={() => setPressed({ key, from: pathname })}
                className="relative flex h-full flex-col items-center justify-center rounded-full"
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-lens" transition={spring}
                    className="liquid-lens absolute inset-0" aria-hidden="true"
                  />
                )}
                <motion.span
                  className="relative" initial={false}
                  animate={{ y: active && !reduced ? -4 : 0, scale: active ? 1.08 : 1 }}
                  transition={spring} whileTap={{ scale: 0.86 }}
                >
                  <Icon
                    className={cn("h-[1.4rem] w-[1.4rem] transition-colors duration-150", active ? "text-accent-500" : "text-ink-800")}
                    strokeWidth={active ? 2.4 : 1.9} aria-hidden="true"
                  />
                </motion.span>
                <span className={cn("relative mt-0.5 text-[0.6875rem] leading-none", active ? "font-bold text-brand-900" : "font-medium text-ink-800")}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
