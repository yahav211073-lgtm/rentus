import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Globe, Heart, MapPin, Phone, Sparkles } from "lucide-react";
import { InstagramIcon, WazeIcon, WhatsAppIcon } from "@/components/ui/icons";
import { toWhatsAppNumber, formatCompact, cn } from "@/lib/utils";
import type { BusinessCard as BusinessCardType } from "@/types/domain";
import { BusinessLogo } from "@/components/business/BusinessLogo";

/**
 * כרטיס עסק — הרכיב המשותף לכל רשימה באתר.
 *
 * הפריסה משוחזרת מהדמיה: תמונת נושא במלוא רוחב הכרטיס למעלה, ומתחתיה
 * גוש מרכוז — שם, תיאור, מיקום, דירוג, ושורת עיגולי רשתות צבעוניים.
 *
 * שתי החלטות שקובעות את המראה:
 *
 * · התמונה היא coverUrl ולא logoUrl. לוגו הוא סימן מסחרי ביחס שרירותי,
 *   ומילוי מלבן 3:2 בלוגו מותח אותו. תמונת נושא היא בדיוק מה שנועד
 *   למלא מלבן. כשאין coverUrl נופלים ללוגו על רקע בהיר עם object-contain,
 *   שם החיתוך לא הורס אותו.
 *
 * · עיגולי הרשתות צבועים בצבע המותג של כל רשת ולא בצבע אחיד. זו
 *   הצורה בהדמיה, והיא גם נכונה: המשתמש מזהה ירוק=וואטסאפ מהר יותר
 *   משהוא קורא tooltip. הצבעים ליטרליים ולא טוקנים — הם שייכים
 *   לוואטסאפ ולאינסטגרם, לא למותג של האתר.
 *
 * כל אייקון מרונדר רק כשהעסק באמת מילא את השדה בטופס ההרשמה.
 * עיגול שמוביל לשומקום גרוע מהיעדרו.
 *
 * הקישור הראשי הוא שכבת ::after על כל הכרטיס; הפעולות יושבות מעליו
 * ב-z-index, כך שאין קינון קישורים לא חוקי.
 *
 * variant="tile" כופה את פריסת ה-sm (תמונה 2:1 במלוא הרוחב, טקסט
 * ממורכז) גם מתחת ל-sm. משמש בקרוסלות נגררות (BusinessCarousel) שבהן
 * כרטיס אחד בולט על המסך — שם הרפרנס מבקש כרטיס "כמו בדסקטופ", לא
 * את הרצועה האופקית הקומפקטית. רשימות רגילות (כמו /search) משאירות
 * ברירת מחדל "list" בכוונה: הפריסה האופקית שם החלטה מכוונת ובדוקה.
 */
