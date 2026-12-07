import { RIMOV_LOGO_DATA_URL } from "@/lib/agreements/logo";
import { SIGNER_ORDER, type AgreementContent, type SignerRole } from "@/lib/agreements/template";
import { AGREEMENT_CSS } from "./agreement-css";

/**
 * המסמך עצמו — רכיב טהור, בלי state ובלי hooks.
 *
 * אותו רכיב מרנדר את ההסכם בעמוד החתימה, בתצוגה המקדימה, במסך הניהול
 * ובקובץ ה-PDF (דרך renderToStaticMarkup בשרת). כך מה שהחותם קורא ומה
 * שנשמר בעותק הסופי הם אותו מסמך בדיוק, ולא שני מימושים שעלולים לסטות.
 *
 * הסדר כמו במקור, עם שינוי אחד מכוון: טבלת "שירותים ותמחור" מופיעה
 * אחרי החתימות, כטבלה האחרונה במסמך.
 */

export interface DocSigner {
  role: SignerRole;
  required: boolean;
  fullName?: string | null;
  company?: string | null;
  contactEmail?: string | null;
  signedAt?: string | null;
  signature?: string | null;
  /** פרטים שהחותם מילא אבל עוד לא אישר (תצוגה מקדימה) */
  draft?: boolean;
}

interface Props {
  content: AgreementContent;
  signers: DocSigner[];
  /** תאריך החתימה המופיע בפרטי ההתקשרות — מולא רק כשההסכם הושלם */
  signingDate?: string | null;
  version?: number;
  agreementId?: string;
  contentHash?: string;
  /** להכליל את ה-CSS בתוך המסמך (PDF / עמוד עצמאי) */
  withStyles?: boolean;
}

export function formatIsraelDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("he-IL", {
    timeZone: "Asia/Jerusalem",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

function Blank() {
  return <span className="agr-blank" aria-label="ריק">&nbsp;</span>;
}

export function AgreementDocument({
  content,
  signers,
  signingDate,
  version,
  agreementId,
  contentHash,
  withStyles = true,
}: Props) {
  const byRole = new Map(signers.map((s) => [s.role, s]));

  return (
    <article className="agr-doc" dir="rtl" lang="he">
      {withStyles && <style dangerouslySetInnerHTML={{ __html: AGREEMENT_CSS }} />}

      <header className="agr-head">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL, לא נכס שעובר אופטימיזציה */}
        <img className="agr-logo" src={RIMOV_LOGO_DATA_URL} alt="RIMOV Technologies" width={253} height={61} />
      </header>
      <hr className="agr-rule" />

      <h1 className="agr-title">{content.docTitle}</h1>
      <p className="agr-subtitle">{content.subtitle}</p>

      <section className="agr-section" aria-labelledby="agr-parties">
        <h2 id="agr-parties" className="agr-h2">{content.partiesHeading}</h2>
        <p className="agr-line">ספק השירות: {content.providerLine}</p>
        <p className="agr-line">
          הלקוח: {content.clientName} | אתר: <span dir="ltr">{content.site}</span>
        </p>
        <p className="agr-line">
          סיום ניהול האתר: {content.siteEndDate} | תאריך חתימה:{" "}
          {signingDate ? <strong>{formatIsraelDate(signingDate)}</strong> : <Blank />}
        </p>
      </section>

      <section className="agr-section" aria-labelledby="agr-body">
        <h2 id="agr-body" className="agr-h2">{content.bodyHeading}</h2>
        {content.paragraphs.map((p, i) => (
          <p key={i} className="agr-p">{p}</p>
        ))}
      </section>

      <section className="agr-section agr-signatures" aria-labelledby="agr-sign">
        <h2 id="agr-sign" className="agr-h2">{content.signaturesHeading}</h2>
        <div className="agr-sig-grid">
          {SIGNER_ORDER.map((role) => {
            const s = byRole.get(role);
            const signed = Boolean(s?.signedAt || s?.draft);
            return (
              <div key={role} className="agr-sig" data-role={role}>
                <div className="agr-sig-box">
                  {s?.signature ? (
                    // eslint-disable-next-line @next/next/no-img-element -- חתימה כ-data URL
                    <img className="agr-sig-img" src={s.signature} alt={`חתימת ${content.signatureLabels[role]}`} />
                  ) : role === "guardian" && s && !s.required ? (
                    <span className="agr-sig-na">לא נדרשה</span>
                  ) : null}
                </div>
                <div className="agr-sig-label">{content.signatureLabels[role]}</div>
                {signed && s && (
                  <dl className="agr-sig-meta">
                    {s.fullName && (<><dt>שם</dt><dd>{s.fullName}</dd></>)}
                    {s.company && (<><dt>עסק / חברה</dt><dd>{s.company}</dd></>)}
                    {s.contactEmail && (<><dt>מייל</dt><dd dir="ltr">{s.contactEmail}</dd></>)}
                    <dt>תאריך</dt>
                    <dd>{s.draft ? "בעת האישור" : formatIsraelDate(s.signedAt, true)}</dd>
                  </dl>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="agr-section agr-services" aria-labelledby="agr-services">
        <h2 id="agr-services" className="agr-h2">{content.servicesHeading}</h2>
        <table className="agr-table">
          <thead>
            <tr>
              <th scope="col" className="agr-col-name">שירות</th>
              <th scope="col">מה כלול</th>
              <th scope="col" className="agr-col-price">מחיר</th>
            </tr>
          </thead>
          <tbody>
            {content.services.map((s, i) => (
              <tr key={i}>
                <th scope="row" className="agr-col-name" data-label="שירות">
                  <svg className="agr-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M4.5 8.3 7 10.8 11.7 5.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>{" "}
                  {s.name}
                </th>
                <td data-label="מה כלול">{s.included}</td>
                <td className="agr-col-price" data-label="מחיר">{s.price}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2} className="agr-total-label">{content.totalLabel}</th>
              <td className="agr-col-price agr-total" data-label={content.totalLabel}>{content.totalPrice}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      {(version || agreementId) && (
        <p className="agr-meta">
          {agreementId && <>מזהה הסכם: <span dir="ltr">{agreementId}</span></>}
          {version ? <> · גרסה {version}</> : null}
          {contentHash && <> · טביעת נוסח: <span dir="ltr">{contentHash.slice(0, 16)}</span></>}
        </p>
      )}

      <footer className="agr-footer">
        <span>{content.footerStart}</span>
        <span>{content.footerEnd}</span>
      </footer>
    </article>
  );
}
