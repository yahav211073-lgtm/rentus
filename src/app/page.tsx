import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Hero } from "@/components/home/Hero";
import { CategoryRail } from "@/components/home/CategoryRail";
import { BenefitsStrip } from "@/components/home/BenefitsStrip";
import { BusinessCarousel } from "@/components/business/BusinessCarousel";
import { StatsBand } from "@/components/home/StatsBand";
import { env } from "@/lib/env";
import { countProfiles, earliestBusinessYear, getHomeBusinessSlices } from "@/lib/repo/businesses";
import { getBrandSettings } from "@/lib/repo/branding";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { getCities } from "@/lib/repo/taxonomy";
import { getActiveAds } from "@/lib/repo/ads";
import { searchBusinesses } from "@/lib/repo/search";
import { GuidesSidebar } from "@/components/home/GuidesSidebar";
import { GuidesStrip } from "@/components/home/GuidesStrip";
import { AdSlot } from "@/components/home/AdSlot";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { seedBusinesses } from "@/data/seed";
import { jsonLd } from "@/lib/utils";

/**
 * עמוד הבית.
 *
 * סדר הסקציות בנוי סביב שאלה אחת: מה הגולש צריך כדי להתקדם.
 *   חיפוש → קטגוריות → עסקים מומלצים → למה לסמוך עלינו →
 *   פופולריים → מדריכים → ביקורות על האתר.
 *
 * סקציה שאין לה תוכן אמיתי לא מרונדרת בכלל (מומלצים, ממומנים,
 * מדריכים, ביקורות). כותרת סקציה מעל אזור ריק גרועה מהיעדר הסקציה.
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
  const [{ topRated, featured }, brand, categories, cities, ads, all, userCount, foundedYear] = await Promise.all([
    getHomeBusinessSlices(),
    getBrandSettings(),
    getCategoriesWithCounts(),
    getCities(),
    getActiveAds(),
    /* "כל החברות" בעמוד הבית היא תצוגה מקדימה, לא תחליף ל-/search:
       שמונה כרטיסים ואז קישור. רשימה מלאה עם עימוד בעמוד הבית
       מכפילה את עמוד החיפוש ומעמיסה את ה-LCP בלי להוסיף כלום. */
    searchBusinesses({ page: 1, sort: "rating" }),
    countProfiles(),
    earliestBusinessYear(),
  ]);

  /* "מומלצות" = מקודמות ידנית, ואחריהן המדורגות גבוה. הסינון מוודא
     שעסק שנמצא בשתי הרשימות לא ייספר פעמיים. ההדמיה מציגה ארבע. */
  /* לא חותכים ל-4 כאן. BusinessCarousel מציג רשת סטטית עד ארבעה
     ועובר לקרוסלה מעליהם — כלומר הוספת עסק מומלץ חמישי בניהול
     משנה את ההתנהגות בלי שינוי קוד. */
  const liveRecommended = [...featured, ...topRated]
    .filter((b, i, all) => all.findIndex((c) => c.id === b.id) === i)
    .slice(0, 12);

  /* סביבת הפיתוח מחוברת כרגע למסד שאין בו עדיין עסקים. במצב כזה
     אסור שכל החלק שמתחת לקטגוריות ייעלם: מציגים את תוכן ההדגמה
     שכבר קיים בפרויקט, עד שהעסק הראשון מתפרסם במסד. ברגע שיש
     אפילו עסק חי אחד, נתוני המסד הם מקור האמת היחיד. */
  const fallbackRecommended = seedBusinesses
    .filter((business) => business.isFeatured)
    .sort((a, b) => b.ratingAvg - a.ratingAvg);
  const hasLiveBusinesses = all.total > 0;
  const recommended = hasLiveBusinesses
    ? (liveRecommended.length > 0 ? liveRecommended : all.items).slice(0, 12)
    : fallbackRecommended.slice(0, 12);

  const yearsActive = foundedYear ? Math.max(1, new Date().getFullYear() - foundedYear) : 0;

  const adStart = ads.banners.find((b) => b.placementKey === "side_start" && b.isActive);
  const adEnd = ads.banners.find((b) => b.placementKey === "side_end" && b.isActive);
  const adSidebar = ads.banners.find((b) => b.placementKey === "home_sidebar" && b.isActive);
  const adCta = ads.banners.find((b) => b.placementKey === "home_cta" && b.isActive);

  /* "כל החברות" היא חלון הראווה המלא של תוצאות עמוד הבית, כולל
     החברות המומלצות. כך החצים עוברים ברצף על כל התוצאות שנשלפו,
     והכותרת לא מבטיחה "הכול" בזמן שחלק מהעסקים הוסרו ממנה. */
  const businessTotal = hasLiveBusinesses ? all.total : seedBusinesses.length;
  const allBusinesses = (hasLiveBusinesses ? all.items : seedBusinesses).slice(0, 12);

  return (
    <>
      <JsonLd brandName={brand.name} />

      <Hero
        categories={categories}
        cities={cities}
        imageUrl={brand.heroImageUrl}
        adStart={adStart}
        adEnd={adEnd}
      />
      <CategoryRail />

      {/* ---- חברות מומלצות + סיידבר מדריכים ----
          שורה אחת בהדמיה, ולכן רשת אחת ולא שתי סקציות: הסיידבר
          צריך להיות באותו גובה כמו העמודה שלצידו, וזה מה שרשת
          אחת נותנת בחינם. */}
      {recommended.length > 0 && (
        <section className="pt-5">
          <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
              {/* עמודת הצד: מדריכים ומתחתיהם משבצת פרסום מרובעת.
                  קיצור המדריכים הוא מה שפינה את המקום לזה — קודם
                  הפאנל לבדו היה גבוה מהרשת שלצידו. */}
              {/* בטלפון העמודה הזו יורדת אחרי החברות (order-last), המדריכים
                  עוברים לפס בסוף העמוד, והמודעה מוצגת כמלבן נמוך שנפתח
                  לחלון — כך החברות המומלצות מופיעות כבר בגלילה הראשונה. */}
              <div className="order-last flex min-w-0 flex-col gap-4 lg:order-none">
                <GuidesSidebar className="hidden lg:block" />
                <AdSlot banner={adSidebar} mobileCompact />
              </div>

              <div className="flex min-w-0 flex-col gap-4">
                <div className="surface-card p-4 sm:p-5">
                  {/* wrap ולא nowrap: "חברות מומלצות" ו"צפו בכל החברות"
                      לא נכנסים יחד ב-375px, ובלי זה הכותרת נשברת לשתי
                      שורות בזמן שהקישור נשאר תלוי לצידה. */}
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
                    <h2 className="font-display text-2xl text-ink-900 sm:text-3xl">
                      חברות מומלצות
                    </h2>
                    <Link
                      href="/search"
                      className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-700 transition-colors hover:text-brand-800"
                    >
                      צפו בכל החברות
                      <ArrowLeft
                        className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>

                  {/* מספר העמודות נגזר ממספר הכרטיסים בפועל. רשת של
                      ארבע עם שני כרטיסים משאירה שני חורים לבנים, וזה
                      נקרא כתקלה ולא כאתר עם מעט תוכן. */}
                  <BusinessCarousel businesses={recommended} ariaLabel="חברות מומלצות" />
                </div>

                {/* רצועת המספרים יושבת בתוך העמודה הראשית ומיושרת עם
                    רשת הכרטיסים שמעליה — כמו בהדמיה, ולא כפס שנוגע
                    בקצות המסך. */}
                {/* בטלפון מוסתר: המספרים חוזרים בסקשן הביקורות, וכאן הם רק
                    מרחיקים את "כל החברות". */}
                <div className="hidden lg:block">
                  <StatsBand />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {allBusinesses.length > 0 && (
        <section className="pt-4">
          <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
            <div className="surface-card p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
                <h2 className="font-display text-2xl text-ink-900 sm:text-3xl">כל החברות</h2>
                <Link
                  href="/search"
                  className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-700 transition-colors hover:text-brand-800"
                >
                  {`לכל ${businessTotal} החברות`}
                  <ArrowLeft
                    className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <BusinessCarousel businesses={allBusinesses} ariaLabel="כל החברות" />
            </div>
          </div>
        </section>
      )}

      {/* תועלות + משבצת הפרסום הרחבה, ובטלפון גם המדריכים — אחרי
          החברות ולא לפניהן. */}
      <BenefitsStrip banner={adCta} />
      <GuidesStrip className="lg:hidden" />

      {/* המספרים ברצועה התחתונה של סקשן הביקורות נספרים מהמסד ולא
          נכתבים בקוד. שנות הפעילות נגזרות מהעסק הוותיק ביותר —
          זו העובדה היחידה שיש למערכת על "מאז מתי". */}
      <ReviewsSection
        businessCount={businessTotal}
        userCount={userCount}
        yearsActive={yearsActive}
      />

      {/* ריווח תחתון לפני הפוטר. יושב כאן ולא כ-padding על כל סקציה,
          כדי שהמרווח בין הרצועות יישאר אחיד לאורך כל העמוד. */}
      <div className="h-10 sm:h-12" />
    </>
  );
}

/* הכרטיס אופקי ורחב, ולכן שתי עמודות הן המקסימום — ארבע עמודות של
   כרטיס אופקי מכווצות את שם העסק לשורה וחצי ואת התיאור לאפס.

   מחלקות מלאות ולא מחרוזת מורכבת: Tailwind סורק את הקוד כטקסט,
   ו-`lg:grid-cols-${n}` פשוט לא ייוצר. */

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
