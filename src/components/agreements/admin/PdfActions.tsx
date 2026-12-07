"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { DownloadShare } from "../DownloadShare";

/** הורדה + הפקה ידנית/מחדש של העותק הסופי. */
export function PdfActions({ agreementId, status, error, fileName }: { agreementId: string; status: string; error: string | null; fileName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function generate(force: boolean) {
    if (busy) return;
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/admin/agreements/${agreementId}/pdf${force ? "?force=1" : ""}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(data.ok ? "העותק הופק ונשמר." : data.error ?? "ההפקה נכשלה");
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "ready" && <DownloadShare url={`/api/admin/agreements/${agreementId}/pdf`} fileName={fileName} />}
        {(status === "none" || status === "failed" || status === "generating") && (
          <button type="button" onClick={() => generate(false)} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand-800 px-5 font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-5 w-5" aria-hidden="true" />} הפקת העותק הסופי
          </button>
        )}
        {status === "ready" && (
          <button type="button" onClick={() => generate(true)} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-lg border border-ink-300 bg-white px-4 font-semibold text-ink-700 hover:border-brand-300 disabled:opacity-60">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-5 w-5" aria-hidden="true" />} הפקה מחדש
          </button>
        )}
      </div>
      {status === "failed" && error && <p role="alert" className="text-sm font-semibold text-danger-700">ההפקה האחרונה נכשלה: {error}</p>}
      {msg && <p role="status" className="text-sm text-ink-700">{msg}</p>}
    </div>
  );
}
