import type { Metadata } from "next";
import { BrowseByCategory } from "@/components/home/BrowseByCategory";
import { CategoryRail } from "@/components/home/CategoryRail";
import { GuidesStrip } from "@/components/home/GuidesStrip";
import { OwnerCta } from "@/components/home/OwnerCta";
import { PromotionalBanner } from "@/components/home/PromotionalBanner";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { SectionHeader } from "@/components/home/SectionHeader";
import { AdSlot } from "@/components/home/AdSlot";
import { CompactAdStrip } from "@/components/ads/CompactAdStrip";
import { CompanyCarousel } from "@/components/company/CompanyCarousel";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { ScrollMemory } from "@/components/search/ScrollMemory";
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
import { OPERATOR } from "@/lib/legal";

/**
 * עמוד הבית — מסך של מרקטפלייס, לא דף שיווקי.
 *
 * חיפוש → פס קטגוריות → באנר → חברות מומלצות → כל החברות → מאמרים →
 * מודעה → חיפוש לפי קטגוריה → ביקורות → הצטרפות.
 *
 * סקשן בלי תוכן אמיתי לא מרונדר. משבצות הפרסום נשלטות מהניהול לפי
 * placementKey: home_sidebar אחרי שתי שורות החברות, home_cta ו-side_* אחרי הקטגוריות.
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
  const [{ topRated, featured }, brand, categories, flat, cities, areas, ads, all, more] = await Promise.all([
    getHomeBusinessSlices(),
    getBrandSettings(),
    getCategoriesWithCounts(),
    getFlatCategories(),
    getCities(),
    getAreas(),
    getActiveAds(),
    searchBusinesses({ page: 1, sort: "rating" }),
    searchBusinesses({ page: 2, sort: "rating" }),
  ]);
  const sections = await getCategorySections(categories, 10, 8);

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
  /* שתי השורות לא חוזרות על עצמן: "כל החברות" פותחת במי שלא הופיע
     בשורת המומלצות. */
  const pool = hasLive ? [...all.items, ...more.items] : seedBusinesses;
  const isRecommended = (b: BusinessCard) => recommended.some((r) => r.id === b.id);
  const allBusinesses = [...pool.filter((b) => !isRecommended(b)), ...pool.filter(isRecommended)].slice(0, 16);

  const ad = (key: string) => ads.banners.find((b) => b.placementKey === key && b.isActive && b.assetUrl);
  const adSidebar = ad("home_sidebar");
  const adCta = ad("home_cta");
  const sideAds = [ad("side_start"), ad("side_end")].filter((b) => b != null);

  return (
    <>
      <JsonLd brandName={brand.name} />
      <ScrollMemory />

      <div className="mx-auto max-w-[1200px] px-4 pt-1.5 sm:px-6 lg:px-8 lg:pt-6">
        <GlobalSearch categories={flat} cities={cities} areas={areas} className="lg:mx-auto lg:max-w-3xl" />

        <div className="mt-3 lg:mt-5"><CategoryRail categories={categories} /></div>

        <div className="mt-4 lg:mt-6">
          <PromotionalBanner
            heading
            title={<>מוצאים את<br />מי שמשכיר</>}
            imageUrl={brand.heroImageUrl}
            href="/categories"
            actionLabel="מוצאים את מי שמשכיר — לכל הקטגוריות"
          />
        </div>

        <div className="mt-7 space-y-3 lg:mt-12 lg:space-y-8">
          {recommended.length > 0 && (
            <section aria-labelledby="recommended">
              <SectionHeader id="recommended" title="חברות להכיר" href="/search" linkLabel="לכל החברות" />
              <CompanyCarousel id="recommended" businesses={recommended} ariaLabel="חברות להכיר" />
            </section>
          )}
          {allBusinesses.length > 0 && (
            <section aria-labelledby="all-companies">
              <SectionHeader id="all-companies" title="כל החברות" href="/search?sort=rating" linkLabel={`לכל ${formatNumber(total)} החברות`} />
              <CompanyCarousel id="all" businesses={allBusinesses} ariaLabel="כל החברות" />
            </section>
          )}
          {/* אחרי שתי השורות ולא ביניהן: מאמר באמצע קוטע את הבחירה בחברה. */}
          <GuidesStrip />
        </div>

        {/* המודעה מתחת לשורות: רצועה במובייל, ובדסקטופ הקריאייטיב
            המלא לצד החיפוש לפי קטגוריה. */}
        <div className="mt-2 grid gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="lg:order-2"><AdSlot banner={adSidebar} mobileCompact /></div>
          <div className="min-w-0 lg:order-1"><BrowseByCategory sections={sections} /></div>
        </div>

        {(adCta || sideAds.length > 0) && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {adCta && <CompactAdStrip banner={adCta} />}
            {/* מ-1840px אותן מודעות מוצגות בשולי המסך (SideBanner). */}
            {sideAds.map((b) => <CompactAdStrip key={b.id} banner={b} className="[@media(min-width:1840px)]:hidden" />)}
          </div>
        )}

        <div className="mt-6 space-y-9 lg:mt-12 lg:space-y-14">
          <ReviewsSection />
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
        legalName: OPERATOR.name,
        description: `${brandName} — מדריך חברות להשכרה בישראל`,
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
