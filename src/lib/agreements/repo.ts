import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hashAgreement, hashToken, isWellFormedToken, newInviteToken } from "./crypto";
import type { AgreementContent, SignerRole } from "./template";

/**
 * שכבת הנתונים של ההסכמים.
 *
 * הכל רץ עם מפתח השירות: לטבלאות אין אף מדיניות RLS, כך שאין דרך
 * לקרוא אותן מהדפדפן. כל פונקציה כאן מניחה שההרשאה כבר נבדקה —
 * טוקן הזמנה תקף (findSignerByToken) או requireAgreementAdmin().
 */

export const BUCKET = "agreements";

export type AgreementStatus = "pending" | "completed" | "superseded" | "cancelled";
export type PdfStatus = "none" | "generating" | "ready" | "failed";

export interface AgreementRow {
  id: string;
  group_id: string;
  version: number;
  status: AgreementStatus;
  title: string;
  content: AgreementContent;
  content_hash: string;
  requires_guardian: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  superseded_by: string | null;
  pdf_status: PdfStatus;
  pdf_path: string | null;
  pdf_sha256: string | null;
  pdf_error: string | null;
  pdf_generated_at: string | null;
}

export interface SignerRow {
  id: string;
  agreement_id: string;
  role: SignerRole;
  invite_email: string | null;
  token_expires_at: string | null;
  full_name: string | null;
  company: string | null;
  contact_email: string | null;
  signature_path: string | null;
  signed_at: string | null;
  signed_content_hash: string | null;
  signed_version: number | null;
  signer_ip: string | null;
  signer_user_agent: string | null;
  first_viewed_at: string | null;
}

export interface EventRow {
  id: number;
  agreement_id: string;
  version: number;
  content_hash: string;
  signer_role: string | null;
  type: string;
  actor: string | null;
  meta: Record<string, unknown>;
  created_at: string;
}

const SIGNER_COLUMNS =
  "id, agreement_id, role, invite_email, token_expires_at, full_name, company, contact_email, signature_path, signed_at, signed_content_hash, signed_version, signer_ip, signer_user_agent, first_viewed_at";

export function db() {
  const client = createSupabaseAdminClient();
  if (!client) {
    throw new Error("חסר חיבור ל-Supabase עם מפתח שירות (SUPABASE_SERVICE_ROLE_KEY).");
  }
  return client;
}

export function invitesOf(signers: Pick<SignerRow, "role" | "invite_email">[]) {
  return {
    client: signers.find((s) => s.role === "client")?.invite_email ?? null,
    guardian: signers.find((s) => s.role === "guardian")?.invite_email ?? null,
  };
}

export async function logEvent(
  agreement: Pick<AgreementRow, "id" | "group_id" | "version" | "content_hash">,
  type: string,
  opts: { actor?: string; signer?: Pick<SignerRow, "id" | "role">; meta?: Record<string, unknown> } = {},
) {
  const { error } = await db().from("agreement_events").insert({
    agreement_id: agreement.id,
    group_id: agreement.group_id,
    version: agreement.version,
    content_hash: agreement.content_hash,
    signer_id: opts.signer?.id ?? null,
    signer_role: opts.signer?.role ?? null,
    type,
    actor: opts.actor ?? null,
    meta: opts.meta ?? {},
  });
  if (error) console.error("[agreements] event log failed:", error.message);
}

export async function listAgreements() {
  const { data, error } = await db()
    .from("agreements")
    .select("id, group_id, version, status, title, created_at, completed_at, requires_guardian, pdf_status, agreement_signers(role, signed_at, invite_email, full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getAgreement(id: string) {
  const supabase = db();
  const [{ data: agreement }, { data: signers }, { data: events }] = await Promise.all([
    supabase.from("agreements").select("*").eq("id", id).maybeSingle(),
    supabase.from("agreement_signers").select(SIGNER_COLUMNS).eq("agreement_id", id),
    supabase.from("agreement_events").select("*").eq("agreement_id", id).order("created_at", { ascending: true }),
  ]);
  if (!agreement) return null;
  return {
    agreement: agreement as AgreementRow,
    signers: (signers ?? []) as SignerRow[],
    events: (events ?? []) as EventRow[],
  };
}

export async function getVersions(groupId: string) {
  const { data } = await db()
    .from("agreements")
    .select("id, version, status, created_at, completed_at")
    .eq("group_id", groupId)
    .order("version", { ascending: false });
  return data ?? [];
}

/** מאתר חותם לפי טוקן ההזמנה שלו. הטוקן עצמו לא נשמר — רק ה-hash. */
export async function findSignerByToken(token: string) {
  if (!isWellFormedToken(token)) return null;
  const supabase = db();
  const { data: signer } = await supabase
    .from("agreement_signers")
    .select(SIGNER_COLUMNS)
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!signer) return null;
  const bundle = await getAgreement((signer as SignerRow).agreement_id);
  if (!bundle) return null;
  return { signer: signer as SignerRow, ...bundle };
}

export function isTokenExpired(signer: Pick<SignerRow, "token_expires_at">) {
  return !signer.token_expires_at || new Date(signer.token_expires_at).getTime() < Date.now();
}

