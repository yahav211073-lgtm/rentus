import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Store } from "lucide-react";
import { parseSearchParams, searchBusinesses, PAGE_SIZE } from "@/lib/repo/search";
import { Pagination, pageHref } from "@/components/search/Pagination";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { getAreas, getCities, getFlatCategories } from "@/lib/repo/taxonomy";
import { CategoryRail } from "@/components/home/CategoryRail";
import { CompanyListCard } from "@/components/company/CompanyListCard";
import { FilterBar } from "@/components/search/FilterBar";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { ScrollMemory } from "@/components/search/ScrollMemory";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { GuidesSidebar } from "@/components/home/GuidesSidebar";
import { env } from "@/lib/env";
import { decodeParam, formatNumber, jsonLd } from "@/lib/utils";

/**
 * עמוד קטגוריה — חיפוש, סרגל קטגוריות, סינון ומיון, ורשימת החברות.
 *
 * אין הירו: הגולש בחר תחום ורוצה לראות חברות. הסרגל זהה לזה של עמוד
 * הבית, כך שמעבר בין קטגוריות מרגיש כמו החלפת לשונית.
 *
 * המיון קורה כאן; כל מסנן אחר ממשיך ל-/search עם הקטגוריה מסומנת, כדי
 * שהכתובת הזו תישאר עמוד אחד נקי לאינדוקס ומערכת הסינון תישאר אחת.
 */

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function findCategory(slug: string) {
  const categories = await getCategoriesWithCounts();
  const flat = categories.flatMap((c) => [c, ...(c.children ?? [])]);
  return flat.find((c) => c.slug === slug) ?? null;
}

/** קטגוריית האב, אם זו תת-קטגוריה — לפירורי הלחם ולקישור חזרה. */
async function findParent(parentId: string | null | undefined) {
  if (!parentId) return null;
  const categories = await getCategoriesWithCounts();
  return categories.find((c) => c.id === parentId) ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = decodeParam(rawSlug);
  const category = await findCategory(slug);
  if (!category) return { title: "הקטגוריה לא נמצאה" };

  return {
    title: category.name,
    description:
      category.description ??
      `כל החברות בתחום ${category.name} — פרטי קשר, דירוגים וביקורות אמיתיות, במקום אחד.`,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { images: category.imageUrl ? [category.imageUrl] : undefined },
  };
}

