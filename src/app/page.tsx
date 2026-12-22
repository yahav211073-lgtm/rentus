import { Fragment } from "react";
import type { Metadata } from "next";
import { CategoryCompanySection } from "@/components/home/CategoryCompanySection";
import { CategoryRail } from "@/components/home/CategoryRail";
import { GuidesStrip } from "@/components/home/GuidesStrip";
import { OwnerCta } from "@/components/home/OwnerCta";
import { PromotionalBanner } from "@/components/home/PromotionalBanner";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { SectionHeader } from "@/components/home/SectionHeader";
import { AdSlot } from "@/components/home/AdSlot";
import { CompactAdStrip } from "@/components/ads/CompactAdStrip";
import { CompanyCarousel } from "@/components/company/CompanyCarousel";
import { CompanyListCard } from "@/components/company/CompanyListCard";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { ScrollMemory } from "@/components/search/ScrollMemory";
import { ButtonLink } from "@/components/ui/Button";
import { env } from "@/lib/env";
import { getCategorySections, getHomeBusinessSlices } from "@/lib/repo/businesses";
import { getBrandSettings } from "@/lib/repo/branding";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { getAreas, getCities, getFlatCategories } from "@/lib/repo/taxonomy";
import { getActiveAds } from "@/lib/repo/ads";
import { searchBusinesses } from "@/lib/repo/search";
import { seedBusinesses } from "@/data/seed";
import { formatNumber, jsonLd } from "@/lib/utils";
import type { BusinessCard } from "@/types/domain";

/**
 * עמוד הבית — מסך של מרקטפלייס, לא דף שיווקי.
 *
 * חיפוש → קטגוריות → באנר ומודעה → חברות מומלצות → קטגוריות נבחרות
 * עם מודעות ביניהן → כל החברות → ביקורות ומדריכים → הצטרפות.
 *
 * סקשן בלי תוכן אמיתי לא מרונדר. משבצות הפרסום נשלטות מהניהול לפי
 * placementKey: home_sidebar מתחת לבאנר, home_cta ו-side_* בין הקטגוריות.
 */
