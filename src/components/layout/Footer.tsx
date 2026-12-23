import { imageUrl } from "@/lib/image-url";
import Link from "next/link";
import { ChevronDown, Mail, MapPin, Phone, Store } from "lucide-react";
import {
  FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon, YouTubeIcon,
} from "@/components/ui/icons";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { getContactDetails, getSocialLinks } from "@/lib/repo/settings";
import { getCities } from "@/lib/repo/taxonomy";
import { toWhatsAppNumber } from "@/lib/utils";
import { CookiePreferencesButton } from "@/components/analytics/CookiePreferencesButton";
import { OPERATOR } from "@/lib/legal";

/**
 * פוטר.
 *
 * ארבע עמודות בדסקטופ, אקורדיון-כמו במובייל (פשוט נערמות).
 * הרקע כהה בכוונה: הוא סוגר את העמוד ויוצר "קרקע" אחרי רצף
 * הסקציות הבהירות. אתר שנגמר בלבן מרגיש כאילו נקטע.
 */

const LEGAL_LINKS = [
  { label: "שאלות ותשובות", href: "/faq" },
  { label: "תנאי שימוש", href: "/terms" },
  { label: "מדיניות פרטיות", href: "/privacy" },
  { label: "הצהרת נגישות", href: "/accessibility" },
  { label: "מדיניות ביקורות", href: "/review-policy" },
  { label: "כתבו ביקורת על האתר", href: "/review" },
];

const BUSINESS_LINKS = [
  { label: "רישום חברה חינם", href: "/business/register" },
  { label: "מסלולי פרסום", href: "/pricing" },
  { label: "כניסה לניהול החברה", href: "/business/login" },
  { label: "פרסום באתר", href: "/advertise" },
];

const SOCIAL = [
  { key: "facebook", label: "פייסבוק", Icon: FacebookIcon },
  { key: "instagram", label: "אינסטגרם", Icon: InstagramIcon },
  { key: "tiktok", label: "טיקטוק", Icon: TikTokIcon },
  { key: "youtube", label: "יוטיוב", Icon: YouTubeIcon },
] as const;

function isWebUrl(value?: string) {
  return Boolean(value && /^https?:\/\//i.test(value.trim()));
}

export async function Footer({ brandName, logoUrl }: { brandName: string; logoUrl?: string | null }) {
  const [categories, cities, contact, social] = await Promise.all([
    getCategoriesWithCounts(), getCities(), getContactDetails(), getSocialLinks(),
  ]);
  const topCategories = categories.slice(0, 8);
  const popularCities = cities.slice(0, 8);

  return (
    <footer className="relative mt-10 overflow-hidden bg-gradient-to-b from-navy to-navy-deep text-white/75 lg:mt-14">
      {/* זוהר עדין בקצה העליון — מרכך את המעבר מהתוכן הבהיר */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64 opacity-40"
        style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(37,99,190,0.55), transparent 70%)" }}
        aria-hidden="true"
      />
      <div className="bg-dots pointer-events-none absolute inset-0 opacity-[0.35]" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1200px] px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-16 lg:px-8">
        {/* בדסקטופ נשמרות שלוש עמודות הקישורים. במובייל אותו HTML
            הופך לאקורדיונים סגורים, כך שהפוטר לא נהיה קיר של עשרות
            קישורים ועדיין נשאר סמנטי וסריק בלי JavaScript. */}
        <div className="grid grid-cols-1 gap-y-1 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-10">
          {/* מותג */}
          <div className="mb-5 lg:col-span-1 lg:mb-0">
            <Link href="/" className="mb-5 inline-flex items-center gap-2.5">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(logoUrl, 384)} loading="lazy" alt={brandName} className="h-16 w-auto max-w-[190px] rounded-2xl bg-white object-contain p-1" />
              ) : (
                <>
                  <span className="relative grid h-10 w-10 place-items-center rounded-sm bg-gradient-to-br from-brand-500 to-brand-700">
                    <Store className="h-5 w-5 text-white" strokeWidth={2.4} />
                    <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full bg-accent-400 ring-2 ring-brand-950" />
                  </span>
                  <span className="font-display text-xl font-extrabold text-white">{brandName}</span>
                </>
              )}
            </Link>

            <p className="mb-4 max-w-sm text-sm leading-relaxed text-white/60 sm:mb-6">
              {brandName} — מדריך חברות להשכרה בישראל. מחפשים ציוד או שירות,
              משווים בין חברות ופונים אליהן ישירות.
            </p>

            <ul className="space-y-2.5 text-sm">
              {contact.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-accent-300" />
                  <a href={`tel:${contact.phone}`} className="hover:text-white">{contact.phone}</a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-accent-300" />
                  <a href={`mailto:${contact.email}`} className="hover:text-white">{contact.email}</a>
                </li>
              )}
              {contact.address && (
                <li className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-accent-300" />
                  <span>{contact.address}</span>
                </li>
              )}
            </ul>

            <div className="mt-4 flex gap-2 sm:mt-6">
              {contact.whatsapp && (
                <a
                  href={`https://wa.me/${toWhatsAppNumber(contact.whatsapp)}`}
                  target="_blank" rel="noopener noreferrer"
                  aria-label="וואטסאפ"
                  className="grid h-11 w-11 place-items-center rounded-xs border border-white/12 bg-white/5 text-white/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#25D366]/50 hover:bg-white/10 hover:text-[#25D366] lg:h-10 lg:w-10"
                >
                  <WhatsAppIcon className="h-4.5 w-4.5" />
                </a>
              )}
              {/* רק רשתות שהוגדרו ב-/admin/settings. קודם היו כאן שלושה
                  קישורים קבועים עם href="#" — אייקונים שנראים כמו הבטחה
                  ולא מובילים לשום מקום. */}
              {SOCIAL.filter((s) => isWebUrl(social[s.key])).map(({ key, label, Icon }) => (
                <a
                  key={key}
                  href={social[key]}
                  target="_blank" rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-11 w-11 place-items-center rounded-xs border border-white/12 bg-white/5 text-white/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-400/50 hover:bg-white/10 hover:text-accent-400 lg:h-10 lg:w-10"
                >
                  <Icon className="h-4.5 w-4.5" />
                </a>
              ))}
            </div>
          </div>

          <FooterColumn title="קטגוריות מובילות">
            {topCategories.map((c) => (
              <FooterLink key={c.id} href={`/category/${c.slug}`}>{c.name}</FooterLink>
            ))}
          </FooterColumn>

          <FooterColumn title="ערים מובילות">
            {popularCities.map((c) => (
              <FooterLink key={c.id} href={`/search?city=${c.slug}`}>חברות ב{c.name}</FooterLink>
            ))}
          </FooterColumn>

          <FooterColumn title="לבעלי חברות">
            {BUSINESS_LINKS.map((l) => (
              <FooterLink key={l.href} href={l.href}>{l.label}</FooterLink>
            ))}
          </FooterColumn>

          <div className="lg:hidden">
            <FooterColumn title="מידע">
              {LEGAL_LINKS.map((l) => (
                <FooterLink key={l.href} href={l.href}>{l.label}</FooterLink>
              ))}
              <li>
                <CookiePreferencesButton className="flex min-h-11 items-center text-xs text-white/60 transition-colors hover:text-white sm:text-sm" />
              </li>
            </FooterColumn>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-5 lg:mt-12 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:pt-6">
          <p className="ps-14 text-xs text-white/45 lg:ps-0">
            © {new Date().getFullYear()} {brandName}. האתר מופעל על ידי {OPERATOR.name}, ח.פ. {OPERATOR.companyId}.
          </p>
          <ul className="hidden flex-wrap gap-x-5 gap-y-2 text-xs lg:flex">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/55 transition-colors hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <CookiePreferencesButton className="text-white/55 transition-colors hover:text-white" />
            </li>
          </ul>
        </div>

        <MadeBy />
      </div>
    </footer>
  );
}

