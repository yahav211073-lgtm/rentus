"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requireAgreementAdmin } from "@/lib/agreements/auth";
import { hashAgreement } from "@/lib/agreements/crypto";
import {
  createAgreement,
  db,
  getAgreement,
  invitesOf,
  logEvent,
  regenerateToken,
  type CreatedLinks,
} from "@/lib/agreements/repo";
import { DEFAULT_AGREEMENT_CONTENT, DEFAULT_AGREEMENT_TITLE, type AgreementContent } from "@/lib/agreements/template";

/**
 * פעולות ניהול ההסכמים. כל פעולה בודקת role = admin בעצמה — Server
 * Actions נקראות גם ישירות, לא רק דרך המסך.
 */

export interface LinkResult {
  ok: boolean;
  error?: string;
  agreementId?: string;
  links?: { role: "client" | "guardian"; url: string }[];
  note?: string;
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "");
}

async function toLinks(created: CreatedLinks) {
  const base = await origin();
  return (["client", "guardian"] as const)
    .filter((r) => created.tokens[r])
    .map((r) => ({ role: r, url: `${base}/agreement/sign/${created.tokens[r]}` }));
}

const email = z.string().trim().toLowerCase().email().max(254);

const CreateSchema = z
  .object({
    clientEmail: email,
    requiresGuardian: z.boolean(),
    guardianEmail: z.string().trim().toLowerCase().max(254).optional(),
    expiresDays: z.coerce.number().int().min(1).max(60),
  })
  .refine((v) => !v.requiresGuardian || email.safeParse(v.guardianEmail).success, {
    message: "נדרש מייל תקין להורה / אפוטרופוס",
    path: ["guardianEmail"],
  });

export async function createAgreementAction(_prev: LinkResult | null, formData: FormData): Promise<LinkResult> {
  const user = await requireAgreementAdmin();
  const parsed = CreateSchema.safeParse({
    clientEmail: formData.get("clientEmail"),
    requiresGuardian: formData.get("requiresGuardian") === "on",
    guardianEmail: formData.get("guardianEmail") || undefined,
    expiresDays: formData.get("expiresDays") || 14,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.path[0] === "clientEmail" ? "נדרש מייל תקין של הלקוח" : issue?.message ?? "פרטים חסרים" };
  }
  try {
    const created = await createAgreement({
      title: DEFAULT_AGREEMENT_TITLE,
      content: DEFAULT_AGREEMENT_CONTENT,
      requiresGuardian: parsed.data.requiresGuardian,
      clientEmail: parsed.data.clientEmail,
      guardianEmail: parsed.data.requiresGuardian ? parsed.data.guardianEmail ?? null : null,
      expiresDays: parsed.data.expiresDays,
      createdBy: user.id,
      actor: user.email ?? user.id,
    });
    revalidatePath("/admin/agreements");
    return { ok: true, agreementId: created.agreementId, links: await toLinks(created) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "יצירת ההסכם נכשלה" };
  }
}

export async function regenerateLinkAction(_prev: LinkResult | null, formData: FormData): Promise<LinkResult> {
  const user = await requireAgreementAdmin();
  const signerId = String(formData.get("signerId") ?? "");
  const role = String(formData.get("role") ?? "") as "client" | "guardian";
  const days = Math.min(60, Math.max(1, Number(formData.get("expiresDays") ?? 14) || 14));
  try {
    const token = await regenerateToken(signerId, days, user.email ?? user.id);
    revalidatePath("/admin/agreements", "layout");
    return { ok: true, links: [{ role, url: `${await origin()}/agreement/sign/${token}` }], note: "הקישור הקודם הפסיק לעבוד." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "יצירת הקישור נכשלה" };
  }
}

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

function readContent(formData: FormData, base: AgreementContent): AgreementContent {
  const str = (k: string, fallback: string) => {
    const v = String(formData.get(k) ?? "").trim();
    return v || fallback;
  };
  const services = [0, 1, 2, 3]
    .map((i) => ({
      name: String(formData.get(`service_${i}_name`) ?? "").trim(),
      included: String(formData.get(`service_${i}_included`) ?? "").replace(/\s*\n\s*/g, " ").trim(),
      price: String(formData.get(`service_${i}_price`) ?? "").trim(),
    }))
    .filter((s) => s.name && s.price);
  return {
    ...base,
    providerLine: str("providerLine", base.providerLine),
    clientName: str("clientName", base.clientName),
    site: str("site", base.site),
    siteEndDate: str("siteEndDate", base.siteEndDate),
    paragraphs: lines(formData.get("paragraphs")).length ? lines(formData.get("paragraphs")) : base.paragraphs,
    services: services.length ? services : base.services,
    totalPrice: str("totalPrice", base.totalPrice),
  };
}

