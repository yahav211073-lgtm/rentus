import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SearchX } from "lucide-react";
import { parseSearchParams, searchBusinesses, PAGE_SIZE } from "@/lib/repo/search";
import { SearchBar } from "@/components/search/SearchBar";
import { ActiveFilterChips, FilterRail } from "@/components/search/FilterRail";
import { SortSelect } from "@/components/search/SortSelect";
import { CompanyListCard } from "@/components/business/CompanyListCard";
import { RevealItem, RevealStagger } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getFlatCategories, getCities } from "@/lib/repo/taxonomy";
import { formatNumber } from "@/lib/utils";
import { Pagination, pageHref } from "@/components/search/Pagination";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * מטא-דאטה דינמית.
 *
 * עמוד חיפוש מסונן הוא noindex בכוונה: אלפי צירופי מסננים יוצרים
 * אלפי עמודים כמעט-זהים, וזו בדיוק ההגדרה של תוכן דק. העמודים
 * שכן נועדו להיאנדקס הם /category/[slug] ו-/business/[slug],
 * שיש להם תוכן ייחודי.
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const f = parseSearchParams(await searchParams);

  const parts: string[] = [];
  if (f.q) parts.push(`"${f.q}"`);
  if (f.category) {
    const categories = await getFlatCategories();
    const cat = categories.find((c) => c.slug === f.category);
    if (cat) parts.push(cat.name);
  }
  if (f.city) {
    const cities = await getCities();
    const city = cities.find((c) => c.slug === f.city);
    if (city) parts.push(`ב${city.name}`);
  }

  const title = parts.length ? `חיפוש: ${parts.join(" ")}` : "חיפוש חברות";
  const hasFilters = Boolean(f.category || f.city || f.tags?.length || f.minRating || f.verifiedOnly);

  return {
    title,
    description: "חיפוש מתקדם בין אלפי חברות מאומתות — לפי קטגוריה, עיר, דירוג ומאפיינים.",
    robots: { index: !hasFilters && !f.q, follow: true },
    alternates: { canonical: "/search" },
  };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const filters = parseSearchParams(raw);
  const [result, categories, cities] = await Promise.all([
    searchBusinesses(filters),
    getFlatCategories(),
    getCities(),
  ]);

  const totalPages = Math.ceil(result.total / PAGE_SIZE);

  // עמוד שכבר לא קיים (מחיקה, שינוי סינון, קישור ישן) — מעבירים לעמוד
  // האחרון שיש בו תוצאות, במקום להציג "אין תוצאות" כשיש 22 חברות.
  if (result.total > 0 && result.page > totalPages) {
    redirect(pageHref("/search", raw, totalPages));
  }

  return (
    <div className="bg-ink-50 pb-24 sm:pb-20">
      {/* --- כותרת וחיפוש --- */}
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-brand-900 to-brand-700 pb-6 pt-5 sm:pb-10 sm:pt-8">
        <div className="bg-dots absolute inset-0 opacity-30" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
          <h1 className="mb-3 font-display text-2xl text-white sm:mb-5 sm:text-3xl">
            {filters.q ? <>תוצאות עבור &laquo;{filters.q}&raquo;</> : "חיפוש חברות"}
          </h1>
          <SearchBar variant="compact" defaultQuery={filters.q ?? ""} categories={categories} cities={cities} />
        </div>
      </div>

      <div className="mx-auto max-w-[1480px] px-4 pt-5 sm:px-6 sm:pt-8 lg:px-8">
        <div className="flex gap-7">
          <FilterRail facets={result.facets} total={result.total} categories={categories} cities={cities}>
          </FilterRail>

          <div className="min-w-0 flex-1">
            {/* שורת סיכום ומיון */}
            {/* שורה אחת גם במובייל: הספירה והמיון הם שני פריטים קצרים,
                וערימה שלהם יצרה שתי שורות בגובה 90px לפני התוצאה
                הראשונה. */}
            <div className="mb-4 flex flex-row items-center justify-between gap-3 sm:mb-5">
              <p className="text-xs text-ink-500 sm:text-sm" aria-live="polite">
                נמצאו <strong className="font-bold text-ink-900">{formatNumber(result.total)}</strong> חברות
                {result.total > PAGE_SIZE && (
                  <> · עמוד {result.page} מתוך {totalPages}</>
                )}
              </p>
              <SortSelect />
            </div>

            <ActiveFilterChips categories={categories} cities={cities} />

            {result.items.length === 0 ? (
              <EmptyState query={filters.q} categories={categories} />
            ) : (
              <>
                {/* key לפי העמוד והמסננים: כל עמוד הוא רשת חדשה שמונפשת
                    מחדש, ולא כרטיסים חדשים בתוך מיכל שכבר "נחשף". */}
                <RevealStagger key={pageHref("/search", raw, result.page)} className="grid gap-3 sm:gap-5 xl:grid-cols-2">
                  {result.items.map((b) => (
                    <RevealItem key={b.id}>
                      <CompanyListCard business={b} />
                    </RevealItem>
                  ))}
                </RevealStagger>

                {totalPages > 1 && (
                  <Pagination current={result.page} total={totalPages} params={raw} basePath="/search" />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * מצב ריק.
 *
 * לא "לא נמצאו תוצאות" ותו לא. מצב ריק טוב מציע דרך החוצה —
 * כאן: הסרת מסננים, וקטגוריות פופולריות ללחיצה.
 */
function EmptyState({ query, categories }: { query?: string; categories: { slug: string; name: string; parentId: string | null }[] }) {
  const topLevel = categories.filter((c) => !c.parentId);
  return (
    <div className="rounded-lg border border-dashed border-ink-300 bg-white p-10 text-center sm:p-16">
      <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-ink-100 text-ink-400">
        <SearchX className="h-7 w-7" />
      </span>

      <h2 className="mb-2 font-display text-xl text-ink-900">
        {query ? <>לא מצאנו חברות עבור &laquo;{query}&raquo;</> : "אין תוצאות עם המסננים האלה"}
      </h2>
      <p className="mx-auto mb-7 max-w-md text-base leading-relaxed text-ink-500">
        אפשר לנסות מונח כללי יותר, להסיר חלק מהמסננים, או להתחיל מאחת
        הקטגוריות המבוקשות.
      </p>

      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {topLevel.slice(0, 5).map((c) => (
          <Link
            key={c.slug}
            href={`/category/${c.slug}`}
            className="rounded-full border border-ink-200 px-4 py-2 text-sm font-medium text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            {c.name}
          </Link>
        ))}
      </div>

      <ButtonLink href="/search" variant="secondary" size="md">
        ניקוי החיפוש
      </ButtonLink>
    </div>
  );
}
