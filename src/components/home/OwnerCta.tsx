import { ButtonLink } from "@/components/ui/Button";

/** הצטרפות לבעלי חברות. בסוף עמוד הבית — אחרי שהגולש קיבל את שלו. */
export function OwnerCta() {
  return (
    <section
      aria-labelledby="owner-cta"
      className="flex flex-col gap-4 rounded-[var(--radius-banner)] bg-navy px-5 py-6 text-white sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-9"
    >
      <div>
        <h2 id="owner-cta" className="text-[1.375rem] leading-tight text-white lg:text-3xl">יש לכם חברה להשכרה?</h2>
        <p className="mt-1.5 text-sm text-white/80 lg:text-base">רישום פרופיל בסיסי חינם — הלקוחות כבר מחפשים אתכם.</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ButtonLink href="/business/register" variant="accent" size="lg">הצטרפות לחברות</ButtonLink>
        <ButtonLink href="/pricing" variant="ghost" size="lg" className="px-4 text-white hover:bg-white/10 hover:text-white">מסלולים</ButtonLink>
      </div>
    </section>
  );
}
