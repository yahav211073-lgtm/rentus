import { getContactDetails } from "@/lib/repo/settings";
import { OPERATOR } from "@/lib/legal";
import { LegalLink } from "@/components/legal/LegalPage";

/** מי מפעיל את האתר ואיך פונים אליו. */
export async function OperatorDetails({ subject }: { subject: string }) {
  const contact = await getContactDetails();
  return (
    <address className="surface-card space-y-1 p-5 not-italic">
      <p className="font-bold text-ink-900">{OPERATOR.name}, ח.פ. {OPERATOR.companyId}</p>
      {contact.address && <p>{contact.address}</p>}
      {contact.phone && <p>טלפון: <a href={`tel:${contact.phone}`} dir="ltr" className="font-bold text-brand-700 underline underline-offset-2">{contact.phone}</a></p>}
      {contact.email && <p>מייל: <a href={`mailto:${contact.email}`} className="font-bold text-brand-700 underline underline-offset-2">{contact.email}</a></p>}
      <p>או דרך <LegalLink href={`/contact?subject=${subject}`}>טופס יצירת הקשר</LegalLink>.</p>
    </address>
  );
}
