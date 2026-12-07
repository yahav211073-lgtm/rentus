"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, FileSignature, Loader2 } from "lucide-react";
import { AgreementDocument, type DocSigner } from "./AgreementDocument";
import { DownloadShare } from "./DownloadShare";
import { SignaturePad } from "./SignaturePad";
import { pdfFileName, type AgreementContent, type SignerRole } from "@/lib/agreements/template";

/**
 * תהליך החתימה בצד הלקוח: פרטים ← תצוגה מקדימה + אישור + חתימה ← סיום.
 *
 * הגנה מכפילות בשתי שכבות: כאן הכפתור ננעל מרגע הלחיצה (ref, לא רק
 * state — state מתעדכן רק ברינדור הבא, ולחיצה כפולה מהירה עוברת לפניו);
 * ובשרת, החתימה נרשמת רק אם signed_at עדיין ריק.
 */

interface Props {
  role: SignerRole;
  content: AgreementContent;
  /** חותמים אחרים כפי שהם כרגע (חתמו / לא חתמו) */
  otherSigners: DocSigner[];
  requiresGuardian: boolean;
  expectedHash: string;
  endpoint: string;
  extraBody?: Record<string, string>;
  defaults: { fullName?: string; company?: string; contactEmail?: string };
  companyRequired: boolean;
  /** מוצג למידע: לאן נשלחה ההזמנה. נפרד מהמייל שהחותם ממלא. */
  inviteEmail?: string | null;
  downloadUrl: string;
  agreementId: string;
  version: number;
}

type Step = "form" | "preview" | "done";

