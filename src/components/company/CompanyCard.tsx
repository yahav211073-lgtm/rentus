import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { BusinessLogo } from "@/components/business/BusinessLogo";
import { CompanyMorph } from "@/components/company/CompanyMorph";
import { CoverImage } from "@/components/company/CoverImage";
import { SaveButton } from "@/components/favorites/SaveButton";
import type { BusinessCard } from "@/types/domain";

/**
 * כרטיס חברה לקרוסלות: תמונה מעוגלת בתוך כרטיס לבן, ומתחתיה תחום, שם ואזור.
 *
 * כל הכרטיס הוא קישור אחד (שכבת ::after) וכפתור השמירה יושב מעליה.
 * אין כאן כפתורי חיוג: בקרוסלה המטרה היא לסרוק חברות, והפעולות
 * נמצאות ברשימה (CompanyListCard) ובפרופיל.
 */
export function CompanyCard({ business: b }: { business: BusinessCard }) {
  return (
    <article
      data-business-id={b.id}
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] bg-white p-2 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out-quint)] active:scale-[0.985] lg:hover:-translate-y-0.5 lg:hover:shadow-[var(--shadow-card-hover)]"
    >
      <CompanyImage business={b} sizes="(max-width: 640px) 60vw, (max-width: 1024px) 40vw, 270px" className="aspect-[1.9/1] rounded-[0.625rem] lg:aspect-[16/10]" />
      <CompanyFlag business={b} className="absolute start-3.5 top-3.5" />
      <SaveButton businessId={b.id} name={b.name} overlay className="absolute end-1.5 top-1.5" />

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-2.5">
        <p className="line-clamp-1 min-h-[1.15rem] text-xs leading-normal text-ink-600">{b.primaryCategory?.name}</p>
        <h3 className="line-clamp-1 text-[0.96875rem] leading-snug text-ink-900">
          <Link href={`/business/${b.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {b.name}
          </Link>
        </h3>
        <CompanyMeta business={b} className="mt-auto pt-1.5" />
      </div>
    </article>
  );
}

/** תמונת החברה: שער, ובהיעדרו הלוגו. */
export function CompanyImage({
  business: b, sizes, className,
}: { business: BusinessCard; sizes: string; className?: string }) {
  /* בלי תמונת שער הלוגו מקבל אותו טיפול. next/image מוגדר רק לאחסון שלנו,
     ולכן לוגו מכתובת אחרת נשאר ב-BusinessLogo. */
  const image = b.coverUrl ?? (b.logoUrl?.includes(".supabase.co/storage/v1/object/public/") ? b.logoUrl : null);
  return (
    <CompanyMorph slug={b.slug} className={`relative shrink-0 overflow-hidden bg-field ${className ?? ""}`}>
      {image ? (
        <CoverImage
          src={image} sizes={sizes}
          className="transition-transform duration-500 ease-[var(--ease-out-quint)] lg:group-hover:scale-[1.04]"
        />
      ) : (
        <BusinessLogo src={b.logoUrl} name={b.name} className="h-full w-full bg-field" imgClassName="p-4 mix-blend-multiply" />
      )}
    </CompanyMorph>
  );
}

/** "ממומן" קודם ל"מומלץ": סימון פרסום בתשלום הוא חובה, המלצה היא בונוס. */
export function CompanyFlag({ business: b, className }: { business: BusinessCard; className?: string }) {
  if (!b.isSponsored && !b.isFeatured) return null;
  return (
    <span className={`pointer-events-none rounded-full px-2 py-0.5 text-2xs font-bold ${b.isSponsored ? "bg-ink-100 text-ink-800" : "bg-navy text-white"} ${className ?? ""}`}>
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
