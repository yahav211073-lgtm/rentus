import { randomUUID } from "crypto";
import { z } from "zod";
import { finalizeAgreementPdf } from "./pdf";
import { BUCKET, db, type AgreementRow, type SignerRow } from "./repo";

/**
 * הליבה של פעולת החתימה — משותפת לחותם דרך קישור הזמנה ולספק השירות
 * שחותם מתוך מסך הניהול. ההרשאה (מי החותם) נקבעת על ידי הקורא; כאן
 * רק מאמתים את הקלט ורושמים.
 */

export const SignInput = z.object({
  fullName: z.string().trim().min(2, "נא למלא שם מלא").max(120),
  company: z.string().trim().max(160).optional().default(""),
  contactEmail: z.string().trim().toLowerCase().email("כתובת מייל לא תקינה").max(254),
  signature: z.string().startsWith("data:image/png;base64,").max(700_000, "החתימה גדולה מדי"),
  expectedHash: z.string().regex(/^[a-f0-9]{64}$/),
  agreed: z.literal(true, { error: "יש לאשר שקראת את ההסכם" }),
});

export type SignInputT = z.infer<typeof SignInput>;

export type SignOutcome =
  | { ok: true; status: "pending" | "completed"; completed: boolean; pdfReady: boolean; alreadySigned?: boolean }
  | { ok: false; error: string; code: "invalid" | "stale" | "not_pending" | "not_required" | "server" };

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function decodeSignature(dataUrl: string): Buffer | null {
  const buf = Buffer.from(dataUrl.slice("data:image/png;base64,".length), "base64");
  if (buf.length < 200 || buf.length > 512_000) return null;
  if (!buf.subarray(0, 8).equals(PNG_MAGIC)) return null;
  return buf;
}

export async function signAgreement(params: {
  agreement: AgreementRow;
  signer: SignerRow;
  input: SignInputT;
  companyRequired: boolean;
  ip: string | null;
  userAgent: string | null;
  userId: string | null;
  actor: string;
}): Promise<SignOutcome> {
  const { agreement, signer, input } = params;

  if (params.companyRequired && input.company.length < 2) {
    return { ok: false, code: "invalid", error: "נא למלא שם עסק או חברה" };
  }
  const png = decodeSignature(input.signature);
  if (!png) return { ok: false, code: "invalid", error: "החתימה ריקה או לא תקינה. נא לחתום שוב." };

  // מוקדם — חוסך העלאת קובץ כשברור שאין מה לחתום.
  if (signer.signed_at) {
    return { ok: true, status: agreement.status === "completed" ? "completed" : "pending", completed: agreement.status === "completed", pdfReady: agreement.pdf_status === "ready", alreadySigned: true };
  }

  const supabase = db();
  // שם קובץ ייחודי לכל ניסיון: אם שתי בקשות מקבילות מעלות, רק זו שהפונקציה
  // במסד מאשרת נרשמת, והשנייה מוחקת את הקובץ שלה. אין דריסה.
  const filePath = `${agreement.group_id}/v${agreement.version}/${signer.role}-${randomUUID()}.png`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(filePath, png, { contentType: "image/png", upsert: false });
  if (uploadError) return { ok: false, code: "server", error: `שמירת החתימה נכשלה: ${uploadError.message}` };

  const { data, error } = await supabase.rpc("agreement_record_signature", {
    p_signer_id: signer.id,
    p_expected_hash: input.expectedHash,
    p_full_name: input.fullName,
    p_company: input.company || null,
    p_contact_email: input.contactEmail,
    p_signature_path: filePath,
    p_ip: params.ip,
    p_user_agent: params.userAgent?.slice(0, 400) ?? null,
    p_user_id: params.userId,
    p_actor: params.actor,
  });

  const result = (data ?? {}) as { result?: string; completed?: boolean; status?: string };
  if (error || result.result !== "signed") {
    await supabase.storage.from(BUCKET).remove([filePath]);
    if (error) return { ok: false, code: "server", error: error.message };
    switch (result.result) {
      case "already_signed":
        return { ok: true, status: result.status === "completed" ? "completed" : "pending", completed: result.status === "completed", pdfReady: false, alreadySigned: true };
      case "stale":
        return { ok: false, code: "stale", error: "נוסח ההסכם עודכן מאז שנפתח. רעננו את הדף, קראו את הנוסח המעודכן וחתמו שוב." };
      case "not_required":
        return { ok: false, code: "not_required", error: "חתימה זו אינה נדרשת בגרסה הנוכחית." };
      default:
        return { ok: false, code: "not_pending", error: "ההסכם אינו פתוח לחתימה (הוחלף בגרסה חדשה או בוטל)." };
    }
  }

  let pdfReady = false;
  if (result.completed) {
    const pdf = await finalizeAgreementPdf(agreement.id, { actor: "system" });
    pdfReady = pdf.ok;
  }
  return { ok: true, status: result.completed ? "completed" : "pending", completed: Boolean(result.completed), pdfReady };
}

export function clientIp(headers: Headers): string | null {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim().slice(0, 64);
  return headers.get("x-real-ip")?.slice(0, 64) ?? null;
}
