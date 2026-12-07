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
 * כותרת פנימית אחידה — במה מעוגלת עם תמונת הפתיחה המקורית, שיושבת
 * על הרקע הלבן ולא נמתחת מקצה לקצה (כמו בהדמיות).
 *
 * במובייל היא קצרה בכוונה: שלט ולא במה, כדי שהתוכן עצמו יתחיל מעל
 * הקיפול. התמונה בחיתוך cover עם מיקוד אופקי שונה לפי רוחב — במובייל
 * המרכז (הבמה והאוהלים), בדסקטופ קצת ימינה כדי שהכותרת תשב על שמיים.
 * שכבת כחול כהה מתחת לטקסט שומרת על ניגודיות AA בכל תמונה.
 */
export function InteriorHero({
  title, description, imageUrl = "/images/hero-stage.jpg", eyebrow, action, compact = false,
}: InteriorHeroProps) {
  return (
    <section className="px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
      <div className={`relative isolate mx-auto max-w-[1480px] overflow-hidden rounded-[1.5rem] bg-brand-950 sm:rounded-[1.75rem] ${compact ? "py-6 sm:py-9 lg:py-11" : "py-7 sm:py-12 lg:py-16"}`}>
        <Image src={imageUrl} alt="" fill priority sizes="(max-width: 1480px) 100vw, 1480px" className="object-cover object-[50%_45%] opacity-60 lg:object-[60%_40%]" />
        <div className="absolute inset-0 bg-[linear-gradient(270deg,rgb(8_19_44/0.92)_0%,rgb(10_45_96/0.72)_55%,rgb(8_19_44/0.55)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-brand-950/50 to-transparent" />

        <div className="relative flex flex-col gap-4 px-5 sm:gap-5 sm:px-9 lg:flex-row lg:items-end lg:justify-between lg:px-12">
          <div className="max-w-3xl">
            {eyebrow && <p className="mb-1.5 text-2xs font-bold tracking-wide text-aqua-300 sm:mb-2 sm:text-xs">{eyebrow}</p>}
            <h1 className="font-display text-2xl leading-tight text-white sm:text-3xl lg:text-4xl">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:mt-3 sm:text-base lg:text-lg">{description}</p>}
          </div>
          {action && (
            <Link href={action.href} className="aqua-capsule inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full px-5 text-sm font-bold transition-transform hover:-translate-y-0.5 active:scale-[0.98] lg:self-auto">
              {action.label}
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