export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandSettings();
  return {
    title: { absolute: `${brand.name} — ${brand.tagline}` },
    description: `${brand.name} הוא מדריך ישראלי לחברות להשכרה. מצאו ציוד, רכב, חללים, כלים וטכנולוגיה להשכרה בכל הארץ.`,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [{ topRated, featured }, brand, categories, flat, cities, areas, ads, all] = await Promise.all([
    getHomeBusinessSlices(),
    getBrandSettings(),
    getCategoriesWithCounts(),
    getFlatCategories(),
    getCities(),
    getAreas(),
    getActiveAds(),
    searchBusinesses({ page: 1, sort: "rating" }),
  ]);
  const sections = await getCategorySections(categories);

  /* "מומלצות" = מקודמות ידנית, ואחריהן המדורגות גבוה, בלי כפילויות. */
  const liveRecommended = [...featured, ...topRated]
    .filter((b, i, list) => list.findIndex((c) => c.id === b.id) === i)
    .slice(0, 12);

  /* מסד בלי אף עסק מפורסם (סביבת פיתוח): מציגים את תוכן ההדגמה. ברגע
     שיש עסק חי אחד, המסד הוא מקור האמת היחיד. */
  const hasLive = all.total > 0;
  const recommended = hasLive
    ? fillUp(liveRecommended, all.items)
    : seedBusinesses.filter((b) => b.isFeatured).slice(0, 12);
  const total = hasLive ? all.total : seedBusinesses.length;
  const allBusinesses = (hasLive ? all.items : seedBusinesses).slice(0, 12);

  const ad = (key: string) => ads.banners.find((b) => b.placementKey === key && b.isActive && b.assetUrl);
  const adSidebar = ad("home_sidebar");
  const adCta = ad("home_cta");
  const sideAds = [ad("side_start"), ad("side_end")].filter((b) => b != null);

  /* באנר תמונה לקטגוריה שאין לה קרוסלה משלה, אחרי הסקשן השני. */
  const promo = categories.find((c) =>
    c.imageUrl && (c.businessCount ?? 0) > 0 && !sections.some((s) => s.category.id === c.id));

  /* מה מוצג אחרי כל סקשן. מה שלא קיבל מקום (מעט קטגוריות פעילות)
     נדחק לסוף — מודעה פעילה לעולם לא נעלמת. */
  const between = [
    adCta && <CompactAdStrip key="cta" banner={adCta} />,
    promo?.imageUrl && (
      <PromotionalBanner key="promo" title={promo.name} imageUrl={promo.imageUrl} href={`/category/${promo.slug}`} actionLabel={`לחברות בתחום ${promo.name}`} />
    ),
    sideAds.length > 0 && (
      /* מ-1840px אותן מודעות מוצגות בשולי המסך (SideBanner). */
      <div key="side" className="grid gap-3 sm:grid-cols-2 [@media(min-width:1840px)]:hidden">
        {sideAds.map((b) => <CompactAdStrip key={b.id} banner={b} />)}
      </div>
    ),
  ].filter(Boolean);

  return (
    <>
      <JsonLd brandName={brand.name} />
      <ScrollMemory />

      <div className="mx-auto max-w-[1440px] px-4 pt-1.5 sm:px-6 lg:px-8 lg:pt-6">
        <GlobalSearch categories={flat} cities={cities} areas={areas} className="lg:mx-auto lg:max-w-3xl" />

        <div className="mt-3 lg:mt-5"><CategoryRail categories={categories} /></div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-4">
          <PromotionalBanner
            heading
            title={<>מוצאים את<br />מי שמשכיר</>}
            imageUrl={brand.heroImageUrl}
            href="/categories"
            actionLabel="מוצאים את מי שמשכיר — לכל הקטגוריות"
          />
          <AdSlot banner={adSidebar} mobileCompact />
        </div>

        <div className="mt-7 space-y-3 lg:mt-10 lg:space-y-7">
          {recommended.length > 0 && (
            <section aria-labelledby="recommended">
              <SectionHeader id="recommended" title="חברות מומלצות" href="/search" linkLabel="לכל החברות" />
              <CompanyCarousel id="recommended" businesses={recommended} ariaLabel="חברות מומלצות" />
            </section>
          )}

          {/* בדסקטופ קטגוריה עם שתי חברות תופסת חצי שורה, כדי שלא יישאר
              חצי מסך ריק לצידה. */}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-y-3 lg:grid-flow-row-dense lg:grid-cols-2 lg:gap-x-4 lg:gap-y-7">
            {sections.map((section, i) => {
              const half = section.businesses.length <= 2;
              return (
                <Fragment key={section.category.id}>
                  <div className={half ? "min-w-0" : "min-w-0 lg:col-span-2"}>
                    <CategoryCompanySection section={section} half={half} />
                  </div>
                  {between[i] && <div className="mb-4 lg:col-span-2">{between[i]}</div>}
                </Fragment>
              );
            })}
            {between.slice(sections.length).map((node, i) => <div key={i} className="mb-4 lg:col-span-2">{node}</div>)}
          </div>
        </div>

        <div className="mt-3 space-y-9 lg:mt-8 lg:space-y-14">
          {allBusinesses.length > 0 && (
            <section aria-labelledby="all-companies">
              <SectionHeader id="all-companies" title="כל החברות" href="/search?sort=rating" linkLabel={`${formatNumber(total)} חברות`} />
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
                {allBusinesses.map((b) => <li key={b.id}><CompanyListCard business={b} /></li>)}
              </ul>
              {total > allBusinesses.length && (
                <div className="mt-4 text-center">
                  <ButtonLink href="/search?sort=rating&page=2" variant="primary" size="md">לעוד חברות</ButtonLink>
                </div>
              )}
            </section>
          )}
          <ReviewsSection />
          <GuidesStrip />
          <OwnerCta />
        </div>
      </div>
    </>
  );
}

/**
 * כשיש מעט חברות מקודמות או מדורגות, הקרוסלה מושלמת בחברות פעילות
 * נוספות — קודם אלה עם תמונה. התג "מומלץ" נשאר רק למה שסומן בניהול.
 */
function fillUp(list: BusinessCard[], pool: BusinessCard[], min = 8): BusinessCard[] {
  if (list.length >= min) return list;
  const rest = pool.filter((b) => !list.some((x) => x.id === b.id));
  return [...list, ...rest.filter((b) => b.coverUrl), ...rest.filter((b) => !b.coverUrl)].slice(0, min);
}

/**
 * נתונים מובנים לעמוד הבית: Organization ו-WebSite עם SearchAction
 * (מה שנותן לגוגל את תיבת החיפוש בתוך תוצאת החיפוש).
 */
function JsonLd({ brandName }: { brandName: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${env.siteUrl}/#organization`,
        name: brandName,
        url: env.siteUrl,
        description: `${brandName} — מדריך ההשכרות המוביל בישראל`,
        areaServed: { "@type": "Country", name: "ישראל" },
      },
      {
        "@type": "WebSite",
        "@id": `${env.siteUrl}/#website`,
        url: env.siteUrl,
        name: brandName,
        inLanguage: "he-IL",
        publisher: { "@id": `${env.siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${env.siteUrl}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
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
