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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] px-3 lg:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}
    >
      <ul
        className={cn(
          "pointer-events-auto mx-auto flex max-w-md items-stretch justify-between rounded-full bg-navy-deep/95 p-1.5 shadow-[0_18px_40px_-12px_rgb(5_12_28/0.6)] ring-1 ring-white/10 backdrop-blur-xl",
          "transition-[height,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          compact ? "h-[52px] translate-y-1" : "h-[62px]",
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
                className={cn(
                  "relative flex w-full flex-col items-center justify-center gap-0.5 rounded-full text-2xs font-bold",
                  "transition-[color,transform] duration-200 active:scale-[0.94]",
                  active ? "text-white" : "text-white/60",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-capsule"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-white/15 ring-1 ring-white/20"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className="relative h-5 w-5"
                  strokeWidth={active ? 2.4 : 2}
                  aria-hidden="true"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative leading-none transition-[opacity,max-height] duration-200",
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