export function CompanyListCard({
  business: b, variant = "list",
}: { business: BusinessCardType; variant?: "list" | "tile" }) {
  const href = `/business/${b.slug}`;
  const social = b.social ?? {};
  const isPremium = b.isFeatured || b.isSponsored || b.tier === "enterprise";
  const tile = variant === "tile";

  const wazeHref = b.latitude != null && b.longitude != null
    ? `https://waze.com/ul?ll=${b.latitude},${b.longitude}&navigate=yes`
    : b.address
      ? `https://waze.com/ul?q=${encodeURIComponent(`${b.address} ${b.city?.name ?? ""}`)}`
      : null;

  return (
    /*
      מובייל אופקי, דסקטופ אנכי — אותו כרטיס, שתי קומפוזיציות.

      הכרטיס האנכי הוא הצורה הנכונה ברשת: הוא רחב 340px, והתמונה
      ביחס 2:1 היא 170px. במובייל אותו כרטיס נמתח לרוחב מלא, התמונה
      קפצה ל-195px, והכרטיס כולו עבר 350px — כלומר כרטיס אחד לכל
      מסך. אותו מידע בדיוק בפריסה אופקית תופס 116px.

      זו לא "גרסה מוקטנת" אלא הפריסה שמתאימה לפרופורציה: במסך צר יש
      עודף רוחב וחוסר גובה, ולכן התמונה עוברת לצד.
    */
    <article
      data-business-id={b.id}
      className={cn(
      "surface-card @container group relative flex h-full flex-row overflow-hidden transition-[box-shadow,transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[var(--shadow-glass-lg)] sm:min-h-0 sm:flex-col",
      tile ? "min-h-0 flex-col" : "min-h-[7.25rem]",
    )}>

      {/* ---------- תמונת נושא ---------- */}
      {/* בלי aspect-ratio במובייל.
          aspect-square יחד עם self-stretch יצר תלות מעגלית — הגובה
          נגזר מהרוחב, והרוחב נמתח לגובה השורה — והכרטיס קרס לגובה
          אפס. כאן הגובה מגיע מ-min-h של הכרטיס ומהתוכן, והתמונה רק
          נמתחת אליו. מ-sm הכרטיס אנכי ואז 2:1 חוקי לגמרי. */}
      <div className={cn(
        "relative m-1.5 shrink-0 overflow-hidden rounded-[1rem] bg-brand-50 sm:m-2 sm:mb-0 sm:aspect-[2/1] sm:w-auto sm:max-w-none sm:self-auto",
        tile ? "mb-0 aspect-[16/9] w-auto max-w-none self-auto sm:aspect-[2/1]" : "w-[36%] max-w-[124px] self-stretch",
      )}>
        {b.coverUrl ? (
          <Image
            src={b.coverUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px"
            quality={90}
            className="object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
          />
        ) : (
          /* בלי תמונת שער: הלוגו במסגרת עם object-contain ומרווח, או
             הסמל של Rentus כשאין לוגו. אותו רכיב בכל האתר. */
          <BusinessLogo
            src={b.logoUrl}
            name={b.name}
            className="h-full w-full"
            imgClassName="p-3 sm:p-5"
          />
        )}

        {/* מועדפים — פינה מתחילת השורה. כרגע מוביל להתחברות; שמירה
            אמיתית דורשת סשן, וטבלת favorites כבר מוכנה לזה. */}
        <Link
          href="/login?next=/search"
          aria-label={`הוספת ${b.name} למועדפים`}
          /* מוסתר בכרטיס list במובייל: התמונה שם רחבה 122px, ועיגול
             מועדפים ותג פרימיום יחד כיסו אותה כמעט לגמרי. בכרטיס
             tile התמונה במלוא הרוחב, כמו בדסקטופ, ויש לו מקום. */
          className={cn(
            "absolute top-2 z-10 h-8 w-8 place-items-center rounded-full bg-brand-950/25 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-danger-500 sm:grid",
            tile ? "grid" : "hidden",
          )}
          style={{ insetInlineStart: "0.5rem" }}
        >
          <Heart className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
        </Link>

        {isPremium && (
          <span
            className="absolute top-1.5 z-10 inline-flex items-center gap-1 rounded-md bg-gold-400 px-1.5 py-0.5 text-[0.625rem] font-bold text-brand-950 shadow-sm sm:top-2 sm:px-2 sm:text-2xs"
            style={{ insetInlineEnd: "0.375rem" }}
          >
            <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
            פרימיום
          </span>
        )}
      </div>

      {/* ---------- גוף ---------- */}
      <div className={cn(
        "flex min-w-0 flex-1 flex-col items-start px-3 pb-2 pt-2 text-start sm:items-center sm:pb-2.5 sm:pt-2.5 sm:text-center",
        tile && "items-start pb-3 pt-2.5 text-start sm:items-start sm:text-start",
      )}>
        <h3 className="line-clamp-1 text-md font-bold leading-tight text-ink-900">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {b.name}
          </Link>
        </h3>

        {b.tagline && (
          <p className={cn(
            "mt-0.5 line-clamp-2 text-2xs leading-snug text-ink-500 sm:mt-1 sm:line-clamp-1 sm:text-xs",
            tile && "mt-1 line-clamp-1 text-xs",
          )}>{b.tagline}</p>
        )}

        {b.city && (
          <p className={cn("mt-1 inline-flex items-center gap-1 text-xs text-ink-500 sm:mt-1.5", tile && "mt-1.5")}>
            {b.city.name}
            <MapPin className="h-3.5 w-3.5 shrink-0 text-danger-500" strokeWidth={2} aria-hidden="true" />
          </p>
        )}

        {b.reviewCount > 0 && (
          <p className={cn("mt-1 inline-flex items-center gap-1.5 sm:mt-1.5", tile && "mt-1.5")}>
            <span className="text-2xs text-ink-500 tabular-nums">({formatCompact(b.reviewCount)})</span>
            <span className="inline-flex gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <svg key={i} viewBox="0 0 24 24"
                  className={`h-3.5 w-3.5 ${i < Math.round(b.ratingAvg) ? "fill-gold-400" : "fill-ink-300"}`}>
                  <path d="M12 2.4l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.25l-5.81 3.05 1.11-6.47L2.6 9.25l6.5-.95L12 2.4z" />
                </svg>
              ))}
            </span>
            <span className="text-sm font-bold text-ink-900 tabular-nums">
              {b.ratingAvg.toFixed(1)}
            </span>
          </p>
        )}

        {/* ---------- פעולות ----------
            כמו בהדמיות: כפתור כתום "לפרופיל הספק" בצד הסיום, וחיוג/וואטסאפ
            לידו. הכפתור הוא חזותי בלבד — הקישור הוא שכבת ה-after של הכרטיס. */}
        <div className={cn("mt-auto flex w-full items-center justify-between gap-2 pt-2 sm:justify-center sm:pt-2.5", tile && "flex-row-reverse pt-3 sm:justify-between")}>
          <span
            aria-hidden="true"
            className={cn("cta inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-bold", tile ? "" : "h-8 px-3 text-xs sm:hidden")}
          >
            {tile ? <>לפרופיל<span className="hidden @[17rem]:inline">&nbsp;הספק</span></> : "לפרופיל"}
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className={cn("flex flex-wrap items-center justify-end gap-1.5 sm:justify-center", tile && "flex-nowrap justify-start sm:justify-start")}>
            {b.website && (
              <Social href={b.website} label="אתר החברה" bg="#1E3A5F" external secondaryOnMobile={!tile}>
                <Globe className="h-3.5 w-3.5" strokeWidth={2} />
              </Social>
            )}
            {wazeHref && (
              <Social href={wazeHref} label="ניווט ב-Waze" bg="#33CCFF" external secondaryOnMobile={!tile}>
                <WazeIcon className="h-3.5 w-3.5" />
              </Social>
            )}
            {social.instagram && (
              <Social href={social.instagram} label="אינסטגרם" bg="linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)" external secondaryOnMobile={!tile}>
                <InstagramIcon className="h-3.5 w-3.5" />
              </Social>
            )}
            {b.whatsapp && (
              <Social href={`https://wa.me/${toWhatsAppNumber(b.whatsapp)}`} label="וואטסאפ" bg="#25D366" external>
                <WhatsAppIcon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </Social>
            )}
            {b.phone && (
              <Social href={`tel:${b.phone}`} label={`חיוג ל-${b.name}`} bg="var(--color-brand-800)">
                <Phone className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
              </Social>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/** עיגול רשת. z-10 כדי לשבת מעל שכבת הקישור של הכרטיס כולו. */
function Social({
  href, label, bg, external, secondaryOnMobile, dark, children,
}: {
  dark?: boolean;
  href: string;
  label: string;
  bg: string;
  external?: boolean;
  secondaryOnMobile?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      style={{ background: bg }}
      className={`relative z-10 h-11 w-11 place-items-center rounded-full ${dark ? "text-brand-950" : "text-white"} shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_3px_8px_rgba(12,29,64,0.2)] transition-transform duration-150 active:scale-95 sm:h-9 sm:w-9 ${secondaryOnMobile ? "hidden sm:grid" : "grid"}`}
    >
      {children}
    </a>
  );
}
