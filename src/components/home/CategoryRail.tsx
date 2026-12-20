import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

/**
 * "קטגוריות פופולריות" — רשת אריחים מתחת להירו, כמו בהדמיות.
 *
 * כל אריח: צילום הקטגוריה מלמעלה (cover, 4:3) ושורת שם לבנה מתחתיו
 * עם אייקון. בטלפון פס גלילה אופקי, בדסקטופ רשת של שש.
 *
 * התמונות מגיעות מ-categories.image_url (מהאדמין). קטגוריה בלי תמונה
 * נופלת לאייקון על רקע מותג — נקי, וגם סימן למנהל איפה חסרה תמונה.
 */
export async function CategoryRail() {
  const categories = (await getCategoriesWithCounts()).slice(0, 10);
  if (categories.length === 0) return null;

  return (
    <section className="pt-4 sm:pt-8">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-end justify-between gap-4 sm:mb-4">
          <h2 className="font-display text-xl text-brand-900 sm:text-3xl">קטגוריות פופולריות</h2>
          <Link
            href="/categories"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-600 hover:underline"
          >
            לכל הקטגוריות
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* בטלפון פס אחד שגוללים לצדדים — חוסך כמעט מסך שלם של גובה, כדי
            שהחברות המומלצות יופיעו כבר בגלילה הראשונה. מ-lg רשת של שש. */}
        <ul className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 pt-1">
          {categories.map((cat, i) => (
            <li key={cat.id} className={`w-[4.9rem] shrink-0 snap-start sm:w-28 lg:w-auto ${i >= 6 ? "lg:hidden" : ""}`}>
              <Link
                href={`/category/${cat.slug}`}
                className="group flex h-full flex-col items-center gap-2 lg:rounded-[1.75rem] lg:bg-white lg:shadow-[0_18px_40px_-22px_rgb(12_29_64/0.28)] lg:items-stretch lg:gap-0 lg:overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-1 lg:hover:shadow-[var(--shadow-lg)] motion-reduce:transform-none"
              >
                <span className="relative block aspect-square w-[4.25rem] overflow-hidden rounded-full bg-white shadow-[0_8px_20px_-10px_rgb(12_29_64/0.35)] ring-1 ring-white sm:w-20 lg:aspect-[4/3] lg:w-full lg:rounded-none lg:shadow-none lg:ring-0">
                  {cat.imageUrl ? (
                    <Image
                      src={cat.imageUrl}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 124px, (max-width: 1024px) 160px, 220px"
                      className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transform-none"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center text-brand-700">
                      <CategoryIcon name={cat.icon} className="h-8 w-8 sm:h-10 sm:w-10" />
                    </span>
                  )}
                </span>
                <span className="flex items-start justify-center gap-1.5 text-center lg:min-h-11 lg:items-center lg:justify-start lg:px-3 lg:py-3 lg:text-start">
                  <CategoryIcon name={cat.icon} className="hidden h-5 w-5 shrink-0 text-brand-800 lg:block" />
                  <span className="line-clamp-2 min-w-0 text-[11px] font-bold leading-tight text-ink-800 sm:text-xs lg:text-base lg:flex-1">{cat.name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

      </div>
    </section>
  );
}