export default async function CategoryPage({
  params, searchParams,
}: { params: Params; searchParams: SearchParams }) {
  const { slug: rawSlug } = await params;
  const sp = await searchParams;
  const slug = decodeParam(rawSlug);
  const category = await findCategory(slug);
  if (!category) notFound();

  const rawPage = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.floor(Number(rawPage) || 1));

  // קטגוריית אב מציגה גם את חברות תתי-הקטגוריות שלה (החיפוש במסד
  // מרחיב לצאצאים ומונע כפילות). עמוד ילד מציג רק את החברות שלו.
  const sort = parseSearchParams(sp).sort;
  const [result, allCategories, areas, parent, cities, flat] = await Promise.all([
    searchBusinesses({ category: slug, sort: sort && sort !== "relevance" ? sort : "rating", page }),
    getCategoriesWithCounts(),
    getAreas(),
    findParent(category.parentId),
    getCities(),
    getFlatCategories(),
  ]);

  const basePath = `/category/${category.slug}`;
  const totalPages = Math.ceil(result.total / PAGE_SIZE);
  if (result.total > 0 && page > totalPages) {
    redirect(pageHref(basePath, sp, totalPages));
  }

  const siblings = allCategories
    .flatMap((c) => [c, ...(c.children ?? [])])
    .filter((c) => c.slug !== category.slug)
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-4 pt-1.5 sm:px-6 lg:px-8 lg:pt-6">
      <JsonLd category={category.name} slug={category.slug} count={result.total} />
      <ScrollMemory />

      <GlobalSearch
        categories={flat} cities={cities} areas={areas} filterButton={false}
        className="lg:mx-auto lg:max-w-3xl"
      />
      <div className="mt-3 lg:mt-5">
        <CategoryRail categories={allCategories} activeSlug={parent?.slug ?? category.slug} />
      </div>

      <nav aria-label="פירורי לחם" className="mt-4 text-xs text-ink-600">
        <Link href="/" className="hover:text-accent-600">דף הבית</Link>
        <span aria-hidden="true"> › </span>
        <Link href="/categories" className="hover:text-accent-600">קטגוריות</Link>
        {parent && (
          <>
            <span aria-hidden="true"> › </span>
            <Link href={`/category/${parent.slug}`} className="hover:text-accent-600">{parent.name}</Link>
          </>
        )}
      </nav>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <h1 className="min-w-0 text-[1.375rem] leading-tight text-ink-900 lg:text-3xl">השכרת {category.name}</h1>
        <p className="shrink-0 text-sm text-ink-600">
          {result.total === 1 ? "חברה אחת" : `${formatNumber(result.total)} חברות`}
        </p>
      </div>
      {category.description && (
        <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-relaxed text-ink-600">{category.description}</p>
      )}

      {category.children && category.children.length > 0 && (
        <nav aria-label="תת-קטגוריות" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
          {category.children.map((sub) => (
            <Link
              key={sub.id} href={`/category/${sub.slug}`}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-field px-4 text-[0.8125rem] font-semibold text-ink-800 transition-colors hover:bg-ink-200"
            >
              {sub.name}
              {(sub.businessCount ?? 0) > 0 && <span className="text-xs text-ink-600 tabular-nums">{sub.businessCount}</span>}
            </Link>
          ))}
        </nav>
      )}

      {result.total > 0 && (
        <FilterBar className="mt-2.5" category={category.slug} categories={flat} cities={cities} areas={areas} />
      )}

      <div className="mt-3">
        <div className="flex gap-7">
          <div className="min-w-0 flex-1">
            {result.items.length === 0 ? (
              <EmptyState
                className="bg-white"
                icon={<Store className="h-6 w-6" />}
                title={`עדיין אין חברות בתחום ${category.name}`}
                description="הקטגוריה פתוחה לרישום. חברה שנרשמת עכשיו תהיה הראשונה שמופיעה כאן."
                action={
                  <ButtonLink href="/business/register" variant="accent" size="md">
                    רישום החברה שלי
                  </ButtonLink>
                }
              />
            ) : (
              <>
                <ul className="grid gap-3 md:grid-cols-2 lg:gap-4">
                  {result.items.map((b) => <li key={b.id}><CompanyListCard business={b} /></li>)}
                </ul>
                <Pagination current={page} total={totalPages} params={sp} basePath={basePath} />
              </>
            )}

            {/* --- קטגוריות קשורות --- */}
            {siblings.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-4 text-[1.375rem] text-ink-900">
                  תחומים נוספים
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {siblings.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/category/${c.slug}`}
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-field px-4 text-sm font-semibold text-ink-800 transition-colors hover:bg-ink-200"
                      >
                        <CategoryIcon name={c.icon} className="h-4 w-4 text-brand-600" />
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="hidden lg:block lg:w-[320px] lg:shrink-0">
            <div className="sticky top-[calc(var(--spacing-header)+16px)]">
              <GuidesSidebar />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/**
 * CollectionPage + BreadcrumbList.
 *
 * אין כאן ItemList עם דירוגים: סימון aggregateRating ברמת הרשימה
 * הוא בדיוק סוג הסימון שגוגל מתייחס אליו כספאם כשהוא לא מלווה
 * בעמוד ייעודי לכל פריט. הדירוגים מסומנים בעמוד העסק עצמו.
 */
function JsonLd({ category, slug, count }: { category: string; slug: string; count: number }) {
  const url = `${env.siteUrl}/category/${slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: `השכרת ${category}`,
        inLanguage: "he-IL",
        ...(count > 0
          ? { mainEntity: { "@type": "ItemList", numberOfItems: count } }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: env.siteUrl },
          { "@type": "ListItem", position: 2, name: "קטגוריות", item: `${env.siteUrl}/categories` },
          { "@type": "ListItem", position: 3, name: category, item: url },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
    />
  );
}

export const dynamicParams = true;
