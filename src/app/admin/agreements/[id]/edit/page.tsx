import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { EditAgreementForm } from "@/components/agreements/admin/EditAgreementForm";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { getAgreement, invitesOf } from "@/lib/agreements/repo";

export const metadata = { title: "עריכת הסכם", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EditAgreementPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAgreementAdmin())) redirect("/403");
  const { id } = await params;
  const bundle = await getAgreement(id);
  if (!bundle) notFound();
  const { agreement, signers } = bundle;
  if (agreement.status === "superseded" || agreement.status === "cancelled") redirect(`/admin/agreements/${id}`);
  const invites = invitesOf(signers);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/admin/agreements/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        <ArrowRight className="h-4 w-4" aria-hidden="true" /> חזרה להסכם
      </Link>
      <h1 className="text-2xl font-bold text-ink-900">עריכת הסכם · גרסה {agreement.version}</h1>
      <EditAgreementForm
        agreementId={id}
        content={agreement.content}
        clientEmail={invites.client ?? ""}
        guardianEmail={invites.guardian ?? ""}
        requiresGuardian={agreement.requires_guardian}
        hasSignatures={signers.some((s) => s.signed_at)}
      />
    </div>
  );
}
