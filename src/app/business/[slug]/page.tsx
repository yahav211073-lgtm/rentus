import { ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BusinessLogo } from "@/components/business/BusinessLogo";
import { notFound } from "next/navigation";
import {
  BadgeCheck, CalendarCheck, Clock, Globe, Images, Mail, MapPin, MessageCircle,
  Navigation, Phone, Route, ShieldCheck, Sparkles, Tag as TagIcon, Wallet,
} from "lucide-react";

import { getApprovedReviews, getBusinessBySlug, getRelatedBusinesses } from "@/lib/repo/businesses";
import type { Business } from "@/types/domain";
import { CoverArt } from "@/components/ui/CoverArt";
import { Badge } from "@/components/ui/Badge";
import { Rating } from "@/components/ui/Rating";
import { ReviewList } from "@/components/business/ReviewList";
import { WriteReviewForm } from "@/components/business/WriteReviewForm";
import { OpeningHours } from "@/components/business/OpeningHours";
import { CompanyCarousel } from "@/components/company/CompanyCarousel";
import { CompanyGallery } from "@/components/company/CompanyGallery";
import { SaveButton } from "@/components/favorites/SaveButton";
import { SectionHeader } from "@/components/home/SectionHeader";
import { OwnerCta } from "@/components/home/OwnerCta";
import { WhatsAppIcon } from "@/components/ui/icons";
import { SocialLinks } from "@/components/business/SocialLinks";
import { ReadMore } from "@/components/business/ReadMore";
import { ShareButton } from "@/components/business/ShareButton";
import { getCurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { decodeParam, formatNumber, toWhatsAppNumber, wazeLink, jsonLd } from "@/lib/utils";
import { BusinessMap } from "@/components/business/BusinessMapLazy";
import { BottomInset } from "@/components/layout/BottomInset";
import { TrackEvent } from "@/components/analytics/TrackEvent";
import { VERIFIED_EXPLANATION, VERIFIED_LABEL } from "@/lib/legal";

/**
 * עמוד פרופיל עסק.
 *
 * זה העמוד שמייצר את רוב תנועת האורגני של אינדקס עסקים, ולכן הוא
 * מקבל את מלוא הטיפול: LocalBusiness ו-BreadcrumbList ב-JSON-LD,
 * מטא-דאטה דינמית עם דירוג, וקישור canonical.
 *
 * מבנה: גלריה → זהות ופעולות → נתונים → אודות, שירותים, קשר ואזור
 * שירות → שעות → ביקורות →
 * חברות דומות → CTA לבעלי עסקים. במובייל: סרגל פעולה דביק בתחתית.
 *
 * העיקרון שחוזר בכל הקובץ: פאנל בלי נתון אמיתי לא מרונדר. עמוד עסק
 * חדש שאין לו עדיין גלריה, ביקורות או שעות פעילות אמור להיראות
 * קצר ומכובד, לא כמו עמוד מלא בשלדים ריקים. לכן גם רצועת הנתונים
 * דורשת שלושה ערכים אמיתיים לפחות לפני שהיא בכלל מופיעה.
 */

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = decodeParam(rawSlug);
  const b = await getBusinessBySlug(slug);
  if (!b) return { title: "החברה לא נמצאה" };

  const location = b.city ? ` ב${b.city.name}` : "";
  const title = b.seoTitle ?? `${b.name}${location}`;
  const ratingPart =
    b.reviewCount > 0
      ? `דירוג ${b.ratingAvg.toFixed(1)} מתוך 5 על סמך ${b.reviewCount} ביקורות. `
      : "";
  const description =
    b.seoDescription ?? `${b.tagline ?? b.name}. ${ratingPart}פרטי קשר, שעות פעילות וגלריה.`;

  return {
    title,
    description,
    alternates: { canonical: `/business/${b.slug}` },
    robots: { index: !b.seoNoindex && b.status === "published", follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url: `${env.siteUrl}/business/${b.slug}`,
      images: b.coverUrl ? [{ url: b.coverUrl }] : undefined,
    },
  };
}

