"use client";

import Link from "next/link";
import { forwardRef } from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * כפתור.
 *
 * שתי החלטות שכדאי לשים לב אליהן:
 *
 * 1. ה-hover מרים ב-1px בלבד (‎-translate-y-px‎). זה נשמע כמו כלום, וזה
 *    בדיוק העניין — הרמה של 4px מרגישה זולה, הרמה של 1px מרגישה יקרה.
 *
 * 2. ה-active מחזיר ל-0 ומקטין את הצל. משוב מישוש שגורם ללחיצה
 *    להרגיש כמו לחיצה על משהו פיזי ולא כמו שינוי צבע.
 */

type Variant = "primary" | "accent" | "secondary" | "glass" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg" | "xl" | "icon";

type VariantMap = Record<Variant, string>;

/* השפה: כתום לפעולה הראשית (accent), נייבי מלא
   לפעולה מותגית (primary), וזכוכית חלבית לפעולות משניות (secondary /
   glass). כל הכפתורים בצורת גלולה — הצורה של הרפרנס ושל הסרגל הצף. */
const VARIANTS: VariantMap = {
  /* כהה זכוכיתי — כמו כפתורי "Get Started" / הצ'יפ הפעיל ברפרנסים */
  primary: cn(
    "bg-gradient-to-b from-navy to-navy-deep text-white",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(0,0,0,0.3),0_14px_28px_-12px_rgba(8,19,44,0.7)]",
    "hover:from-brand-700 hover:to-navy-deep",
  ),
  /* כתום מלא עם טקסט לבן — הפעולה הראשית, כמו בהדמיות. */
  accent: "cta font-bold",
  /* Liquid Glass: שקוף חלבי, קצה לבן, טשטוש מאחור */
  secondary: cn(
    "glass-tint text-ink-900 backdrop-blur-xl",
    "hover:bg-white/90",
  ),
  glass: cn(
    "glass-tint text-ink-900 backdrop-blur-xl",
    "hover:bg-white/90",
  ),
  outline: cn(
    "bg-transparent text-brand-800 border-2 border-brand-800/25",
    "hover:border-brand-800/60 hover:bg-brand-50",
  ),
  ghost: "bg-transparent text-ink-700 hover:bg-brand-50 hover:text-brand-800",
  danger: "bg-danger-500 text-white shadow-sm hover:bg-danger-700",
};

/* רדיוסים גדולים יותר מבעבר (xs/sm → md/lg). הכפתור הכתום
   "הצטרפות לחברות" נראה חד מדי ליד סרגל הניווט המעוגל, ורדיוס
   הוא תכונה של הכפתור ולא של מופע בודד — לכן זה כאן ולא כ-className
   נקודתי, אחרת כל שאר הכפתורים באתר היו נשארים חדים ליד אחד מעוגל. */
const SIZES: Record<Size, string> = {
  sm:   "h-10 px-4   text-sm gap-1.5 rounded-full",
  md:   "h-11 px-5   text-base gap-2 rounded-full",
  lg:   "h-13 px-7   text-md gap-2.5 rounded-full",
  xl:   "h-15 px-9   text-lg gap-3 rounded-full",
  icon: "h-11 w-11 rounded-full",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children?: ReactNode;
  /** אייקון שמופיע בצד ההתחלה (ימין ב-RTL) */
  icon?: ReactNode;
  /** אייקון בצד הסיום */
  iconEnd?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
}

const base = cn(
  "relative inline-flex items-center justify-center font-semibold",
  "transition-[transform,box-shadow,background-color,border-color,color]",
  "duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:-translate-y-px active:translate-y-0 active:scale-[0.985]",
  "disabled:pointer-events-none disabled:opacity-50",
  "whitespace-nowrap select-none",
);

export type ButtonProps = BaseProps & ComponentPropsWithoutRef<"button">;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, children, icon, iconEnd,
    loading, fullWidth, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, VARIANTS[variant], SIZES[size], fullWidth && "w-full", className)}
      {...props}
    >
      {loading ? <Spinner /> : icon}
      {children}
      {!loading && iconEnd}
    </button>
  );
});

export type ButtonLinkProps = BaseProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "className"> & { href: string };

export function ButtonLink({
  variant = "primary", size = "md", className, children, icon, iconEnd, fullWidth, ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(base, VARIANTS[variant], SIZES[size], fullWidth && "w-full", className)}
      {...props}
    >
      {icon}
      {children}
      {iconEnd}
    </Link>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
      <path className="opacity-90" fill="currentColor"
        d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
    </svg>
  );
}
