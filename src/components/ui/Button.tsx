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

/* השפה החדשה: טורקיז Liquid Glass לפעולה הראשית (accent), כחול מלא
   לפעולה מותגית (primary), וזכוכית חלבית לפעולות משניות (secondary /
   glass). כל הכפתורים בצורת גלולה — הצורה של הרפרנס ושל הסרגל הצף. */
const VARIANTS: VariantMap = {
  primary: cn(
    "bg-gradient-to-b from-brand-600 to-brand-800 text-white",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_24px_-10px_rgba(10,69,144,0.7)]",
    "hover:from-brand-500 hover:to-brand-700",
  ),
  /* טורקיז עם טקסט נייבי (11:1). הלבן על טורקיז נכשל בניגודיות. */
  accent: cn(
    "aqua-capsule font-bold",
    "hover:brightness-[1.04] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_14px_30px_-12px_rgba(6,182,212,0.85)]",
  ),
  secondary: cn(
    "glass-tint text-brand-800",
    "hover:border-brand-300 hover:text-brand-700",
  ),
  glass: cn(
    "glass text-brand-800",
    "hover:text-brand-700",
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