export default async function BusinessPage({ params }: { params: Params }) {
  const { slug: rawSlug } = await params;
  const slug = decodeParam(rawSlug);
  const b = await getBusinessBySlug(slug);
  if (!b) notFound();

  const [reviews, related, user] = await Promise.all([
    getApprovedReviews(b.id),
    getRelatedBusinesses(b, 8),
    getCurrentUser(),
  ]);

  // תמונת השער ראשונה; תמונה שמופיעה גם בגלריה לא מוצגת פעמיים
  const images = [
    ...(b.coverUrl ? [{ id: "cover", url: b.coverUrl, alt: `${b.name} — תמונת החברה`, caption: null }] : []),
    ...(b.gallery ?? []).filter((m) => m.url !== b.coverUrl),
  ];
  const services = b.services ?? [];
  const hours = b.hours ?? [];
  const stats = buildStats(b);
  const highlights = buildHighlights(b);
  const waze = wazeLink(b);
  const hasLocation = Boolean(
    b.address || b.city || b.area || b.isMobileService || b.serviceAreas?.length,
  );

  return (
    <div data-business-id={b.id} className="pb-4">
      <JsonLd business={b} />
      {/* צפייה בספק נספרת פעם ביום למבקר (בכפוף להסכמה). קליקים לטלפון
          ולוואטסאפ נאספים גלובלית ומשויכים דרך data-business-id. */}
      <TrackEvent event="business_view" data={{ businessId: b.id }} per="day" />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* --- פירורי לחם --- */}
        <nav aria-label="פירורי לחם" className="hidden py-4 lg:block">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
            <li><Link href="/" className="transition-colors hover:text-brand-600">דף הבית</Link></li>
            <li aria-hidden="true">›</li>
            {b.primaryCategory && (
              <>
                <li>
                  <Link
                    href={`/category/${b.primaryCategory.slug}`}
                    className="transition-colors hover:text-brand-600"
                  >
                    {b.primaryCategory.name}
                  </Link>
                </li>
                <li aria-hidden="true">›</li>
              </>
            )}
            <li className="font-semibold text-ink-600" aria-current="page">{b.name}</li>
          </ol>
        </nav>

        {/* ================= כרטיס הזהות ================= */}
        <section className="surface-card overflow-hidden max-lg:-mx-4 max-lg:rounded-t-none max-lg:sm:-mx-6">
          <div className="grid lg:grid-cols-[minmax(0,54%)_minmax(0,46%)]">
            <ViewTransition name={`company-${b.slug}`} share="company-morph" default="none">
            <div className="relative aspect-[4/3] max-h-[58vh] w-full bg-ink-100 sm:aspect-[2/1] lg:aspect-auto lg:h-full lg:max-h-none lg:min-h-[26rem]">
              {images.length > 0
                ? <CompanyGallery images={images} businessName={b.name} />
                : <CoverArt seed={b.slug} className="h-full w-full" />}
              <SaveButton businessId={b.id} name={b.name} overlay className="absolute end-2 top-2" />
              {b.isVerified && (
                <span className="pointer-events-none absolute start-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-brand-800">
                  <BadgeCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {VERIFIED_LABEL}
                </span>
              )}
            </div>
            </ViewTransition>

            <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-8">
              <div className="flex items-start gap-3.5">
                <BusinessLogo
                  src={b.logoUrl} name={b.name} imgClassName="p-1.5"
                  className="h-16 w-16 shrink-0 rounded-2xl ring-1 ring-ink-200 lg:h-20 lg:w-20"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl leading-tight text-ink-900 lg:text-3xl">{b.name}</h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    {b.reviewCount > 0
                      ? <Rating value={b.ratingAvg} count={b.reviewCount} size="md" variant="stars" />
                      : <span className="text-ink-600">אין עדיין ביקורות</span>}
                    {(b.city || b.area) && (
                      <span className="inline-flex items-center gap-1 text-ink-600">
                        <MapPin className="h-4 w-4" aria-hidden="true" />{b.city?.name ?? b.area?.name}
                      </span>
                    )}
                    {b.isSponsored && <Badge variant="sponsored">ממומן</Badge>}
                  </div>
                </div>
              </div>

              {b.tagline && <p className="text-[0.9375rem] leading-relaxed text-ink-700">{b.tagline}</p>}

              {/* כל תחומי הפעילות, הראשי קודם */}
              <ul className="flex flex-wrap gap-2">
                {(b.categories.length > 0 ? b.categories : b.primaryCategory ? [b.primaryCategory] : [])
                  .slice()
                  .sort((x, y) => Number(y.id === b.primaryCategory?.id) - Number(x.id === b.primaryCategory?.id))
                  .map((c) => (
                    <li key={c.slug}>
                      <Link href={`/category/${c.slug}`} className="inline-flex h-9 items-center rounded-full bg-field px-3.5 text-[0.8125rem] font-bold text-ink-900 transition-colors hover:bg-ink-200">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                {highlights.map((h) => (
                  <li key={h.label} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-field px-3.5 text-[0.8125rem] font-semibold text-ink-800">
                    <h.Icon className="h-4 w-4 text-ink-600" aria-hidden="true" />
                    {h.label}
                  </li>
                ))}
              </ul>

              {/* במובייל החיוג והוואטסאפ בסרגל הקבוע שבתחתית המסך */}
              <div className="mt-auto flex flex-wrap gap-2 lg:border-t lg:border-ink-100 lg:pt-5">
                {b.phone && (
                  <a href={`tel:${b.phone}`} className="cta hidden h-12 flex-1 items-center justify-center gap-2 rounded-full px-6 font-bold lg:inline-flex">
                    <Phone className="h-4.5 w-4.5" aria-hidden="true" />
                    <span className="whitespace-nowrap" dir="ltr">{b.phone}</span>
                  </a>
                )}
                {b.whatsapp && (
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(b.whatsapp)}`} target="_blank" rel="noopener noreferrer"
                    className="hidden h-12 items-center justify-center gap-2 rounded-full bg-success-50 px-6 font-bold text-success-700 lg:inline-flex"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    וואטסאפ
                  </a>
                )}
                {waze && (
                  <a
                    href={waze} target="_blank" rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-field px-5 text-sm font-bold text-ink-800 lg:h-12"
                  >
                    <Navigation className="h-4 w-4" aria-hidden="true" />
                    ניווט ב-Waze
                  </a>
                )}
                <ShareButton title={b.name} className="h-11 rounded-full border-0 bg-field text-ink-800 lg:h-12" />
              </div>
            </div>
          </div>
        </section>

        {/* ================= רצועת נתונים ================= */}
        {stats.length >= 3 && (
          <ul aria-label="נתוני החברה" className="surface-card no-scrollbar mt-3 flex overflow-x-auto py-3.5 lg:mt-5 lg:py-5">
            {stats.map((stat) => (
              <li key={stat.label} className="min-w-[6.5rem] flex-1 border-s border-ink-100 px-3 text-center first:border-s-0">
                <span className="block text-lg font-bold leading-tight text-ink-900 lg:text-xl">{stat.value}</span>
                <span className="mt-0.5 block whitespace-nowrap text-xs text-ink-600">{stat.label}</span>
              </li>
            ))}
          </ul>
        )}

        {/* ================= קשר · אודות · אזור שירות ================= */}
        <div className="mt-3 grid gap-3 lg:mt-5 lg:gap-5 lg:grid-cols-[300px_minmax(0,1fr)_300px]">
          {/* פרטי קשר */}
          <Panel title="פרטי התקשרות" className="order-2 lg:order-1">
            <ul className="space-y-3.5 text-sm">
              {b.phone && (
                <ContactRow icon={<Phone className="h-4 w-4" />} label="טלפון">
                  <a href={`tel:${b.phone}`} className="font-semibold hover:text-brand-600" dir="ltr">
                    {b.phone}
                  </a>
                </ContactRow>
              )}
              {b.phoneSecondary && (
                <ContactRow icon={<Phone className="h-4 w-4" />} label="טלפון נוסף">
                  <a href={`tel:${b.phoneSecondary}`} className="font-semibold hover:text-brand-600" dir="ltr">
                    {b.phoneSecondary}
                  </a>
                </ContactRow>
              )}
              {b.whatsapp && (
                <ContactRow icon={<MessageCircle className="h-4 w-4" />} label="וואטסאפ">
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(b.whatsapp)}`}
                    target="_blank" rel="noopener noreferrer"
                    className="font-semibold hover:text-brand-600"
                  >
                    שליחת הודעה
                  </a>
                </ContactRow>
              )}
              {b.email && (
                <ContactRow icon={<Mail className="h-4 w-4" />} label="אימייל">
                  <a href={`mailto:${b.email}`} className="break-all font-semibold hover:text-brand-600" dir="ltr">
                    {b.email}
                  </a>
                </ContactRow>
              )}
              {b.website && (
                <ContactRow icon={<Globe className="h-4 w-4" />} label="אתר">
                  <a
                    href={b.website} target="_blank" rel="noopener noreferrer nofollow"
                    className="font-semibold hover:text-brand-600"
                  >
                    לאתר החברה
                  </a>
                </ContactRow>
              )}
              {b.address && (
                <ContactRow icon={<MapPin className="h-4 w-4" />} label="כתובת">
                  <span className="font-semibold text-ink-700">{b.address}</span>
                  {b.addressNote && (
                    <span className="mt-0.5 block text-xs font-normal text-ink-500">{b.addressNote}</span>
                  )}
                </ContactRow>
              )}
            </ul>

            <SocialLinks business={b} className="mt-5 border-t border-ink-100 pt-4" />
          </Panel>

          {/* אודות + מחירון */}
          <div className="order-1 space-y-3 lg:order-2 lg:space-y-5">
            {b.description ? (
              <Panel title="אודות החברה">
                <ReadMore text={b.description} clampAt={520} />
              </Panel>
            ) : null}

            {services.length > 0 && (
              <Panel title="שירותים ומחירון" icon={<Wallet className="h-4 w-4 text-brand-600" />}>
                <ul className="divide-y divide-ink-100">
                  {services.map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-bold text-ink-800">
                          {s.name}
                          {s.isFeatured && (
                            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-2xs font-bold text-gold-700">
                              מומלץ
                            </span>
                          )}
                        </p>
                        {s.description && (
                          <p className="mt-1 text-sm leading-relaxed text-ink-500">{s.description}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-end">
                        {s.price != null ? (
                          <>
                            <span className="block font-display text-lg font-extrabold text-brand-800">
                              ₪{formatNumber(s.price)}
                            </span>
                            {s.priceUnit && (
                              <span className="text-2xs text-ink-500">{s.priceUnit}</span>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-ink-500">{s.priceUnit ?? "לפי הצעה"}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {b.priceNote && (
                  <p className="mt-4 rounded-sm bg-ink-50 px-3.5 py-2.5 text-xs leading-relaxed text-ink-500">
                    {b.priceNote}
                  </p>
                )}
              </Panel>
            )}
          </div>

          {/* אזור שירות */}
          {hasLocation && (
            <Panel title="אזור שירות" icon={<Route className="h-4 w-4 text-brand-600" />} className="order-3">
              {b.latitude != null && b.longitude != null && (
                <div className="mb-4 overflow-hidden rounded-md">
                  <BusinessMap
                    latitude={b.latitude}
                    longitude={b.longitude}
                    name={b.name}
                    address={b.address}
                  />
                </div>
              )}

              <ul className="flex flex-wrap gap-2">
                {/* אזורי השירות קודמים לעיר ולאזור המושב: זה מה
                    שהגולש בא לבדוק — האם מגיעים אליו. */}
                {(b.serviceAreas ?? []).map((a) => (
                  <li
                    key={a.id}
                    className="rounded-full bg-brand-700 px-3 py-1.5 text-2xs font-bold text-white"
                  >
                    {a.name}
                  </li>
                ))}
                {b.area && (
                  <li className="rounded-full bg-brand-50 px-3 py-1.5 text-2xs font-bold text-brand-700">
                    {b.area.name}
                  </li>
                )}
                {b.city && (
                  <li className="rounded-full bg-brand-50 px-3 py-1.5 text-2xs font-bold text-brand-700">
                    {b.city.name}
                  </li>
                )}
                {b.isMobileService && (
                  <li className="rounded-full bg-success-50 px-3 py-1.5 text-2xs font-bold text-success-700">
                    מגיעים עד הלקוח
                    {b.serviceRadiusKm ? ` · עד ${b.serviceRadiusKm} ק״מ` : ""}
                  </li>
                )}
              </ul>

              {b.city && (
                <Link
                  href={`/search?city=${b.city.slug}`}
                  className="mt-4 inline-flex text-sm font-bold text-brand-700 transition-colors hover:text-brand-500"
                >
                  חברות נוספות ב{b.city.name} ←
                </Link>
              )}
            </Panel>
          )}
        </div>

        {hours.length > 0 && (
          <Panel title="שעות פעילות" icon={<Clock className="h-4 w-4 text-brand-600" />} className="mt-3 lg:mt-5">
            <OpeningHours hours={hours} />
          </Panel>
        )}

        {/* ================= ביקורות ================= */}
        <div className="mt-3 space-y-3 lg:mt-5 lg:space-y-5">
          <ReviewList
            reviews={reviews}
            businessName={b.name}
            ratingAvg={b.ratingAvg}
            reviewCount={b.reviewCount}
          />
          <WriteReviewForm
            businessId={b.id}
            businessName={b.name}
            currentUserName={user?.fullName ?? user?.email ?? null}
            returnTo={`/business/${b.slug}#write-review`}
          />
        </div>

        {/* ================= חברות דומות ================= */}
        {related.length > 0 && (
          <section className="mt-9 lg:mt-14" aria-labelledby="related">
            <SectionHeader
              id="related" title="חברות נוספות בתחום"
              href={b.primaryCategory ? `/category/${b.primaryCategory.slug}` : undefined} linkLabel="הצגת הכל"
            />
            <CompanyCarousel id={`related-${b.slug}`} businesses={related} ariaLabel="חברות נוספות בתחום" />
          </section>
        )}

        <p className="mt-9 text-xs leading-relaxed text-ink-600 lg:mt-12">
          פרטי החברה, המחירים והתמונות נמסרו על ידי החברה ובאחריותה. {b.isVerified && VERIFIED_EXPLANATION}{" "}
          מצאתם טעות או תוכן שמפר זכויות?{" "}
          <Link href="/contact?subject=content" className="font-bold text-brand-700 underline underline-offset-2">דווחו לנו</Link>.
        </p>

        <div className="mt-6 lg:mt-10"><OwnerCta /></div>
      </div>

      {/* ================= סרגל פעולה דביק במובייל ================= */}
      {/* סרגל הפעולה מרים את הטוקן שכל האלמנטים הצפים נגזרים ממנו,
          כדי שכפתור הנגישות לא יישב עליו. */}
      {(b.phone || b.whatsapp || waze) && <BottomInset extra="72px" />}

      {/* יושב מעל סרגל הניווט התחתון ולא מתחתיו. שני סרגלים קבועים
          באותו bottom:0 פירושם שהחזק ב-z מסתיר את השני לגמרי —
          וכאן דווקא זה של העסק הוא הפעולה שהגולש הגיע בשבילה. */}
      {/* מרונדר רק כשיש לפחות פעולה אחת עם נתון אמיתי. גלולת זכוכית
          צפה מעל סרגל הניווט — ממורכזת לאגודל, בתוך ה-safe area. */}
      {(b.phone || b.whatsapp || waze) && (
      <div
        className="fixed inset-x-3 z-[71] lg:hidden"
        style={{ bottom: "var(--spacing-tabbar)" }}
      >
        <div className="glass-strong mx-auto flex max-w-md gap-1.5 rounded-full p-1.5">
          {b.phone && (
            <a href={`tel:${b.phone}`} className="cta inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-3 font-bold active:scale-[0.98]">
              <Phone className="h-5 w-5" aria-hidden="true" />
              התקשרו
            </a>
          )}
          {b.whatsapp && (
            <a
              href={`https://wa.me/${toWhatsAppNumber(b.whatsapp)}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-success-700 px-3 font-bold text-white active:scale-[0.98]"
            >
              <WhatsAppIcon className="h-5 w-5" />
              וואטסאפ
            </a>
          )}
          {waze && (
            <a
              href={waze}
              target="_blank" rel="noopener noreferrer"
              aria-label={`ניווט ב-Waze אל ${b.name}`}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-field text-brand-800"
            >
              <Navigation className="h-5 w-5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

/* ============================================================================
   נתונים נגזרים
   ----------------------------------------------------------------------------
   שתי הפונקציות האלה הן הלב של "לא להמציא נתונים": כל ערך כאן נגזר
   משדה שקיים במסד לעסק הזה. שדה ריק → הפריט פשוט לא נכנס לרשימה,
   וכשהרשימה קצרה מדי הסקציה כולה לא מרונדרת.
   ============================================================================ */

type Icon = React.ComponentType<{ className?: string }>;

function buildStats(b: Business): { Icon: Icon; value: string; label: string }[] {
  const stats: { Icon: Icon; value: string; label: string }[] = [];
  const services = b.services ?? [];
  const gallery = b.gallery ?? [];

  if (b.reviewCount > 0) {
    stats.push({ Icon: Sparkles, value: b.ratingAvg.toFixed(1), label: "דירוג ממוצע" });
    stats.push({
      Icon: BadgeCheck,
      value: formatNumber(b.reviewCount),
      label: b.reviewCount === 1 ? "ביקורת" : "ביקורות",
    });
  }
  if (b.foundedYear) {
    const years = new Date().getFullYear() - b.foundedYear;
    if (years > 0) stats.push({ Icon: ShieldCheck, value: `${years}+`, label: "שנות פעילות" });
  }
  if (services.length > 0) {
    stats.push({
      Icon: Wallet,
      value: formatNumber(services.length),
      label: services.length === 1 ? "שירות במחירון" : "שירותים במחירון",
    });
  }
  if (gallery.length > 0) {
    stats.push({
      Icon: Images,
      value: formatNumber(gallery.length),
      label: gallery.length === 1 ? "תמונה בגלריה" : "תמונות בגלריה",
    });
  }
  if (b.categories.length > 0) {
    stats.push({
      Icon: TagIcon,
      value: formatNumber(b.categories.length),
      label: b.categories.length === 1 ? "תחום פעילות" : "תחומי פעילות",
    });
  }
  if (b.serviceRadiusKm) {
    stats.push({ Icon: Route, value: `${b.serviceRadiusKm} ק״מ`, label: "רדיוס שירות" });
  }

  return stats.slice(0, 5);
}

function buildHighlights(b: Business): { Icon: Icon; label: string; sub?: string }[] {
  const items: { Icon: Icon; label: string; sub?: string }[] = [];

  if (b.acceptsOnlineBooking) items.push({ Icon: CalendarCheck, label: "הזמנה אונליין" });
  if (b.isMobileService) {
    items.push({
      Icon: Route,
      label: "מגיעים עד הלקוח",
      sub: b.serviceRadiusKm ? `עד ${b.serviceRadiusKm} ק״מ` : undefined,
    });
  }
  if (b.priceRange) {
    items.push({ Icon: Wallet, label: "₪".repeat(b.priceRange), sub: "רמת מחירים" });
  }
  for (const tag of b.tags ?? []) {
    items.push({ Icon: TagIcon, label: tag.name });
  }

  return items.slice(0, 4);
}

/* ============================================================================
   רכיבי עזר
   ============================================================================ */

function Panel({
  title, children, icon, className, id,
}: {
  title: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`h-fit surface-card p-5 sm:p-6 ${className ?? ""}`}
    >
      <h2 className="mb-4 flex items-center gap-2 font-display text-lg text-ink-900">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function ContactRow({
  icon, label, children,
}: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-ink-600">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-50 text-brand-600">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-2xs text-ink-500">{label}</span>
        {children}
      </span>
    </li>
  );
}

/**
 * נתונים מובנים.
 *
 * aggregateRating נכלל רק כשיש ביקורות בפועל. סימון דירוג בלי
 * ביקורות הוא הפרה של הנחיות גוגל וגורר עונש על כל הדומיין —
 * לא רק על העמוד הזה.
 */
function JsonLd({ business: b }: { business: Business }) {
  const url = `${env.siteUrl}/business/${b.slug}`;

  const localBusiness: Record<string, unknown> = {
    "@type": "LocalBusiness",
    "@id": url,
    name: b.name,
    description: b.description ?? b.tagline ?? undefined,
    url,
    image: b.coverUrl ?? b.logoUrl ?? undefined,
    logo: b.logoUrl ?? undefined,
    telephone: b.phone ?? undefined,
    email: b.email ?? undefined,
    foundingDate: b.foundedYear ? String(b.foundedYear) : undefined,
    priceRange: b.priceRange ? "₪".repeat(b.priceRange) : undefined,
    address: b.address
      ? {
          "@type": "PostalAddress",
          streetAddress: b.address,
          addressLocality: b.city?.name,
          addressCountry: "IL",
        }
      : undefined,
    geo: b.latitude && b.longitude
      ? { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude }
      : undefined,
    openingHoursSpecification: b.hours
      ?.filter((h) => !h.isClosed && h.opensAt && h.closesAt)
      .map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][h.dayOfWeek],
        opens: h.opensAt,
        closes: h.closesAt,
      })),
  };

  if (b.reviewCount > 0) {
    localBusiness.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: b.ratingAvg,
      reviewCount: b.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      localBusiness,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: env.siteUrl },
          ...(b.primaryCategory
            ? [{
                "@type": "ListItem", position: 2,
                name: b.primaryCategory.name,
                item: `${env.siteUrl}/category/${b.primaryCategory.slug}`,
              }]
            : []),
          { "@type": "ListItem", position: b.primaryCategory ? 3 : 2, name: b.name, item: url },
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
