import Link from "next/link";
import { redirect } from "next/navigation";
import { FileSignature } from "lucide-react";
import { CreateAgreementForm } from "@/components/agreements/admin/CreateAgreementForm";
import { formatIsraelDate } from "@/components/agreements/AgreementDocument";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { listAgreements } from "@/lib/agreements/repo";
import { ROLE_LABEL, STATUS_LABEL, type SignerRole } from "@/lib/agreements/template";

export const metadata = { title: "הסכמים וחתימות", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AgreementsAdminPage() {
  if (!(await getAgreementAdmin())) redirect("/403");
  let rows: Awaited<ReturnType<typeof listAgreements>> = [];
  let loadError = "";
  try {
    rows = await listAgreements();
  } catch (e) {
    loadError = e instanceof Error ? e.message : "טעינה נכשלה";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <FileSignature className="h-6 w-6 text-brand-700" aria-hidden="true" /> הסכמים וחתימות
        </h1>
        <p className="mt-1 text-ink-600">יצירת קישור חתימה אישי, מעקב אחרי חתימות, חתימת ספק השירות והורדת העותק הסופי.</p>
      </header>

      <section className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="new-agr">
        <h2 id="new-agr" className="mb-4 text-lg font-bold text-ink-900">הסכם חדש — RIMOV Technologies × Rentus</h2>
        <CreateAgreementForm />
      </section>

      <section aria-labelledby="list-agr" className="space-y-3">
        <h2 id="list-agr" className="text-lg font-bold text-ink-900">הסכמים</h2>
        {loadError && (
          <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-danger-700">
            לא ניתן לטעון הסכמים: {loadError}. ודאו שמיגרציה 0023_agreements.sql הורצה.
          </p>
        )}
        {!loadError && rows.length === 0 && <p className="text-ink-600">עוד אין הסכמים.</p>}
        <ul className="space-y-3">
          {rows.map((r) => {
            const signers = (r.agreement_signers ?? []) as { role: SignerRole; signed_at: string | null; invite_email: string | null }[];
            const required = signers.filter((s) => s.role !== "guardian" || r.requires_guardian);
            return (
              <li key={r.id}>
                <Link href={`/admin/agreements/${r.id}`} className="block rounded-xl border border-ink-200 bg-white p-4 shadow-sm hover:border-brand-300">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-ink-900">{r.title} · גרסה {r.version}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${r.status === "completed" ? "bg-success-50 text-success-700" : r.status === "pending" ? "bg-warning-50 text-warning-700" : "bg-ink-100 text-ink-600"}`}>
                      {STATUS_LABEL[r.status] ?? r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink-600">נוצר {formatIsraelDate(r.created_at, true)}</p>
                  <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                    {required.map((s) => (
                      <li key={s.role} className={`rounded-md px-2 py-1 ${s.signed_at ? "bg-success-50 text-success-700" : "bg-ink-100 text-ink-600"}`}>
                        {ROLE_LABEL[s.role]}: {s.signed_at ? "חתם ✓" : "טרם חתם"}
                      </li>
                    ))}
                  </ul>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
