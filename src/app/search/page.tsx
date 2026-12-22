import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, X } from "lucide-react";
import { parseSearchParams, searchBusinesses, PAGE_SIZE } from "@/lib/repo/search";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { FilterBar } from "@/components/search/FilterBar";
import { FilterRail } from "@/components/search/FilterRail";
import { CompanyListCard } from "@/components/company/CompanyListCard";
import { ButtonLink } from "@/components/ui/Button";
import { getAreas, getFlatCategories, getCities } from "@/lib/repo/taxonomy";
import { formatNumber } from "@/lib/utils";
import { Pagination, pageHref } from "@/components/search/Pagination";
import { ScrollMemory } from "@/components/search/ScrollMemory";
import { TrackEvent } from "@/components/analytics/TrackEvent";
import { MapPinned, RotateCcw } from "lucide-react";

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
    description: "חיפוש מתקדם בין חברות השכרה — לפי קטגוריה, עיר, דירוג ומאפיינים.",
    robots: { index: !hasFilters && !f.q, follow: true },
    alternates: { canonical: "/search" },
  };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const filters = parseSearchParams(raw);
  const [result, categories, cities, areas] = await Promise.all([
    searchBusinesses(filters),
    getFlatCategories(),
    getCities(),
    getAreas(),
  ]);

  const totalPages = Math.ceil(result.total / PAGE_SIZE);

  // עמוד שכבר לא קיים (מחיקה, שינוי סינון, קישור ישן) — מעבירים לעמוד
  // האחרון שיש בו תוצאות, במקום להציג "אין תוצאות" כשיש 22 חברות.
  if (result.total > 0 && result.page > totalPages) {
    redirect(pageHref("/search", raw, totalPages));
  }

  const current = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) if (v != null) current.set(k, Array.isArray(v) ? v.join(",") : v);
  const place = areas.find((a) => a.slug === filters.area)?.name ?? cities.find((c) => c.slug === filters.city)?.name;
  const heading = filters.q ? `תוצאות עבור «${filters.q}»`
    : [categories.find((c) => c.slug === filters.category)?.name ?? "חברות להשכרה", place].filter(Boolean).join(" · ");
  const hasFilters = Boolean(filters.category || filters.area || filters.city || filters.tags?.length || filters.minRating || filters.verifiedOnly || filters.priceRange?.length);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-4 pt-1.5 sm:px-6 lg:px-8 lg:pt-6">
      <ScrollMemory />
      {/* מדידה: חיפוש נספר פעם בסשן לכל צירוף; חיפוש ללא תוצאות נספר
          בנפרד — זו רשימת המשימות של צוות התוכן. */}
      {(filters.q || filters.category || filters.city) && (
        <TrackEvent
          event={result.total === 0 ? "search_no_results" : "search"}
          data={{ query: filters.q, category: filters.category, city: filters.city, resultCount: result.total }}
          scope={`${filters.q ?? ""}|${filters.category ?? ""}|${filters.city ?? ""}`}
        />
      )}
      <GlobalSearch
        key={filters.q ?? ""} defaultQuery={filters.q ?? ""} params={current.toString()} filterButton={false}
        categories={categories} cities={cities} areas={areas} className="lg:mx-auto lg:max-w-3xl"
      />

      <div className="mt-4 flex items-baseline justify-between gap-3 lg:mt-7">
        <h1 className="min-w-0 truncate text-[1.375rem] leading-tight text-ink-900 lg:text-3xl">{heading}</h1>
        <p className="shrink-0 text-sm text-ink-600" aria-live="polite">
          {result.total === 1 ? "חברה אחת" : `${formatNumber(result.total)} חברות`}
        </p>
      </div>

      <div className="mt-2.5 lg:mt-4">
        <div className="flex gap-7">
          <FilterRail facets={result.facets} categories={categories} cities={cities} areas={areas} />

          <div className="min-w-0 flex-1">
            <FilterBar className="mb-3" withRail categories={categories} cities={cities} areas={areas} />

            {result.items.length === 0 ? (
              <EmptyState query={filters.q} categories={categories} raw={raw} hasCity={Boolean(filters.city || filters.area)} hasFilters={hasFilters} />
            ) : (
              <>
                <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 lg:gap-4">
                  {result.items.map((b) => <li key={b.id}><CompanyListCard business={b} /></li>)}
                </ul>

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
function EmptyState({
  query, categories, raw, hasCity, hasFilters,
}: {
  query?: string;
  categories: { slug: string; name: string; parentId: string | null }[];
  raw: Record<string, string | string[] | undefined>;
  hasCity: boolean;
  hasFilters: boolean;
}) {
  const topLevel = categories.filter((c) => !c.parentId);
  /* "הרחבת החיפוש": אותו חיפוש בלי העיר — ההצעה שהכי סביר שתחזיר
     תוצאות, כי רוב הספקים נותנים שירות מחוץ לעיר המושב שלהם. */
  const widen = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    if (k === "city" || k === "area" || k === "page" || v == null) continue;
    widen.set(k, Array.isArray(v) ? v.join(",") : v);
  }
  const widenHref = `/search${widen.toString() ? `?${widen.toString()}` : ""}`;
  const keepQuery = query ? `/search?q=${encodeURIComponent(query)}` : "/search";

  return (
    <div className="surface-card p-7 text-center sm:p-14">
      {/* כמו בהדמיה: זכוכית מגדלת נייבי גדולה עם איקס כתום */}
      <span className="relative mx-auto mb-5 grid h-24 w-24 place-items-center rounded-full bg-ink-100/70 text-navy">
        <Search className="h-16 w-16" strokeWidth={2.4} aria-hidden="true" />
        <X className="absolute h-6 w-6 text-accent-500" style={{ top: 33, left: 33 }} strokeWidth={3} aria-hidden="true" />
      </span>

      <h2 className="mb-2 text-xl text-ink-900 sm:text-2xl">
        {query ? <>לא מצאנו ספקים עבור &laquo;{query}&raquo;</> : hasCity ? "לא נמצא ספק באזור הזה" : "אין תוצאות עם המסננים האלה"}
      </h2>
      <p className="mx-auto mb-6 max-w-md text-base leading-relaxed text-ink-600">
        {hasCity
          ? "הרבה ספקים מגיעים גם לאזורים סמוכים. נסו להרחיב את החיפוש לכל הארץ, או לבחור קטגוריה אחרת."
          : "אפשר לנסות מונח כללי יותר, להסיר חלק מהמסננים, או להתחיל מאחת הקטגוריות המבוקשות."}
      </p>

      <div className="mx-auto mb-7 flex max-w-sm flex-col gap-2.5 sm:max-w-none sm:flex-row sm:justify-center">
        {hasCity && (
          <ButtonLink href={widenHref} variant="accent" size="lg" icon={<MapPinned className="h-5 w-5" aria-hidden="true" />}>
            הרחבת החיפוש לכל הארץ
          </ButtonLink>
        )}
        {hasFilters && (
          <ButtonLink href={keepQuery} variant={hasCity ? "secondary" : "accent"} size="lg" icon={<RotateCcw className="h-4.5 w-4.5" aria-hidden="true" />}>
            ניקוי הסינון
          </ButtonLink>
        )}
        {(query || !hasFilters) && (
          <ButtonLink href="/search" variant="secondary" size="lg">
            ניקוי החיפוש
          </ButtonLink>
        )}
      </div>

      <p className="mb-3 text-xs font-bold text-ink-500">או התחילו מקטגוריה</p>
      <div className="flex flex-wrap justify-center gap-2">
        {topLevel.slice(0, 6).map((c) => (
          <Link
            key={c.slug}
            href={`/category/${c.slug}`}
            className="glass-tint inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-brand-800 transition-colors hover:text-brand-600"
          >
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
