import Link from "next/link";
import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/icons";
import { CompanyFlag, CompanyImage, CompanyMeta } from "@/components/company/CompanyCard";
import { SaveButton } from "@/components/favorites/SaveButton";
import { toWhatsAppNumber } from "@/lib/utils";
import type { BusinessCard } from "@/types/domain";

/**
 * כרטיס רשימה: תמונה בצד ימין, פרטים במרכז, ופעולות חיוג/וואטסאפ.
 * משמש ב"כל החברות", בתוצאות החיפוש, בעמודי קטגוריה ובמועדפים.
 * ניווט, אתר ורשתות חברתיות נמצאים בפרופיל החברה.
 */
export function CompanyListCard({ business: b }: { business: BusinessCard }) {
  return (
    <article
      data-business-id={b.id}
      className="group relative flex h-full min-h-[8.25rem] overflow-hidden rounded-[var(--radius-card)] bg-white p-2 shadow-[var(--shadow-card)] transition-shadow duration-300 lg:hover:shadow-[var(--shadow-card-hover)]"
    >
      <CompanyImage business={b} sizes="(max-width: 640px) 112px, 150px" className="w-[6.75rem] rounded-xl sm:w-36" />

      <div className="flex min-w-0 flex-1 flex-col ps-3">
        <div className="flex items-start">
          <div className="min-w-0 flex-1 pt-1">
            <h3 className="line-clamp-1 text-[0.96875rem] leading-snug text-ink-900">
              <Link href={`/business/${b.slug}`} className="after:absolute after:inset-0 after:content-['']">
                {b.name}
              </Link>
            </h3>
            <p className="mt-0.5 line-clamp-1 text-[0.8125rem] text-ink-600">{b.primaryCategory?.name ?? b.tagline}</p>
          </div>
          <SaveButton businessId={b.id} name={b.name} className="-me-1 -mt-1" />
        </div>

        <CompanyMeta business={b} className="pe-2" />

        <div className="mt-auto flex items-center gap-2">
          <CompanyFlag business={b} className="bg-ink-100 text-ink-700" />
          <div className="ms-auto flex gap-1.5">
            {b.whatsapp && (
              <a
                href={`https://wa.me/${toWhatsAppNumber(b.whatsapp)}`}
                target="_blank" rel="noopener noreferrer"
                aria-label={`וואטסאפ אל ${b.name}`}
                className="relative z-10 grid h-11 w-11 place-items-center rounded-full bg-success-50 text-success-700 transition-transform active:scale-95"
              >
                <WhatsAppIcon className="h-5 w-5" />
              </a>
            )}
            {b.phone && (
              <a
                href={`tel:${b.phone}`}
                aria-label={`חיוג אל ${b.name}`}
                className="relative z-10 inline-flex h-11 items-center gap-1.5 rounded-full bg-accent-50 px-3.5 text-[0.8125rem] font-bold text-accent-700 transition-transform active:scale-95"
              >
                <Phone className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                חיוג
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