function expiry(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export interface CreateInput {
  title: string;
  content: AgreementContent;
  requiresGuardian: boolean;
  clientEmail: string;
  guardianEmail: string | null;
  expiresDays: number;
  createdBy: string;
  actor: string;
  /** ליצירת גרסה חדשה של הסכם קיים */
  groupId?: string;
  version?: number;
}

export interface CreatedLinks {
  agreementId: string;
  tokens: Partial<Record<SignerRole, string>>;
}

/**
 * יוצר גרסת הסכם עם החותמים שלה. מחזיר את הטוקנים הגלויים — זו
 * הפעם היחידה שהם קיימים מחוץ לזיכרון; המסד מחזיק רק hash.
 */
export async function createAgreement(input: CreateInput): Promise<CreatedLinks> {
  const supabase = db();
  const invites = { client: input.clientEmail, guardian: input.requiresGuardian ? input.guardianEmail : null };
  const contentHash = hashAgreement({ content: input.content, requiresGuardian: input.requiresGuardian, invites });

  const { data: agreement, error } = await supabase
    .from("agreements")
    .insert({
      ...(input.groupId ? { group_id: input.groupId } : {}),
      version: input.version ?? 1,
      title: input.title,
      content: input.content,
      content_hash: contentHash,
      requires_guardian: input.requiresGuardian,
      created_by: input.createdBy,
    })
    .select("*")
    .single();
  if (error || !agreement) throw new Error(error?.message ?? "יצירת ההסכם נכשלה");

  const client = newInviteToken();
  const guardian = input.requiresGuardian ? newInviteToken() : null;
  const expiresAt = expiry(input.expiresDays);

  const rows = [
    { agreement_id: agreement.id, role: "client", invite_email: input.clientEmail, token_hash: client.hash, token_expires_at: expiresAt },
    { agreement_id: agreement.id, role: "provider", invite_email: null, token_hash: null, token_expires_at: null },
    {
      agreement_id: agreement.id,
      role: "guardian",
      invite_email: invites.guardian,
      token_hash: guardian?.hash ?? null,
      token_expires_at: guardian ? expiresAt : null,
    },
  ];
  const { error: signersError } = await supabase.from("agreement_signers").insert(rows);
  if (signersError) {
    await supabase.from("agreements").delete().eq("id", agreement.id);
    throw new Error(signersError.message);
  }

  await logEvent(agreement as AgreementRow, input.version && input.version > 1 ? "version_created" : "created", {
    actor: input.actor,
    meta: { client_invite: input.clientEmail, guardian_invite: invites.guardian, expires_at: expiresAt },
  });

  return { agreementId: agreement.id, tokens: { client: client.token, ...(guardian ? { guardian: guardian.token } : {}) } };
}

/** קישור חדש לחותם שעוד לא חתם. הקישור הקודם מפסיק לעבוד מיד. */
export async function regenerateToken(signerId: string, days: number, actor: string) {
  const supabase = db();
  const { data: signer } = await supabase.from("agreement_signers").select(SIGNER_COLUMNS).eq("id", signerId).maybeSingle();
  if (!signer) throw new Error("החותם לא נמצא");
  const s = signer as SignerRow;
  if (s.role === "provider") throw new Error("ספק השירות חותם מתוך מסך הניהול, בלי קישור.");
  if (s.signed_at) throw new Error("החותם כבר חתם — אין צורך בקישור חדש.");

  const bundle = await getAgreement(s.agreement_id);
  if (!bundle || bundle.agreement.status !== "pending") throw new Error("ההסכם אינו ממתין לחתימות.");
  if (s.role === "guardian" && !bundle.agreement.requires_guardian) throw new Error("חתימת הורה לא נדרשת בגרסה זו.");

  const fresh = newInviteToken();
  const expiresAt = expiry(days);
  const { error } = await supabase
    .from("agreement_signers")
    .update({ token_hash: fresh.hash, token_expires_at: expiresAt })
    .eq("id", signerId)
    .is("signed_at", null);
  if (error) throw new Error(error.message);
  await logEvent(bundle.agreement, "link_regenerated", { actor, signer: s, meta: { expires_at: expiresAt } });
  return fresh.token;
}

export async function markViewed(agreement: AgreementRow, signer: SignerRow) {
  if (signer.first_viewed_at) return;
  const { data } = await db()
    .from("agreement_signers")
    .update({ first_viewed_at: new Date().toISOString() })
    .eq("id", signer.id)
    .is("first_viewed_at", null)
    .select("id");
  if (data && data.length > 0) await logEvent(agreement, "viewed", { actor: signer.invite_email ?? signer.role, signer });
}

/** קורא קובץ פרטי מהבאקט. */
export async function readPrivateFile(path: string): Promise<Buffer | null> {
  const { data, error } = await db().storage.from(BUCKET).download(path);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

/** כל החתימות של ההסכם כ-data URL, להטמעה במסמך. */
export async function loadSignatureImages(signers: SignerRow[]) {
  const out: Partial<Record<SignerRole, string>> = {};
  await Promise.all(
    signers
      .filter((s) => s.signature_path)
      .map(async (s) => {
        const buf = await readPrivateFile(s.signature_path!);
        if (buf) out[s.role] = `data:image/png;base64,${buf.toString("base64")}`;
      }),
  );
  return out;
}
