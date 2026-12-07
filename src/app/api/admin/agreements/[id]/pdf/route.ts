import { NextResponse } from "next/server";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { servePdf } from "@/lib/agreements/download";
import { finalizeAgreementPdf } from "@/lib/agreements/pdf";
import { getAgreement, logEvent } from "@/lib/agreements/repo";

export const maxDuration = 60;

/** הורדת העותק הסופי — מנהל. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAgreementAdmin();
  if (!user) return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  const { id } = await params;
  const bundle = await getAgreement(id);
  if (!bundle) return NextResponse.json({ error: "ההסכם לא נמצא" }, { status: 404 });
  const res = await servePdf(bundle.agreement);
  if (res.ok) await logEvent(bundle.agreement, "pdf_downloaded", { actor: user.email ?? user.id, meta: { by: "admin" } });
  return res;
}

/** הפקה ידנית / הפקה מחדש (אם ההפקה האוטומטית נכשלה). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAgreementAdmin();
  if (!user) return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  const { id } = await params;
  const force = new URL(request.url).searchParams.get("force") === "1";
  const result = await finalizeAgreementPdf(id, { force, actor: user.email ?? user.id });
  return NextResponse.json(result, { status: result.ok ? 200 : result.busy ? 409 : 500 });
}