/**
 * שמירת שינויים בנוסח / בטבלה / בפרטי החותמים.
 *
 * אם אף אחד עוד לא חתם — עדכון במקום (הקישורים ממשיכים לעבוד, וה-hash
 * החדש מבטיח שמי שפתח את הנוסח הישן לא יוכל לחתום עליו). אם כבר יש
 * חתימה — נוצרת גרסה חדשה עם קישורים חדשים, הישנה מסומנת "הוחלפה",
 * וכל הצדדים חותמים מחדש.
 */
export async function saveAgreementChangesAction(_prev: LinkResult | null, formData: FormData): Promise<LinkResult> {
  const user = await requireAgreementAdmin();
  const id = String(formData.get("agreementId") ?? "");
  const bundle = await getAgreement(id);
  if (!bundle) return { ok: false, error: "ההסכם לא נמצא" };
  const { agreement, signers } = bundle;
  if (agreement.status === "superseded" || agreement.status === "cancelled") {
    return { ok: false, error: "אפשר לערוך רק את הגרסה הנוכחית." };
  }

  const parsed = CreateSchema.safeParse({
    clientEmail: formData.get("clientEmail"),
    requiresGuardian: formData.get("requiresGuardian") === "on",
    guardianEmail: formData.get("guardianEmail") || undefined,
    expiresDays: formData.get("expiresDays") || 14,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "פרטים חסרים" };

  const content = readContent(formData, agreement.content);
  const invites = { client: parsed.data.clientEmail, guardian: parsed.data.requiresGuardian ? parsed.data.guardianEmail ?? null : null };
  const newHash = hashAgreement({ content, requiresGuardian: parsed.data.requiresGuardian, invites });
  if (newHash === agreement.content_hash) return { ok: true, agreementId: id, note: "לא בוצעו שינויים." };

  const actor = user.email ?? user.id;
  const sameInvites = invitesOf(signers).client === invites.client && invitesOf(signers).guardian === invites.guardian && parsed.data.requiresGuardian === agreement.requires_guardian;

  // עדכון במקום אפשרי רק כשאין חתימות וכתובות ההזמנה לא השתנו (כתובת חדשה ⇒ קישור חדש).
  if (agreement.status === "pending" && sameInvites) {
    const { data: res, error } = await db().rpc("agreement_update_unsigned", {
      p_agreement_id: id,
      p_title: agreement.title,
      p_content: content,
      p_content_hash: newHash,
      p_requires_guardian: parsed.data.requiresGuardian,
    });
    if (error) return { ok: false, error: error.message };
    if (res === "updated") {
      await logEvent({ ...agreement, content_hash: newHash }, "content_updated", { actor, meta: { previous_hash: agreement.content_hash } });
      revalidatePath("/admin/agreements", "layout");
      return { ok: true, agreementId: id, note: "הנוסח עודכן. אף אחד עוד לא חתם, ולכן הקישורים הקיימים ממשיכים לעבוד ויציגו את הנוסח החדש." };
    }
  }

  try {
    const { data: latest } = await db().from("agreements").select("version").eq("group_id", agreement.group_id).order("version", { ascending: false }).limit(1).single();
    const created = await createAgreement({
      title: agreement.title,
      content,
      requiresGuardian: parsed.data.requiresGuardian,
      clientEmail: invites.client,
      guardianEmail: invites.guardian,
      expiresDays: parsed.data.expiresDays,
      createdBy: user.id,
      actor,
      groupId: agreement.group_id,
      version: (latest?.version ?? agreement.version) + 1,
    });
    const { data: superseded } = await db().rpc("agreement_supersede", { p_old_id: id, p_new_id: created.agreementId });
    if (!superseded) {
      await db().from("agreements").delete().eq("id", created.agreementId);
      return { ok: false, error: "הגרסה הנוכחית השתנתה בינתיים. רעננו ונסו שוב." };
    }
    await logEvent(agreement, "superseded", { actor, meta: { new_agreement_id: created.agreementId } });
    // בכוונה בלי revalidatePath: רינדור מחדש של עמוד העריכה היה מפנה (הגרסה
    // כבר "הוחלפה") ומעלים את הקישורים החדשים לפני שהמנהל העתיק אותם.
    // כל עמודי הניהול הם force-dynamic, כך שאין מטמון לרענן.
    return {
      ok: true,
      agreementId: created.agreementId,
      links: await toLinks(created),
      note: "נוצרה גרסה חדשה. החתימות על הגרסה הקודמת אינן חלות עליה — כל הצדדים צריכים לחתום מחדש, כולל אתה.",
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "יצירת הגרסה נכשלה" };
  }
}

export async function cancelAgreementAction(formData: FormData) {
  const user = await requireAgreementAdmin();
  const id = String(formData.get("agreementId") ?? "");
  const bundle = await getAgreement(id);
  if (!bundle || bundle.agreement.status !== "pending") return;
  const { data } = await db().from("agreements").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", id).eq("status", "pending").select("id");
  if (data?.length) await logEvent(bundle.agreement, "cancelled", { actor: user.email ?? user.id });
  revalidatePath("/admin/agreements", "layout");
}
