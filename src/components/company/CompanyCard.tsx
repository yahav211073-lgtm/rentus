import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { BusinessLogo } from "@/components/business/BusinessLogo";
import { CoverImage } from "@/components/company/CoverImage";
import { SaveButton } from "@/components/favorites/SaveButton";
import type { BusinessCard } from "@/types/domain";

/**
 * כרטיס חברה לקרוסלות: תמונה רחבה (2.2:1) ומתחתיה גוש מידע קומפקטי.
 *
 * כל הכרטיס הוא קישור אחד (שכבת ::after) וכפתור השמירה יושב מעליה.
 * אין כאן כפתורי חיוג: בקרוסלה המטרה היא לסרוק חברות, והפעולות
 * נמצאות ברשימה (CompanyListCard) ובפרופיל.
 */
export function CompanyCard({ business: b }: { business: BusinessCard }) {
  return (
    <article
      data-business-id={b.id}
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out-quint)] active:scale-[0.985] lg:hover:-translate-y-0.5 lg:hover:shadow-[var(--shadow-card-hover)]"
    >
      <CompanyImage business={b} sizes="(max-width: 640px) 64vw, (max-width: 1024px) 40vw, 350px" className="aspect-[2.2/1] lg:aspect-[16/10]" />
      <CompanyFlag business={b} className="absolute start-2.5 top-2.5" />
      <SaveButton businessId={b.id} name={b.name} overlay className="absolute end-0.5 top-0.5" />

      <div className="flex flex-1 flex-col px-3 pb-2.5 pt-2.5">
        <h3 className="line-clamp-1 text-[0.96875rem] leading-snug text-ink-900">
          <Link href={`/business/${b.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {b.name}
          </Link>
        </h3>
        <p className="mt-0.5 line-clamp-1 min-h-[1.2rem] text-[0.8125rem] leading-normal text-ink-600">
          {b.tagline || b.primaryCategory?.name}
        </p>
        <CompanyMeta business={b} className="mt-auto border-t border-ink-100 pt-2" />
      </div>
    </article>
  );
}

/** תמונת החברה. בלי תמונת שער — הלוגו שלם על רקע חלבי, לא חתוך. */
export function CompanyImage({
  business: b, sizes, className,
}: { business: BusinessCard; sizes: string; className?: string }) {
  return (
    <div className={`relative shrink-0 overflow-hidden bg-ink-100 ${className ?? ""}`}>
      {b.coverUrl ? (
        <CoverImage
          src={b.coverUrl} sizes={sizes}
          className="transition-transform duration-500 ease-[var(--ease-out-quint)] lg:group-hover:scale-[1.03]"
        />
      ) : (
        <BusinessLogo src={b.logoUrl} name={b.name} className="h-full w-full bg-ink-100" imgClassName="p-4" />
      )}
    </div>
  );
}

/** "ממומן" קודם ל"מומלץ": סימון פרסום בתשלום הוא חובה, המלצה היא בונוס. */
export function CompanyFlag({ business: b, className }: { business: BusinessCard; className?: string }) {
  if (!b.isSponsored && !b.isFeatured) return null;
  return (
    <span className={`pointer-events-none rounded-full px-2 py-0.5 text-2xs font-bold ${b.isSponsored ? "bg-white/90 text-ink-700" : "bg-navy text-white"} ${className ?? ""}`}>
      {b.isSponsored ? "ממומן" : "מומלץ"}
    </span>
  );
}

/** אזור ודירוג — כל פריט רק אם יש לו נתון. */
export function CompanyMeta({ business: b, className }: { business: BusinessCard; className?: string }) {
  return (
    <p className={`flex min-h-[1.65rem] items-center gap-3 text-xs text-ink-600 ${className ?? ""}`}>
      {b.city ? (
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-500" aria-hidden="true" />
          <span className="truncate">{b.city.name}</span>
        </span>
      ) : b.reviewCount === 0 && (
        /* חברה בלי עיר ובלי ביקורות: בלי להשלים נתון שאין לנו */
        <span>לפרטים ויצירת קשר</span>
      )}
      {b.reviewCount > 0 && (
        <span className="ms-auto inline-flex shrink-0 items-center gap-1 tabular-nums">
          <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" aria-hidden="true" />
          <span className="sr-only">דירוג</span>
          <strong className="font-bold text-ink-900">{b.ratingAvg.toFixed(1)}</strong>
          <span>({b.reviewCount})</span>
        </span>
      )}
    </p>
  );
}
