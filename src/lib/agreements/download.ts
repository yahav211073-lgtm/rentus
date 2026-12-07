import { NextResponse } from "next/server";
import { pdfFileName } from "./template";
import { readPrivateFile, type AgreementRow } from "./repo";

/**
 * מגיש את העותק הסופי מהבאקט הפרטי דרך השרת — לא URL חתום. כך
 * ההרשאה נבדקת בכל הורדה, ושני הצדדים מקבלים בדיוק את אותו קובץ.
 */
export async function servePdf(agreement: AgreementRow) {
  if (agreement.pdf_status !== "ready" || !agreement.pdf_path) {
    return NextResponse.json({ error: "העותק הסופי עדיין לא מוכן." }, { status: 409 });
  }
  const file = await readPrivateFile(agreement.pdf_path);
  if (!file) return NextResponse.json({ error: "הקובץ לא נמצא באחסון." }, { status: 404 });

  const name = pdfFileName(agreement);
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Content-Length": String(file.length),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(agreement.pdf_sha256 ? { "X-Content-SHA256": agreement.pdf_sha256 } : {}),
    },
  });
}
