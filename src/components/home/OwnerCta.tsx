import { ButtonLink } from "@/components/ui/Button";

/** הצטרפות לבעלי חברות. בסוף עמוד הבית — אחרי שהגולש קיבל את שלו. */
export function OwnerCta() {
  return (
    <section
      aria-labelledby="owner-cta"
      className="flex flex-col gap-4 rounded-[var(--radius-banner)] bg-white px-5 py-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-9"
    >
      <div>
        <h2 id="owner-cta" className="text-[1.375rem] leading-tight text-ink-900 lg:text-3xl">יש לכם חברה להשכרה?</h2>
        <p className="mt-1.5 text-sm text-ink-600 lg:text-base">רישום פרופיל בסיסי הוא חינם, וגולשים יכולים לפנות אליכם ישירות.</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ButtonLink href="/business/register" variant="accent" size="lg">הצטרפות לחברות</ButtonLink>
        <ButtonLink href="/pricing" variant="ghost" size="lg" className="px-4">מסלולים</ButtonLink>
      </div>
    </section>
  );
}