/**
 * קרדיט עיצוב ופיתוח — משוחזר מרכיב foot__made באתר המקור
 * (yoska-klain.vercel.app): שורת flex ממורכזת אנכית, רווח 12px, מרווח
 * עליון 24px, טקסט 13px בלבן 72%, הלוגו בגובה 40px ורוחב אוטומטי
 * (יחס 640×204 נשמר), קישור עם פינות 6px וטבעת פוקוס בעובי 3px
 * במרחק 4px. זהה במובייל ובדסקטופ, מיושר לתחילת השורה (ימין ב-RTL).
 * הלוגו לבן ולכן יושב על רקע הפוטר הכהה. ps-14 במובייל בלבד, כמו שורת
 * הזכויות מעליו: כפתור הנגישות הצף יושב בפינה הזו ואחרת היה מכסה את הלוגו.
 */
function MadeBy() {
  return (
    <p className="mt-6 flex items-center gap-3 ps-14 text-[0.8125rem] text-white/72 lg:ps-0">
      <span>עיצוב ופיתוח על ידי</span>
      <a
        href="https://rimov-technologies.com"
        target="_blank"
        rel="noopener"
        aria-label="לאתר של מעצבי ומפתחי האתר, RIMOV Technologies (נפתח בלשונית חדשה)"
        className="inline-flex rounded-[6px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent-300"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/rimov-credit-white.webp"
          width={640}
          height={204}
          alt=""
          loading="lazy"
          className="block h-10 w-auto"
        />
      </a>
    </p>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="footer-details group border-t border-white/10 lg:border-0">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 text-sm font-bold text-white lg:min-h-0 lg:cursor-default lg:py-0 lg:uppercase lg:tracking-wide">
        {title}
        <ChevronDown
          className="h-4 w-4 text-white/55 transition-transform duration-150 group-open:rotate-180 lg:hidden"
          aria-hidden="true"
        />
      </summary>
      <ul className="footer-details-content space-y-1.5 pb-3 lg:mt-4 lg:space-y-2.5 lg:pb-0">{children}</ul>
    </details>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-11 items-center text-xs text-white/60 transition-all duration-200 hover:translate-x-[-3px] hover:text-white sm:text-sm lg:inline-block lg:min-h-0"
      >
        {children}
      </Link>
    </li>
  );
}
