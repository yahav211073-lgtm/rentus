"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { BookOpen, LayoutGrid, Home, Search, UserRound } from "lucide-react";
import { useCompactOnScroll } from "@/lib/hooks/browser-state";
import { cn } from "@/lib/utils";

/**
 * סרגל ניווט צף — מובייל וטאבלט בלבד (Liquid Glass).
 *
 * גלולת זכוכית חלבית שמרחפת מעל התוכן, במרחק מהשוליים ומעל אזור
 * הבטיחות של האייפון — לא פס שמודבק לתחתית. הפריט הפעיל נצבע בכתום
 * עם קפסולה בהירה שגולשת בין הפריטים (layoutId), כך שמעבר עמוד מרגיש כמו
 * תנועה אחת רציפה ולא כמו החלפת צבע.
 *
 * בגלילה למטה הסרגל מצטמצם בעדינות (התוויות נעלמות, הגובה יורד)
 * כדי לפנות מקום לתוכן, וחוזר מיד בגלילה למעלה. התוויות נשארות
 * זמינות לקורא מסך דרך aria-label גם כשהן מוסתרות חזותית.
 *
 * חמשת היעדים הם המסלולים האמיתיים של האתר. "אזור אישי" מוביל
 * לכניסה, ולמשתמש מחובר — ללוח הבקרה המתאים לתפקידו.
 *
 * לא מרונדר בעמודי הניהול (שם יש AdminShell).
 */

const ITEMS = [
  { href: "/", label: "ראשי", Icon: Home },
  { href: "/categories", label: "קטגוריות", Icon: LayoutGrid },
  { href: "/search", label: "חיפוש", Icon: Search },
  { href: "/blog", label: "מדריכים", Icon: BookOpen },
  { href: "/login", label: "אזור אישי", Icon: UserRound },
] as const;

const STAFF_ROLES = new Set(["admin", "moderator", "editor"]);

export function MobileTabBar({
  isLoggedIn, userRole,
}: { isLoggedIn: boolean; userRole?: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const compact = useCompactOnScroll(160);

  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/categories") {
      return pathname.startsWith("/categories") || pathname.startsWith("/category/");
    }
    if (href === "/search") return pathname.startsWith("/search");
    if (href === "/login") {
      return pathname.startsWith("/login")
        || pathname.startsWith("/signup")
        || pathname.startsWith("/business/dashboard");
    }
    return pathname.startsWith(href);
  };

  return (
    <nav
      aria-label="ניווט מהיר"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] px-4 lg:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
    >
      {/* גלולת זכוכית לבנה; הפריט הפעיל מקבל בועה צבעונית שבולטת מעל
          הקו העליון וגולשת בין הפריטים (layoutId) — כמו ברפרנס. */}
      <ul
        className={cn(
          "pointer-events-auto relative mx-auto flex max-w-md items-stretch justify-between rounded-full bg-white/85 px-2 ring-1 ring-white backdrop-blur-2xl",
          "shadow-[inset_0_1px_0_rgb(255_255_255),0_20px_44px_-16px_rgb(12_29_64/0.35)]",
          "transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          compact ? "h-[54px]" : "h-[66px]",
        )}
      >
        {ITEMS.map(({ href, label, Icon }) => {
          const target = href === "/login" && isLoggedIn
            ? (userRole && STAFF_ROLES.has(userRole) ? "/admin" : "/business/dashboard")
            : href;
          const active = isActive(href);

          return (
            <li key={href} className="flex flex-1">
              <Link
                href={target}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className="relative flex w-full flex-col items-center justify-end gap-1 pb-2 text-2xs font-bold transition-transform duration-200 active:scale-[0.94]"
              >
                <span className="relative grid h-7 w-7 place-items-center">
                  {active && (
                    <motion.span
                      layoutId="tabbar-bubble"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                      className="absolute -top-8 left-1/2 -ml-[1.625rem] h-[3.25rem] w-[3.25rem] rounded-full bg-gradient-to-br from-accent-300 to-accent-500 shadow-lg shadow-accent-500/45 ring-[5px] ring-white/80"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative h-[1.3rem] w-[1.3rem] transition-transform duration-300",
                      active ? "-translate-y-5 text-white" : "text-ink-500",
                    )}
                    strokeWidth={active ? 2.3 : 1.9}
                    aria-hidden="true"
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "leading-none transition-[opacity,max-height] duration-200",
                    active ? "text-brand-900" : "text-ink-500",
                    compact ? "max-h-0 opacity-0" : "max-h-4 opacity-100",
                  )}
                >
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
