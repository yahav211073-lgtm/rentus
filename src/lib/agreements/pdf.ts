import { readFile } from "fs/promises";
import path from "path";
import { createElement } from "react";
import { AgreementDocument, type DocSigner } from "@/components/agreements/AgreementDocument";
import { sha256Hex } from "./crypto";
import {
  BUCKET,
  db,
  getAgreement,
  loadSignatureImages,
  logEvent,
  type AgreementRow,
  type SignerRow,
} from "./repo";

/**
 * הפקת העותק הסופי.
 *
 * HTML → PDF דרך Chromium בשרת. זו הדרך היחידה שנותנת עברית מימין
 * לשמאל עם bidi נכון (מספרים, "₪", כתובות אתר באנגלית בתוך משפט
 * עברי) — ספריות PDF ב-JS מציירות גליפים אחד-אחד ושוברות את זה.
 *
 * ב-Vercel רץ ‎@sparticuz/chromium‎ (בינארי שמותאם ל-Lambda). בפיתוח
 * מקומי — Chromium מותקן (CHROMIUM_EXECUTABLE_PATH או נתיבים מוכרים).
 *
 * הגופן מוטמע בקובץ כ-data URL: ל-Chromium של Lambda אין אף גופן
 * עברי מערכתי, ובלי הטמעה כל העברית הייתה יוצאת כריבועים.
 */

