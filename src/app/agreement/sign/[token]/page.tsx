import type { Metadata } from "next";
import { AlertTriangle, Clock, FileCheck2 } from "lucide-react";
import { DownloadShare } from "@/components/agreements/DownloadShare";
import { SignatureFlow } from "@/components/agreements/SignatureFlow";
import { formatIsraelDate } from "@/components/agreements/AgreementDocument";
import { toDocSigners } from "@/lib/agreements/pdf";
import { findSignerByToken, isTokenExpired, loadSignatureImages, markViewed } from "@/lib/agreements/repo";
import { ROLE_LABEL, pdfFileName } from "@/lib/agreements/template";

/**
 * עמוד החתימה האישי. פרטי — noindex, בלי referrer (הטוקן בכתובת לא
 * ידלוף לאתר חיצוני דרך קישור), ולא מופיע ב-sitemap.
 */
export const metadata: Metadata = {
  title: "חתימה על הסכם",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function Notice({ icon: Icon, title, children, tone = "info" }: { icon: typeof Clock; title: string; children?: React.ReactNode; tone?: "info" | "warn" | "ok" }) {
  const toneCls = tone === "warn" ? "border-warning-500/40 bg-warning-50" : tone === "ok" ? "border-success-500/40 bg-success-50" : "border-ink-200 bg-white";
  return (
    <div className={`rounded-xl border p-5 sm:p-7 ${toneCls}`}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-7 w-7 shrink-0 text-ink-700" aria-hidden="true" />
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-ink-900">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

export default async function SignAgreementPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findSignerByToken(token).catch(() => null);

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
      {await body()}
    </div>
  );

  async function body() {
    if (!found || found.signer.role === "provider") {
      return (
        <Notice icon={AlertTriangle} title="הקישור אינו תקף" tone="warn">
          <p className="text-ink-700">ייתכן שהקישור הוחלף בקישור חדש. פנו לינאי מזרחי לקבלת קישור עדכני.</p>
        </Notice>
      );
    }
    const { agreement, signer, signers } = found;
    const downloadUrl = `/agreement/sign/${token}/pdf`;

    if (agreement.status === "superseded" || agreement.status === "cancelled") {
      return (
        <Notice icon={AlertTriangle} title={agreement.status === "superseded" ? "ההסכם עודכן לגרסה חדשה" : "ההסכם בוטל"} tone="warn">
          <p className="text-ink-700">
            {agreement.status === "superseded"
              ? "הנוסח או פרטי החותמים שונו אחרי שנפתח הקישור, ולכן נדרשת חתימה מחדש על הגרסה החדשה. קישור חדש יישלח אליך בנפרד."
              : "ההסכם הזה כבר לא פתוח לחתימה."}
          </p>
        </Notice>
      );
    }

    if (signer.signed_at) {
      if (agreement.status === "completed") {
        return (
          <Notice icon={FileCheck2} title="ההסכם הושלם ונחתם על ידי כל הצדדים" tone="ok">
            <p className="text-ink-700">חתמת ב-{formatIsraelDate(signer.signed_at, true)} על גרסה {signer.signed_version}.</p>
            {agreement.pdf_status === "ready" ? (
              <DownloadShare url={downloadUrl} fileName={pdfFileName(agreement)} />
            ) : (
              <p className="text-sm text-ink-600">העותק הסופי בהפקה. נסו לרענן בעוד דקה.</p>
            )}
          </Notice>
        );
      }
      return (
        <Notice icon={Clock} title="החתימה שלך נקלטה">
          <p className="text-ink-700">
            חתמת ב-{formatIsraelDate(signer.signed_at, true)}. ההסכם ממתין לחתימות נוספות. כשכל הצדדים יחתמו, העותק הסופי יהיה זמין להורדה בקישור הזה.
          </p>
        </Notice>
      );
    }

    if (signer.role === "guardian" && !agreement.requires_guardian) {
      return <Notice icon={AlertTriangle} title="חתימה זו אינה נדרשת" tone="warn" />;
    }

    if (isTokenExpired(signer)) {
      return (
        <Notice icon={Clock} title="תוקף הקישור פג" tone="warn">
          <p className="text-ink-700">פנו לינאי מזרחי לקבלת קישור חדש לחתימה.</p>
        </Notice>
      );
    }

    await markViewed(agreement, signer);
    const images = await loadSignatureImages(signers);
    const others = toDocSigners(agreement, signers, images).filter((s) => s.role !== signer.role);

    return (
      <>
        <header className="mb-5">
          <p className="text-sm font-semibold text-brand-700">חתימה דיגיטלית · {ROLE_LABEL[signer.role]}</p>
          <h1 className="mt-1 text-2xl font-bold text-ink-900">{agreement.content.docTitle}</h1>
          <p className="mt-1 text-ink-600">
            קראו את ההסכם, מלאו את הפרטים, בדקו את התצוגה המקדימה וחתמו. הקישור בתוקף עד {formatIsraelDate(signer.token_expires_at, true)}.
          </p>
        </header>
        <SignatureFlow
          role={signer.role}
          content={agreement.content}
          otherSigners={others}
          requiresGuardian={agreement.requires_guardian}
          expectedHash={agreement.content_hash}
          endpoint="/api/agreements/sign"
          extraBody={{ token }}
          defaults={{}}
          companyRequired={signer.role === "client"}
          inviteEmail={signer.invite_email}
          downloadUrl={downloadUrl}
          agreementId={agreement.id}
          version={agreement.version}
        />
      </>
    );
  }
}
