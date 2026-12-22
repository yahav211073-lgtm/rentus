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
 * square לסיידבר, wide לרצועות רוחב, compact לשורת מודעה במובייל.
 */
export function HouseAd({
  variant = "square",
  className,
}: {
  variant?: "square" | "wide" | "compact";
  className?: string;
}) {
  if (variant === "compact") {
    return (
      <Link
        href="/advertise" data-house-ad="compact"
        className={cn("group surface-card flex h-[5.625rem] items-center gap-3.5 rounded-[var(--radius-banner)] px-3.5 text-start transition-transform active:scale-[0.99]", className)}
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-field text-accent-600">
          <Megaphone className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-bold text-ink-900">יש לכם מודעה לפרסם?</span>
          <span className="mt-0.5 block text-[0.8125rem] text-ink-600">השטח הזה יכול להיות שלכם</span>
        </span>
        <span className="grid bg-ink-100 text-ink-900 h-11 w-11 shrink-0 place-items-center rounded-full">
          <ArrowLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/advertise" data-house-ad={variant}
      className={cn(
        "group surface-card relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-[var(--radius-banner)] px-6 py-7 text-center text-brand-900 transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]",
        variant === "wide" ? "min-h-[168px]" : "min-h-[240px]",
        className,
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-field text-accent-600">
        <Megaphone className="h-6 w-6" aria-hidden="true" />
      </span>
      <span>
        <span className="block text-lg font-bold leading-tight">יש לכם מודעה לפרסם?</span>
        <span className="mt-1 block text-sm leading-snug text-ink-600">השטח הזה יכול להיות שלכם — מול גולשים שכבר מחפשים ציוד להשכרה</span>
      </span>
      <span className="cta inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-bold">
        לפרטים על פרסום
        <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}