const FONT_DIR = path.join(process.cwd(), "node_modules", "@fontsource", "heebo", "files");
const FONT_FILES: { file: string; weight: number; range: string }[] = [
  { file: "heebo-hebrew-400-normal.woff2", weight: 400, range: "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F" },
  { file: "heebo-hebrew-700-normal.woff2", weight: 700, range: "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F" },
  { file: "heebo-hebrew-800-normal.woff2", weight: 800, range: "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F" },
  { file: "heebo-latin-400-normal.woff2", weight: 400, range: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" },
  { file: "heebo-latin-700-normal.woff2", weight: 700, range: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" },
  { file: "heebo-latin-800-normal.woff2", weight: 800, range: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" },
];

let fontCssCache: string | null = null;
async function fontFaceCss() {
  if (fontCssCache) return fontCssCache;
  const faces = await Promise.all(
    FONT_FILES.map(async (f) => {
      const data = await readFile(path.join(FONT_DIR, f.file));
      return `@font-face{font-family:"AgreementHeebo";font-style:normal;font-weight:${f.weight};font-display:block;src:url(data:font/woff2;base64,${data.toString("base64")}) format("woff2");unicode-range:${f.range};}`;
    }),
  );
  fontCssCache = faces.join("\n");
  return fontCssCache;
}

/**
 * אותם ערכים כמו @theme ב-globals.css. ה-PDF מודפס מחוץ לאתר ולכן
 * אין לו את גיליון הסגנונות — הטוקנים שהמסמך צורך מוגדרים כאן במפורש.
 */
const PDF_TOKENS_CSS = `
:root {
  --color-ink-100: #EFF3F9;
  --color-ink-300: #C9D4E3;
  --color-ink-600: #475569;
  --color-ink-900: #0F172A;
  --color-ink-950: #060B16;
  --color-white: #FFFFFF;
  --font-sans: "AgreementHeebo", sans-serif;
}
@page { size: A4; margin: 16mm 16mm 22mm 16mm; }
html, body { margin: 0; padding: 0; background: var(--color-white); }
body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.agr-doc { max-width: none; font-size: 10.5pt; }
.agr-title { font-size: 22pt; }
.agr-table { font-size: 10pt; }
/* בקובץ הפוטר מודפס בכל עמוד דרך footerTemplate של Chromium (ראו htmlToPdf) */
body .agr-doc .agr-footer { display: none; }
`;

export function toDocSigners(
  agreement: Pick<AgreementRow, "requires_guardian">,
  signers: SignerRow[],
  images: Partial<Record<string, string>>,
): DocSigner[] {
  return signers.map((s) => ({
    role: s.role,
    required: s.role !== "guardian" || agreement.requires_guardian,
    fullName: s.signed_at ? s.full_name : null,
    company: s.signed_at ? s.company : null,
    contactEmail: s.signed_at ? s.contact_email : null,
    signedAt: s.signed_at,
    signature: s.signed_at ? images[s.role] ?? null : null,
  }));
}

export async function renderAgreementHtml(agreement: AgreementRow, signers: SignerRow[]) {
  // ייבוא דינמי: react-dom/server נטען רק כשבאמת מפיקים PDF.
  const { renderToStaticMarkup } = await import("react-dom/server");
  const images = await loadSignatureImages(signers);
  const markup = renderToStaticMarkup(
    createElement(AgreementDocument, {
      content: agreement.content,
      signers: toDocSigners(agreement, signers, images),
      signingDate: agreement.completed_at,
      version: agreement.version,
      agreementId: agreement.id,
      contentHash: agreement.content_hash,
    }),
  );
  const fonts = await fontFaceCss();
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(agreement.content.docTitle)}</title><style>${fonts}\n${PDF_TOKENS_CSS}</style></head><body>${markup}</body></html>`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const LOCAL_CHROMIUM_CANDIDATES = [
  "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

async function launchBrowser() {
  const puppeteer = (await import("puppeteer-core")).default;
  const onServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (onServerless && !process.env.CHROMIUM_EXECUTABLE_PATH) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  }

  const { existsSync } = await import("fs");
  const executablePath =
    process.env.CHROMIUM_EXECUTABLE_PATH || LOCAL_CHROMIUM_CANDIDATES.find((p) => existsSync(p));
  if (!executablePath) {
    throw new Error("לא נמצא Chromium מקומי. הגדירו CHROMIUM_EXECUTABLE_PATH.");
  }
  return puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-gpu"] });
}

/**
 * פוטר בכל עמוד, כמו במקור: "הסכם עבודה | Rentus" מימין, RIMOV
 * TECHNOLOGIES משמאל, ומספר עמוד באמצע. תבנית הפוטר של Chromium היא
 * מסמך נפרד שלא יורש את הגופנים של העמוד — לכן הגופן מוטמע בה שוב.
 */
async function footerTemplate(start: string, end: string) {
  const fonts = await fontFaceCss();
  return `<style>${fonts}</style><div style="font-family:AgreementHeebo,sans-serif;font-size:7.5pt;color:#0F172A;width:100%;margin:0 16mm;padding-top:2mm;border-top:0.6pt solid #060B16;display:flex;justify-content:space-between;direction:rtl;-webkit-print-color-adjust:exact;"><span>${escapeHtml(start)}</span><span>עמוד <span class="pageNumber"></span> מתוך <span class="totalPages"></span></span><span>${escapeHtml(end)}</span></div>`;
}

export async function htmlToPdf(html: string, footer?: { start: string; end: string }): Promise<Buffer> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: Boolean(footer),
      headerTemplate: "<span></span>",
      footerTemplate: footer ? await footerTemplate(footer.start, footer.end) : "<span></span>",
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export type FinalizeResult =
  | { ok: true; path: string; alreadyDone?: boolean }
  | { ok: false; error: string; busy?: boolean };

/**
 * מפיק ושומר את העותק הסופי — פעם אחת.
 *
 * "תפיסה" אטומית של העבודה: עדכון מותנה pdf_status → generating. בקשה
 * מקבילה (לחיצה כפולה, שני חותמים שסיימו באותה שנייה) לא מקבלת את
 * התפיסה ולא מפיקה עותק שני. תפיסה שנתקעה יותר מ-3 דקות (פונקציה
 * שנהרגה באמצע) משתחררת.
 */
export async function finalizeAgreementPdf(agreementId: string, opts: { force?: boolean; actor?: string } = {}): Promise<FinalizeResult> {
  const supabase = db();
  const staleBefore = new Date(Date.now() - 3 * 60_000).toISOString();
  const allowed = opts.force
    ? `pdf_status.in.(none,failed,ready),and(pdf_status.eq.generating,pdf_claimed_at.lt.${staleBefore})`
    : `pdf_status.in.(none,failed),and(pdf_status.eq.generating,pdf_claimed_at.lt.${staleBefore})`;

  const { data: claimed, error: claimError } = await supabase
    .from("agreements")
    .update({ pdf_status: "generating", pdf_claimed_at: new Date().toISOString(), pdf_error: null })
    .eq("id", agreementId)
    .eq("status", "completed")
    .or(allowed)
    .select("id");

  if (claimError) return { ok: false, error: claimError.message };
  if (!claimed || claimed.length === 0) {
    const { data: current } = await supabase.from("agreements").select("pdf_status, pdf_path, status").eq("id", agreementId).maybeSingle();
    if (current?.pdf_status === "ready" && current.pdf_path) return { ok: true, path: current.pdf_path, alreadyDone: true };
    if (current?.pdf_status === "generating") return { ok: false, busy: true, error: "העותק בהפקה כרגע." };
    return { ok: false, error: current?.status !== "completed" ? "ההסכם עוד לא הושלם." : "לא ניתן להפיק כרגע." };
  }

  const bundle = await getAgreement(agreementId);
  if (!bundle) return { ok: false, error: "ההסכם לא נמצא" };
  const { agreement, signers } = bundle;

  try {
    const html = await renderAgreementHtml(agreement, signers);
    const pdf = await htmlToPdf(html, { start: agreement.content.footerStart, end: agreement.content.footerEnd });
    const filePath = `${agreement.group_id}/v${agreement.version}/agreement-${agreement.id}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, pdf, { contentType: "application/pdf", upsert: true });
    if (uploadError) throw new Error(uploadError.message);

    const sha = sha256Hex(pdf);
    await supabase
      .from("agreements")
      .update({ pdf_status: "ready", pdf_path: filePath, pdf_sha256: sha, pdf_generated_at: new Date().toISOString(), pdf_error: null })
      .eq("id", agreement.id);
    await logEvent(agreement, opts.force ? "pdf_regenerated" : "pdf_generated", {
      actor: opts.actor ?? "system",
      meta: { path: filePath, sha256: sha, bytes: pdf.length },
    });
    return { ok: true, path: filePath };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[agreements] pdf failed:", message);
    await supabase.from("agreements").update({ pdf_status: "failed", pdf_error: message.slice(0, 500) }).eq("id", agreement.id);
    await logEvent(agreement, "pdf_failed", { actor: opts.actor ?? "system", meta: { error: message.slice(0, 500) } });
    return { ok: false, error: message };
  }
}

export { pdfFileName } from "./template";
