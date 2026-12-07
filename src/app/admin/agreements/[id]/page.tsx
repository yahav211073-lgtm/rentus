import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, FileSignature, Pencil, XCircle } from "lucide-react";
import { AgreementDocument, formatIsraelDate } from "@/components/agreements/AgreementDocument";
import { PdfActions } from "@/components/agreements/admin/PdfActions";
import { RegenerateLink } from "@/components/agreements/admin/RegenerateLink";
import { cancelAgreementAction } from "../actions";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { toDocSigners } from "@/lib/agreements/pdf";
import { getAgreement, getVersions, isTokenExpired, loadSignatureImages } from "@/lib/agreements/repo";
import { EVENT_LABEL, ROLE_LABEL, SIGNER_ORDER, STATUS_LABEL, pdfFileName } from "@/lib/agreements/template";

export const metadata = { title: "הסכם", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AgreementAdminDetail({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAgreementAdmin())) redirect("/403");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const bundle = await getAgreement(id);
  if (!bundle) notFound();
  const { agreement, signers, events } = bundle;
  const [images, versions] = await Promise.all([loadSignatureImages(signers), getVersions(agreement.group_id)]);
  const provider = signers.find((s) => s.role === "provider");
  const isCurrent = agreement.status === "pending" || agreement.status === "completed";
  const sorted = SIGNER_ORDER.map((r) => signers.find((s) => s.role === r)).filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <div className="space-y-6">
      <Link href="/admin/agreements" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        <ArrowRight className="h-4 w-4" aria-hidden="true" /> כל ההסכמים
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-ink-900">{agreement.title}</h1>
        <p className="text-ink-700">
          גרסה {agreement.version} · <strong>{STATUS_LABEL[agreement.status]}</strong>
          {agreement.completed_at && <> · הושלם {formatIsraelDate(agreement.completed_at, true)}</>}
        </p>
        <p className="text-xs text-ink-500">
          מזהה הסכם: <span dir="ltr">{agreement.id}</span> · טביעת נוסח (SHA-256): <span dir="ltr" className="break-all">{agreement.content_hash}</span>
        </p>
        {agreement.status === "superseded" && agreement.superseded_by && (
          <p className="rounded-md bg-warning-50 px-3 py-2 text-warning-700">
            גרסה זו הוחלפה. <Link href={`/admin/agreements/${agreement.superseded_by}`} className="font-semibold underline">לגרסה החדשה</Link>
          </p>
        )}
      </header>

      <section className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="final-copy">
        <h2 id="final-copy" className="mb-3 text-lg font-bold text-ink-900">עותק סופי</h2>
        {agreement.status === "completed" || agreement.pdf_status === "ready" ? (
          <>
            <PdfActions agreementId={agreement.id} status={agreement.pdf_status} error={agreement.pdf_error} fileName={pdfFileName(agreement)} />
            {agreement.pdf_sha256 && <p className="mt-2 text-xs text-ink-500">SHA-256 של הקובץ: <span dir="ltr" className="break-all">{agreement.pdf_sha256}</span></p>}
            <p className="mt-3 rounded-md bg-ink-50 px-3 py-2 text-sm text-ink-700">
              „שליחה” פותחת את תפריט השיתוף של הטלפון עם הקובץ מצורף (וואטסאפ / מייל). גלעד יכול גם להוריד או לשלוח את אותו עותק בדיוק מהקישור האישי שבו חתם.
            </p>
          </>
        ) : (
          <p className="text-ink-600">העותק יופק אוטומטית בשרת מיד אחרי שכל החתימות הנדרשות יתקבלו.</p>
        )}
      </section>

      <section className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="signers">
        <h2 id="signers" className="mb-3 text-lg font-bold text-ink-900">חותמים</h2>
        <ul className="space-y-4">
          {sorted.map((s) => {
            const required = s.role !== "guardian" || agreement.requires_guardian;
            return (
              <li key={s.id} className="rounded-lg border border-ink-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-ink-900">{ROLE_LABEL[s.role]}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${!required ? "bg-ink-100 text-ink-500" : s.signed_at ? "bg-success-50 text-success-700" : "bg-warning-50 text-warning-700"}`}>
                    {!required ? "לא נדרש" : s.signed_at ? `חתם ${formatIsraelDate(s.signed_at, true)}` : "טרם חתם"}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {s.invite_email && (<><dt className="text-ink-500">מייל ההזמנה</dt><dd dir="ltr" className="text-right break-all">{s.invite_email}</dd></>)}
                  {s.signed_at && (
                    <>
                      <dt className="text-ink-500">שם מלא</dt><dd className="font-semibold">{s.full_name}</dd>
                      <dt className="text-ink-500">{s.role === "guardian" ? "קרבה" : "עסק / חברה"}</dt><dd className="font-semibold">{s.company || "—"}</dd>
                      <dt className="text-ink-500">מייל שמולא</dt><dd dir="ltr" className="text-right font-semibold break-all">{s.contact_email}</dd>
                      <dt className="text-ink-500">חתם על</dt><dd>גרסה {s.signed_version} · <span dir="ltr" className="break-all text-xs">{s.signed_content_hash?.slice(0, 16)}…</span>{s.signed_content_hash === agreement.content_hash ? " ✓ תואם לנוסח" : " ✗ לא תואם"}</dd>
                      {s.signer_ip && (<><dt className="text-ink-500">IP</dt><dd dir="ltr" className="text-right">{s.signer_ip}</dd></>)}
                    </>
                  )}
                  {!s.signed_at && s.first_viewed_at && (<><dt className="text-ink-500">נפתח</dt><dd>{formatIsraelDate(s.first_viewed_at, true)}</dd></>)}
                  {!s.signed_at && s.token_expires_at && (<><dt className="text-ink-500">תוקף הקישור</dt><dd>{formatIsraelDate(s.token_expires_at, true)}{isTokenExpired(s) ? " (פג)" : ""}</dd></>)}
                </dl>
                {s.signed_at && images[s.role] && (
                  // eslint-disable-next-line @next/next/no-img-element -- חתימה פרטית כ-data URL
                  <img src={images[s.role]} alt={`חתימת ${ROLE_LABEL[s.role]}`} className="mt-3 h-20 w-auto rounded-md border border-ink-200 bg-white" />
                )}
                {agreement.status === "pending" && required && !s.signed_at && s.role !== "provider" && (
                  <div className="mt-3"><RegenerateLink signerId={s.id} role={s.role as "client" | "guardian"} /></div>
                )}
              </li>
            );
          })}
        </ul>
        {agreement.status === "pending" && provider && !provider.signed_at && (
          <Link href={`/admin/agreements/${agreement.id}/sign`} className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--accent-strong)] px-5 font-bold text-white hover:bg-[var(--accent-stronger)]">
            <FileSignature className="h-5 w-5" aria-hidden="true" /> לחתימה שלי כספק השירות
          </Link>
        )}
      </section>

      {isCurrent && (
        <section className="flex flex-wrap gap-2">
          <Link href={`/admin/agreements/${agreement.id}/edit`} className="inline-flex h-11 items-center gap-2 rounded-md border border-ink-300 bg-white px-4 font-semibold text-ink-700 hover:border-brand-300">
            <Pencil className="h-4 w-4" aria-hidden="true" /> עריכת נוסח / טבלה / חותמים
          </Link>
          {agreement.status === "pending" && (
            <form action={cancelAgreementAction}>
              <input type="hidden" name="agreementId" value={agreement.id} />
              <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-md border border-danger-500/40 bg-white px-4 font-semibold text-danger-700 hover:bg-danger-50">
                <XCircle className="h-4 w-4" aria-hidden="true" /> ביטול ההסכם
              </button>
            </form>
          )}
        </section>
      )}

      <section className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-8" aria-labelledby="doc">
        <h2 id="doc" className="mb-4 text-lg font-bold text-ink-900">הנוסח בגרסה זו</h2>
        <AgreementDocument
          content={agreement.content}
          signers={toDocSigners(agreement, signers, images)}
          signingDate={agreement.completed_at}
          version={agreement.version}
          agreementId={agreement.id}
          contentHash={agreement.content_hash}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="mb-3 text-lg font-bold text-ink-900">יומן אירועים</h2>
          <ol className="space-y-2 text-sm">
            {events.map((e) => (
              <li key={e.id} className="border-b border-ink-100 pb-2">
                <span className="font-semibold text-ink-800">{EVENT_LABEL[e.type] ?? e.type}</span>
                {e.signer_role && <> · {ROLE_LABEL[e.signer_role as keyof typeof ROLE_LABEL] ?? e.signer_role}</>}
                <span className="block text-ink-500">{formatIsraelDate(e.created_at, true)} · גרסה {e.version}{e.actor ? <> · <span dir="ltr">{e.actor}</span></> : null}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="mb-3 text-lg font-bold text-ink-900">גרסאות</h2>
          <ul className="space-y-2 text-sm">
            {versions.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/agreements/${v.id}`} className={`font-semibold ${v.id === agreement.id ? "text-ink-900" : "text-brand-700 underline"}`}>
                  גרסה {v.version}
                </Link>{" "}
                · {STATUS_LABEL[v.status]} · {formatIsraelDate(v.created_at, true)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
