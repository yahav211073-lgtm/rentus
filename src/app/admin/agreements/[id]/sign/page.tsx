import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { SignatureFlow } from "@/components/agreements/SignatureFlow";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { toDocSigners } from "@/lib/agreements/pdf";
import { getAgreement, loadSignatureImages } from "@/lib/agreements/repo";

export const metadata = { title: "חתימת ספק השירות", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** ינאי חותם מתוך החשבון שלו — אותו תהליך בדיוק כמו גלעד, בלי קישור. */
export default async function ProviderSignPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAgreementAdmin();
  if (!user) redirect("/403");
  const { id } = await params;
  const bundle = await getAgreement(id);
  if (!bundle) notFound();
  const { agreement, signers } = bundle;
  const provider = signers.find((s) => s.role === "provider");
  if (!provider || provider.signed_at || agreement.status !== "pending") redirect(`/admin/agreements/${id}`);
  const images = await loadSignatureImages(signers);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/admin/agreements/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        <ArrowRight className="h-4 w-4" aria-hidden="true" /> חזרה להסכם
      </Link>
      <h1 className="text-2xl font-bold text-ink-900">חתימת ספק השירות</h1>
      <SignatureFlow
        role="provider"
        content={agreement.content}
        otherSigners={toDocSigners(agreement, signers, images).filter((s) => s.role !== "provider")}
        requiresGuardian={agreement.requires_guardian}
        expectedHash={agreement.content_hash}
        endpoint={`/api/admin/agreements/${id}/sign`}
        defaults={{ fullName: user.fullName ?? "ינאי מזרחי", company: "RIMOV Technologies", contactEmail: user.email ?? "" }}
        companyRequired
        downloadUrl={`/api/admin/agreements/${id}/pdf`}
        agreementId={agreement.id}
        version={agreement.version}
      />
    </div>
  );
}
