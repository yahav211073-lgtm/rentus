import { NextResponse } from "next/server";
import { servePdf } from "@/lib/agreements/download";
import { findSignerByToken, logEvent } from "@/lib/agreements/repo";

/**
 * הורדת העותק הסופי לחותם, דרך אותו קישור אישי שבו חתם.
 * רק חותם שחתם בפועל, ורק על הגרסה שהושלמה. תוקף ההזמנה חל על
 * החתימה עצמה, לא על הורדת העותק של מי שכבר חתם.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findSignerByToken(token);
  if (!found || !found.signer.signed_at) {
    return NextResponse.json({ error: "הקישור אינו תקף." }, { status: 404 });
  }
  if (found.agreement.status !== "completed") {
    return NextResponse.json({ error: "ההסכם עדיין ממתין לחתימות נוספות." }, { status: 409 });
  }
  const res = await servePdf(found.agreement);
  if (res.ok) await logEvent(found.agreement, "pdf_downloaded", { actor: found.signer.invite_email ?? found.signer.role, signer: found.signer });
  return res;
}
