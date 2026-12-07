import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

/**
 * "קטגוריות פופולריות" — רשת אריחים מתחת להירו, כמו בהדמיות.
 *
 * כל אריח: צילום הקטגוריה מלמעלה (cover, 4:3) ושורת שם לבנה מתחתיו
 * עם אייקון. שתי עמודות במובייל, שלוש בטאבלט ושש בדסקטופ — כך שש
 * הקטגוריות תמיד ממלאות שורות שלמות בלי חור.
 *
 * התמונות מגיעות מ-categories.image_url (מהאדמין). קטגוריה בלי תמונה
 * נופלת לאייקון על רקע מותג — נקי, וגם סימן למנהל איפה חסרה תמונה.
 */
export async function CategoryRail() {
  const categories = (await getCategoriesWithCounts()).slice(0, 6);
  if (categories.length === 0) return null;

  return (
    <section className="pt-6 sm:pt-8">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-end justify-between gap-4 sm:mb-4">
          <h2 className="font-display text-2xl text-brand-900 sm:text-3xl">קטגוריות פופולריות</h2>
          <Link
            href="/categories"
            className="hidden items-center gap-1 text-sm font-bold text-accent-600 hover:underline sm:inline-flex"
          >
            לכל הקטגוריות
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {categories.map((cat) => (
            <li key={cat.id}>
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
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 220px"
                      className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transform-none"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center text-brand-700">
                      <CategoryIcon name={cat.icon} className="h-10 w-10" />
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2 px-3 py-2.5 sm:py-3">
                  <CategoryIcon name={cat.icon} className="h-5 w-5 shrink-0 text-brand-800" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-sm font-bold leading-tight text-ink-900 sm:text-base">{cat.name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/categories"
          className="mx-auto mt-3 flex min-h-11 w-fit items-center gap-1 px-3 text-base font-bold text-accent-600 sm:hidden"
        >
          לכל הקטגוריות
          <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
