import { NextResponse } from "next/server";
import { getAgreementAdmin } from "@/lib/agreements/auth";
import { getAgreement } from "@/lib/agreements/repo";
import { SignInput, clientIp, signAgreement } from "@/lib/agreements/sign";

/** חתימת ספק השירות — מחשבון המנהל המחובר בלבד (role = admin). */
export const maxDuration = 60;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAgreementAdmin();
  if (!user) return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });

  const { id } = await params;
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  }
  const parsed = SignInput.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "פרטים חסרים" }, { status: 400 });
  }

  const bundle = await getAgreement(id);
  const signer = bundle?.signers.find((s) => s.role === "provider");
  if (!bundle || !signer) return NextResponse.json({ error: "ההסכם לא נמצא" }, { status: 404 });

  const outcome = await signAgreement({
    agreement: bundle.agreement,
    signer,
    input: parsed.data,
    companyRequired: true,
    ip: clientIp(request.headers),
    userAgent: request.headers.get("user-agent"),
    userId: user.id,
    actor: user.email ?? user.id,
  });

  if (!outcome.ok) {
    const status = outcome.code === "invalid" ? 400 : outcome.code === "server" ? 500 : 409;
    return NextResponse.json({ error: outcome.error, code: outcome.code }, { status });
  }
  return NextResponse.json(outcome);
}
