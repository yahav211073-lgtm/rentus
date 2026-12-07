import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { findSignerByToken, isTokenExpired } from "@/lib/agreements/repo";
import { SignInput, clientIp, signAgreement } from "@/lib/agreements/sign";

/**
 * חתימה דרך קישור הזמנה (לקוח / הורה-אפוטרופוס).
 *
 * מי החותם נקבע אך ורק לפי הטוקן: התפקיד, ההסכם והגרסה נקראים מהשורה
 * שה-hash של הטוקן מצביע עליה, לא מהקלט. כתובת ההזמנה (invite_email)
 * נשארת כפי שהיא; המייל שהחותם ממלא נשמר בנפרד (contact_email).
 *
 * maxDuration גבוה: כשזו החתימה האחרונה, באותה בקשה מופק ה-PDF.
 */
export const maxDuration = 60;

const Body = SignInput.extend({ token: z.string().min(10).max(100) });

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "פרטים חסרים" }, { status: 400 });
  }

  const ip = clientIp(request.headers);
  if (!(await checkRateLimit(`agreement-sign:${ip ?? "unknown"}`, { max: 20, windowMinutes: 15 }))) {
    return NextResponse.json({ error: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  const { token, ...input } = parsed.data;
  const found = await findSignerByToken(token);
  if (!found || found.signer.role === "provider") {
    return NextResponse.json({ error: "הקישור אינו תקף." }, { status: 404 });
  }
  if (!found.signer.signed_at && isTokenExpired(found.signer)) {
    return NextResponse.json({ error: "תוקף הקישור פג. בקשו מינאי קישור חדש." }, { status: 410 });
  }

  const outcome = await signAgreement({
    agreement: found.agreement,
    signer: found.signer,
    input,
    companyRequired: found.signer.role === "client",
    ip,
    userAgent: request.headers.get("user-agent"),
    userId: null,
    actor: found.signer.invite_email ?? found.signer.role,
  });

  if (!outcome.ok) {
    const status = outcome.code === "invalid" ? 400 : outcome.code === "server" ? 500 : 409;
    return NextResponse.json({ error: outcome.error, code: outcome.code }, { status });
  }
  return NextResponse.json(outcome);
}
