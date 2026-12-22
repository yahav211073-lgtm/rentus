import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface InteriorHeroProps {
  title: string;
  description?: string;
  imageUrl?: string;
  eyebrow?: string;
  action?: { label: string; href: string };
  compact?: boolean;
}

/**
 * כותרת פנימית אחידה — רצועה נייבי מקצה לקצה מתחת לסרגל, כמו בהדמיות.
 *
 * במובייל היא קצרה בכוונה: שלט ולא במה, כדי שהתוכן עצמו יתחיל מעל
 * הקיפול. התמונה בחיתוך cover עם מיקוד אופקי שונה לפי רוחב — במובייל
 * המרכז (הבמה והאוהלים), בדסקטופ קצת ימינה כדי שהכותרת תשב על שמיים.
 * שכבת כחול כהה מתחת לטקסט שומרת על ניגודיות AA בכל תמונה.
 */
export function InteriorHero({
  title, description, imageUrl = "/images/hero-rental.webp", eyebrow, action, compact = false,
}: InteriorHeroProps) {
  return (
    /* רצועה נייבי שממשיכה את הסרגל העליון בלי תפר, והתוכן נכנס מתחתיה
       כ"גיליון" בצבע הרקע עם פינות עליונות מעוגלות — המבנה של המסכים
       הפנימיים בהדמיות. התמונה עמומה מאוד ברקע, רק כמרקם. */
    <section className="relative isolate mb-3 overflow-hidden bg-navy sm:mb-4">
      <Image src={imageUrl} alt="" fill priority sizes="100vw" className="object-cover object-[50%_45%] opacity-25 mix-blend-luminosity" />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/85 to-navy-deep/90" aria-hidden="true" />

      <div className={`relative mx-auto flex max-w-[1200px] flex-col gap-4 px-5 sm:gap-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 ${compact ? "pb-10 pt-5 sm:pb-14 sm:pt-8" : "pb-12 pt-6 sm:pb-16 sm:pt-10"}`}>
        <div className="max-w-3xl">
          {eyebrow && <p className="mb-1.5 text-2xs font-bold tracking-wide text-accent-300 sm:mb-2 sm:text-xs">{eyebrow}</p>}
          <h1 className="font-display text-3xl leading-tight text-white lg:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:mt-3 sm:text-base lg:text-lg">{description}</p>}
        </div>
        {action && (
          <Link href={action.href} className="cta inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full px-5 text-sm font-bold transition-transform hover:-translate-y-0.5 active:scale-[0.98] lg:self-auto">
            {action.label}
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 h-6 rounded-t-[1.5rem] bg-[var(--page-bg)] sm:h-8 sm:rounded-t-[2rem]" aria-hidden="true" />
    </section>
  );
}
