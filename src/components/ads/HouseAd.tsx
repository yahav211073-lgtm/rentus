import Link from "next/link";
import { Megaphone, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * קריאייטיב ברירת המחדל של רנטוס — מה שמוצג במשבצת פרסום שאין בה
 * מפרסם משלם.
 *
 * ההחלטה כאן היא הפוכה ממה שהיה קודם (משבצת ריקה שלא מרונדרת בכלל):
 * שטח פרסומי ריק הוא שטח מכירה מבוזבז, והמשבצת עצמה היא הפרסומת
 * הטובה ביותר לשטח הפרסומי. חשוב לא פחות — המשבצת שומרת על הגובה
 * שלה, כך שהפריסה לא קופצת ברגע שמנהל מעלה קריאייטיב אמיתי.
 *
 * שני יחסים: square לסיידבר (300×250), wide לרצועות הרוחב.
 */
export function HouseAd({
  variant = "square",
  className,
}: {
  variant?: "square" | "wide" | "compact";
  className?: string;
}) {
  const wide = variant === "wide";
  const compact = variant === "compact";

  return (
    <Link
      href="/advertise"
      data-house-ad={variant}
      className={cn(
        "@container group relative flex items-center justify-center overflow-hidden rounded-[1.25rem] text-center text-brand-900 transition-[transform,box-shadow] duration-200 hover:shadow-[var(--shadow-lg)] active:scale-[0.99]",
        /* כמו בהדמיות: הקומפקטי הוא גלולה לבנה עם מסגרת כתומה, הגדולים
           כרטיס לבן מלא עם כפתור כתום. */
        compact ? "cta-outline" : "surface-card",
        /* קומפקטי נשאר רצועה אופקית קצרה בכל הרוחבים — היא תוכננה
           לגובה שורת ה-BenefitsStrip. הריבוע/הרחב הופכים לריבוע
           אמיתי (aspect-square) במובייל, כדי לתפוס בדיוק את אותו
           שטח שבאנר אמיתי (BannerCard) יתפוס כשיוחלף פנימה — בלי
           קפיצת layout ברגע שמנהל מעלה קריאייטיב. מ-sm ומעלה חוזרים
           לגובה הקבוע שתוכנן לעמודת צד/רצועת רוחב בדסקטופ. */
        compact
          ? "min-h-[84px] flex-row gap-3 px-4 py-3 text-start lg:flex-col lg:justify-center lg:gap-2 lg:px-3 lg:text-center"
          : cn(
              "aspect-square flex-col gap-3 px-6 py-8 text-center",
              wide
                ? "sm:aspect-auto sm:min-h-[168px] sm:px-7 sm:py-7"
                : "sm:aspect-auto sm:min-h-[240px] sm:px-6 sm:py-8",
            ),
        className,
      )}
    >
      {/* רשת עדינה ברקע במקום גרדיאנט: היא נותנת למשבצת מרקם שמבדיל
          אותה מפאנל תוכן רגיל, בלי להתחרות בקריאייטיב אמיתי שיחליף
          אותה בהמשך. */}
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute -top-10 h-32 w-48 rounded-full bg-accent-100/50 blur-2xl", compact && "hidden")} style={{ insetInlineStart: "-2rem" }}
      />

      <span className={cn(
        "relative grid shrink-0 place-items-center rounded-full bg-accent-50 text-accent-600 ring-1 ring-accent-200",
        compact ? "h-9 w-9 bg-transparent ring-0 lg:hidden" : "h-10 w-10 sm:h-12 sm:w-12",
      )}>
        <Megaphone className={compact ? "h-4.5 w-4.5" : "h-5 w-5 sm:h-6 sm:w-6"} strokeWidth={2} aria-hidden="true" />
      </span>

      <span className={cn("relative min-w-0", compact ? "flex-1" : "flex-none")}>
        <span className={cn("block font-display font-extrabold leading-tight", compact ? "text-sm" : "text-sm sm:text-xl @max-[13rem]:text-base")}>
          יש לכם מודעה לפרסם?
        </span>
        <span className={cn("mt-1 block text-sm leading-snug text-ink-600 @max-[13rem]:hidden", compact && "hidden")}>
          השטח הזה יכול להיות שלכם — מול גולשים שכבר מחפשים ציוד להשכרה
        </span>
      </span>

      <span className={cn(
        "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-bold",
        compact ? "min-h-9 px-1 text-xs text-accent-600" : "cta min-h-10 px-4 text-xs sm:gap-2 sm:px-5 sm:text-sm",
      )}>
        {compact ? <span className="sr-only">פרסום באתר</span> : <><span className="sm:hidden">פרסום באתר</span><span className="hidden sm:inline @max-[13rem]:hidden">לפרטים על פרסום</span><span className="hidden @max-[13rem]:sm:inline">פרסום באתר</span></>}
        <ArrowLeft
          className={cn("transition-transform duration-200 group-hover:-translate-x-1", compact ? "h-3.5 w-3.5" : "h-3.5 w-3.5 sm:h-4 sm:w-4")}
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}
