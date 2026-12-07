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
            <li key={cat.id} className={`w-[7.75rem] shrink-0 snap-start sm:w-40 lg:w-auto ${i >= 6 ? "lg:hidden" : ""}`}>
              <Link
                href={`/category/${cat.slug}`}
                className="group surface-card flex h-full flex-col overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-lg)] motion-reduce:transform-none"
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden bg-brand-50">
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
                <span className="flex min-h-11 items-center gap-1.5 px-2.5 py-2 sm:gap-2 sm:px-3 sm:py-3">
                  <CategoryIcon name={cat.icon} className="hidden h-5 w-5 shrink-0 text-brand-800 sm:block" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-xs font-bold leading-tight text-ink-900 sm:text-base">{cat.name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

      </div>
    </section>
  );
}
