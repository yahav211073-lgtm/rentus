/**
 * עיצוב המסמך — מחרוזת CSS אחת לעמוד ול-PDF.
 *
 * לא Tailwind: אותו CSS נכנס גם ל-HTML שמודפס ל-PDF בשרת, שאין בו
 * את גיליון הסגנונות של האתר. הצבעים מגיעים מטוקני @theme
 * (‎--color-ink-*‎, ‎--font-sans‎). בעמוד הם מוגדרים ב-globals.css; ב-PDF
 * הם מוגדרים ב-PDF_TOKENS_CSS (src/lib/agreements/pdf.ts) עם אותם ערכים.
 *
 * העיצוב נאמן למקור: שחור-לבן, קו עבה מתחת ללוגו, כותרות מודגשות
 * מיושרות לימין, טבלה עם שורת כותרת אפורה בהירה.
 */
export const AGREEMENT_CSS = `
.agr-doc {
  --agr-ink: var(--color-ink-950);
  --agr-text: var(--color-ink-900);
  --agr-muted: var(--color-ink-600);
  --agr-line: var(--color-ink-300);
  --agr-soft: var(--color-ink-100);
  --agr-paper: var(--color-white, white);
  font-family: var(--font-sans);
  color: var(--agr-text);
  background: var(--agr-paper);
  line-height: 1.75;
  font-size: 1rem;
  text-align: right;
  max-width: 48rem;
  margin-inline: auto;
}
.agr-doc * { box-sizing: border-box; }
.agr-head { display: flex; justify-content: flex-end; }
.agr-logo { width: 9.5rem; height: auto; display: block; }
.agr-rule { border: 0; border-top: 2px solid var(--agr-ink); margin: 1.25rem 0 1.75rem; }
.agr-title { font-family: var(--font-sans); font-weight: 800; font-size: 1.85rem; line-height: 1.25; margin: 0 0 .4rem; color: var(--agr-ink); }
.agr-subtitle { margin: 0 0 1.75rem; color: var(--agr-text); font-size: 1.05rem; }
.agr-section { margin: 0 0 1.6rem; }
.agr-h2 { font-family: var(--font-sans); font-weight: 800; font-size: 1.12rem; margin: 0 0 .65rem; color: var(--agr-ink); break-after: avoid; page-break-after: avoid; }
.agr-line { margin: 0 0 .35rem; }
.agr-p { margin: 0 0 .8rem; }
.agr-blank { display: inline-block; min-width: 7rem; border-bottom: 1px solid var(--agr-ink); line-height: 1; vertical-align: baseline; }

.agr-signatures { break-inside: avoid; page-break-inside: avoid; }
.agr-sig-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; margin-top: 1.25rem; }
.agr-sig { min-width: 0; }
.agr-sig-box { height: 4.75rem; border-bottom: 1px solid var(--agr-ink); display: flex; align-items: flex-end; justify-content: center; padding-bottom: .2rem; }
.agr-sig-img { max-height: 4.5rem; max-width: 100%; object-fit: contain; }
.agr-sig-na { font-size: .82rem; color: var(--agr-muted); }
.agr-sig-label { font-size: .85rem; margin-top: .45rem; line-height: 1.45; }
/* תווית מעל ערך (לא בטור צדדי): בעמודת חתימה צרה כתובת מייל צריכה את
   כל הרוחב, אחרת היא נשברת באמצע. */
.agr-sig-meta { margin: .5rem 0 0; font-size: .8rem; line-height: 1.4; }
.agr-sig-meta dt { color: var(--agr-muted); font-size: .72rem; margin-top: .3rem; }
.agr-sig-meta dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
.agr-sig-meta dd[dir="ltr"] { text-align: right; font-size: .76rem; }

.agr-services { break-inside: avoid; page-break-inside: avoid; }
.agr-table { width: 100%; border-collapse: collapse; font-size: .95rem; break-inside: avoid; page-break-inside: avoid; }
.agr-table th, .agr-table td { border: 1px solid var(--agr-ink); padding: .8rem .9rem; vertical-align: top; text-align: right; }
.agr-table thead th { background: var(--agr-soft); font-weight: 800; }
.agr-table tr { break-inside: avoid; page-break-inside: avoid; }
.agr-table tbody th { font-weight: 800; white-space: nowrap; }
.agr-col-name { width: 22%; }
.agr-check { width: .95em; height: .95em; vertical-align: -0.12em; margin-inline-end: .2rem; }
.agr-col-price { width: 22%; white-space: nowrap; }
.agr-table tfoot th, .agr-table tfoot td { background: var(--agr-soft); font-weight: 800; }
.agr-total-label { text-align: left !important; }
.agr-total { font-size: 1.05rem; }

.agr-meta { margin: 1.5rem 0 0; font-size: .72rem; color: var(--agr-muted); line-height: 1.5; overflow-wrap: anywhere; }
.agr-footer { margin-top: 2rem; padding-top: .6rem; border-top: 1px solid var(--agr-ink); display: flex; justify-content: space-between; font-size: .75rem; color: var(--agr-text); }

/* מובייל: שלוש עמודות של 375px לא קריאות. כל שורה בטבלה הופכת לכרטיס
   עם תוויות, והחתימות נערמות. */
@media screen and (max-width: 560px) {
  .agr-doc { font-size: 1rem; }
  .agr-title { font-size: 1.5rem; }
  .agr-logo { width: 7.5rem; }
  .agr-sig-grid { grid-template-columns: 1fr; gap: 1.25rem; }
  .agr-table, .agr-table tbody, .agr-table tfoot, .agr-table tr { display: block; width: 100%; }
  .agr-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .agr-table tr { border: 1px solid var(--agr-ink); margin-bottom: .75rem; }
  .agr-table th, .agr-table td { display: block; width: 100% !important; border: 0; padding: .55rem .8rem; white-space: normal; }
  .agr-table tbody th { background: var(--agr-soft); font-size: 1.02rem; }
  .agr-table tbody td::before { content: attr(data-label); display: block; font-size: .75rem; font-weight: 700; color: var(--agr-muted); }
  .agr-table td.agr-col-price { font-weight: 800; font-size: 1.05rem; }
  .agr-table tfoot tr { display: flex; justify-content: space-between; align-items: center; background: var(--agr-soft); }
  .agr-table tfoot th, .agr-table tfoot td { width: auto !important; text-align: right !important; }
}
`;