const inputCls =
  "block h-12 w-full rounded-md border border-ink-300 bg-white px-3.5 text-base text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export function SignatureFlow(props: Props) {
  const router = useRouter();
  const ids = { name: useId(), company: useId(), email: useId(), agree: useId(), sigHelp: useId(), err: useId() };
  const [step, setStep] = useState<Step>("form");
  const [fullName, setFullName] = useState(props.defaults.fullName ?? "");
  const [company, setCompany] = useState(props.defaults.company ?? "");
  const [contactEmail, setContactEmail] = useState(props.defaults.contactEmail ?? "");
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ completed: boolean; pdfReady: boolean; alreadySigned?: boolean } | null>(null);
  const lock = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const onSignature = useCallback((d: string | null) => setSignature(d), []);

  const companyLabel = props.role === "guardian" ? "קרבה לספק השירות (לא חובה)" : "שם עסק או חברה";

  const scrollTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  function validateDetails(): string | null {
    if (fullName.trim().length < 2) return "נא למלא שם מלא.";
    if (props.companyRequired && company.trim().length < 2) return "נא למלא שם עסק או חברה.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) return "נא למלא כתובת מייל תקינה.";
    return null;
  }

  function toPreview(e: React.FormEvent) {
    e.preventDefault();
    const msg = validateDetails();
    setError(msg ?? "");
    if (!msg) {
      setStep("preview");
      scrollTop();
    }
  }

  async function submit() {
    if (lock.current) return;
    const msg = validateDetails() ?? (!agreed ? "יש לסמן שקראת את ההסכם ואת/ה מאשר/ת אותו." : !signature ? "נא לחתום בשדה החתימה." : null);
    if (msg) {
      setError(msg);
      return;
    }
    lock.current = true;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(props.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...props.extraBody,
          fullName: fullName.trim(),
          company: company.trim(),
          contactEmail: contactEmail.trim(),
          signature,
          expectedHash: props.expectedHash,
          agreed: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "החתימה נכשלה. נסו שוב.");
        lock.current = false;
        return;
      }
      setResult({ completed: Boolean(data.completed), pdfReady: Boolean(data.pdfReady), alreadySigned: data.alreadySigned });
      setStep("done");
      scrollTop();
      router.refresh();
    } catch {
      setError("אין חיבור לשרת. בדקו את החיבור ונסו שוב — החתימה לא תירשם פעמיים.");
      lock.current = false;
    } finally {
      setSubmitting(false);
    }
  }

  const previewSigners: DocSigner[] = [
    ...props.otherSigners.filter((s) => s.role !== props.role),
    {
      role: props.role,
      required: true,
      fullName: fullName.trim(),
      company: company.trim() || null,
      contactEmail: contactEmail.trim(),
      signature,
      draft: true,
    },
  ];

  if (step === "done" && result) {
    return (
      <div ref={topRef} className="scroll-mt-[calc(var(--spacing-header)+1rem)] rounded-xl border border-success-500/40 bg-success-50 p-5 sm:p-7" role="status">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-success-700" aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-ink-900">{result.alreadySigned ? "ההסכם כבר נחתם" : "החתימה נקלטה. תודה!"}</h2>
            {result.completed ? (
              <p className="text-ink-700">כל החתימות הנדרשות התקבלו וההסכם הושלם.</p>
            ) : (
              <p className="text-ink-700">
                ההסכם ממתין לחתימות נוספות. לאחר שכל הצדדים יחתמו, העותק הסופי יהיה זמין להורדה באותו קישור.
              </p>
            )}
            {result.completed && result.pdfReady && (
              <DownloadShare url={props.downloadUrl} fileName={pdfFileName({ version: props.version, id: props.agreementId })} />
            )}
            {result.completed && !result.pdfReady && (
              <p className="text-sm text-ink-600">העותק הסופי בהפקה. רעננו את הדף בעוד רגע כדי להוריד אותו.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-[calc(var(--spacing-header)+1rem)]">
      <ol className="mb-5 flex gap-2 text-sm" aria-label="שלבי החתימה">
        {(["form", "preview"] as const).map((s, i) => (
          <li
            key={s}
            aria-current={step === s ? "step" : undefined}
            className={`flex-1 rounded-md border px-3 py-2 text-center font-semibold ${step === s ? "border-brand-700 bg-brand-50 text-brand-800" : "border-ink-200 text-ink-500"}`}
          >
            {i + 1}. {s === "form" ? "פרטים" : "תצוגה מקדימה וחתימה"}
          </li>
        ))}
      </ol>

      {step === "form" && (
        <section aria-label="נוסח ההסכם" className="mb-5 rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-8">
          <AgreementDocument
            content={props.content}
            signers={props.otherSigners}
            version={props.version}
            agreementId={props.agreementId}
            contentHash={props.expectedHash}
          />
        </section>
      )}

      {step === "form" && (
        <form onSubmit={toPreview} noValidate className="space-y-4 rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-xl font-bold text-ink-900">הפרטים שלך</h2>
          {props.inviteEmail && (
            <p className="rounded-md bg-ink-50 px-3 py-2 text-sm text-ink-600">
              ההזמנה נשלחה אל <span dir="ltr" className="font-semibold">{props.inviteEmail}</span>. אפשר למלא כאן מייל אחר ליצירת קשר — שתי הכתובות נשמרות בנפרד.
            </p>
          )}
          <div>
            <label htmlFor={ids.name} className="mb-1.5 block font-semibold text-ink-800">שם מלא <span aria-hidden="true">*</span></label>
            <input id={ids.name} className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required aria-required="true" maxLength={120} />
          </div>
          <div>
            <label htmlFor={ids.company} className="mb-1.5 block font-semibold text-ink-800">
              {companyLabel} {props.companyRequired && <span aria-hidden="true">*</span>}
            </label>
            <input id={ids.company} className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" required={props.companyRequired} aria-required={props.companyRequired} maxLength={160} />
          </div>
          <div>
            <label htmlFor={ids.email} className="mb-1.5 block font-semibold text-ink-800">מייל <span aria-hidden="true">*</span></label>
            <input id={ids.email} type="email" inputMode="email" dir="ltr" className={`${inputCls} text-left`} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} autoComplete="email" required aria-required="true" maxLength={254} />
          </div>
          {error && <p id={ids.err} role="alert" className="rounded-md bg-danger-50 px-3 py-2 font-semibold text-danger-700">{error}</p>}
          <button type="submit" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-6 font-bold text-white hover:bg-brand-700 sm:w-auto">
            המשך לתצוגה מקדימה
          </button>
        </form>
      )}

      {step === "preview" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-8">
            <p className="mb-4 rounded-md bg-warning-50 px-3 py-2 text-sm font-semibold text-warning-700">
              תצוגה מקדימה — כך ייראה ההסכם עם הפרטים שמילאת. החתימה תופיע במסמך אחרי שתחתמו למטה.
            </p>
            <AgreementDocument
              content={props.content}
              signers={previewSigners.map((s) => (s.role === "guardian" ? { ...s, required: s.role === props.role || props.requiresGuardian } : s))}
              version={props.version}
              agreementId={props.agreementId}
              contentHash={props.expectedHash}
            />
          </div>

          <div className="space-y-4 rounded-xl border border-ink-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-xl font-bold text-ink-900">אישור וחתימה</h2>
            <label htmlFor={ids.agree} className="flex cursor-pointer items-start gap-3 rounded-md border border-ink-200 p-3">
              <input id={ids.agree} type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-brand-800" />
              <span className="text-ink-800">
                קראתי את ההסכם במלואו, כולל טבלת השירותים והתמחור, ואני מאשר/ת את תנאיו ואת הפרטים שמילאתי.
              </span>
            </label>
            <div>
              <p className="mb-1.5 font-semibold text-ink-800">חתימה <span aria-hidden="true">*</span></p>
              <p id={ids.sigHelp} className="mb-2 text-sm text-ink-600">ציירו את החתימה באצבע או בעכבר. אפשר גם ליצור חתימה מהשם המלא.</p>
              <SignaturePad onChange={onSignature} nameForTyped={fullName} describedBy={ids.sigHelp} disabled={submitting} />
            </div>
            {error && <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 font-semibold text-danger-700">{error}</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => { setStep("form"); setError(""); scrollTop(); }}
                disabled={submitting}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-ink-300 bg-white px-5 font-semibold text-ink-700 hover:border-brand-300 disabled:opacity-50"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" /> חזרה לעריכת הפרטים
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={submitting}
                aria-busy={submitting}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent-strong)] px-6 font-bold text-white hover:bg-[var(--accent-stronger)] disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <FileSignature className="h-5 w-5" aria-hidden="true" />}
                {submitting ? "שומר חתימה…" : "אישור וחתימה על ההסכם"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
