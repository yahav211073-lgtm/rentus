import { createHash, randomBytes } from "crypto";
import type { AgreementContent } from "./template";

/**
 * JSON קנוני: מפתחות ממוינים בכל רמה. בלי זה, אותו תוכן בסדר
 * מפתחות אחר (למשל אחרי הלוך-חזור דרך jsonb) נותן hash אחר, וכל
 * חתימה הייתה נראית "על נוסח אחר".
 */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export interface HashInput {
  content: AgreementContent;
  requiresGuardian: boolean;
  /** כתובות ההזמנה — "פרטי החותמים". שינוי בהן אחרי חתימה ⇒ גרסה חדשה. */
  invites: { client: string | null; guardian: string | null };
}

/** טביעת אצבע של מה שנחתם: הנוסח, הטבלה ופרטי החותמים שהוזמנו. */
export function hashAgreement(input: HashInput): string {
  return createHash("sha256").update(canonical(input)).digest("hex");
}

export function sha256Hex(data: Buffer | Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

/** טוקן הזמנה: 32 בתים אקראיים. נשמר במסד רק ה-hash שלו. */
export function newInviteToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(`agreement-invite:${token}`).digest("hex");
}

/** טוקן תקין במבנה — מסנן ערכי זבל לפני פנייה למסד. */
export function isWellFormedToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{40,60}$/.test(token);
}
