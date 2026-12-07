import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { AdRequestForm } from "@/components/ads/AdRequestForm";
import { getBrandSettings } from "@/lib/repo/branding";
import { InteriorHero } from "@/components/layout/InteriorHero";

export const metadata: Metadata = { title: "פרסום באתר", alternates: { canonical: "/advertise" } };

export default async function AdvertisePage() {
  const brand = await getBrandSettings();

  return (
    <div className="bg-white pb-20">
      <InteriorHero eyebrow="חשיפה לקהל שכבר מחפש" title={`פרסום ב-${brand.name}`} description="מיקומי פרסום ממוקדים בתוך פורטל ההשכרות — בלי לפגוע בחוויית החיפוש." compact />
      <div className="mx-auto -mt-5 max-w-2xl px-4 sm:px-6">
      <div className="relative surface-card p-6 text-center sm:p-10">
      <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-accent-50 text-[var(--accent-strong)] ring-1 ring-accent-200"><Megaphone className="h-7 w-7" aria-hidden="true" /></span>
      <p className="mb-7 text-base leading-relaxed text-ink-600 sm:text-lg">
        באנרים ומודעות מוצגות לגולשים שכבר מחפשים בדיוק את מה שאתם מציעים —
        לצד תוצאות החיפוש ובעמוד הבית. השטח הפרסומי מנוהל ידנית, כדי לשמור על איכות הפרסום שמוצג.
      </p>
      <div className="text-start"><AdRequestForm initiallyOpen /></div>
      </div>
      </div>
    </div>
  );
}
