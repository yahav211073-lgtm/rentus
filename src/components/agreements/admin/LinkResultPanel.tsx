"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { ROLE_LABEL } from "@/lib/agreements/template";
import type { LinkResult } from "@/app/admin/agreements/actions";

/** מציג קישורי חתימה פעם אחת, עם העתקה. המסד שומר רק hash — אי אפשר לשחזר אותם אחר כך. */
export function CopyLink({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold text-ink-800">{label}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input readOnly value={url} dir="ltr" aria-label={label} onFocus={(e) => e.currentTarget.select()} className="h-11 w-full min-w-0 rounded-md border border-ink-300 bg-ink-50 px-3 text-left text-sm text-ink-800" />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand-800 px-4 text-sm font-bold text-white hover:bg-brand-700"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "הועתק" : "העתקה"}
        </button>
      </div>
    </div>
  );
}

export function LinkResultPanel({ state, showOpen = true }: { state: LinkResult | null; showOpen?: boolean }) {
  if (!state) return null;
  if (!state.ok) return <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 font-semibold text-danger-700">{state.error}</p>;
  return (
    <div role="status" className="space-y-3 rounded-lg border border-success-500/40 bg-success-50 p-4">
      {state.note && <p className="font-semibold text-ink-800">{state.note}</p>}
      {state.links && state.links.length > 0 && (
        <>
          <p className="text-sm text-ink-700">
            שלחו כל קישור לחותם שלו (וואטסאפ / מייל). <strong>הקישורים מוצגים פעם אחת בלבד</strong> — אם יאבדו, אפשר ליצור קישור חדש ממסך ההסכם.
          </p>
          {state.links.map((l) => (
            <CopyLink key={l.role} url={l.url} label={`קישור חתימה — ${ROLE_LABEL[l.role]}`} />
          ))}
        </>
      )}
      {showOpen && state.agreementId && (
        <Link href={`/admin/agreements/${state.agreementId}`} className="inline-block font-semibold text-brand-700 underline">
          למסך ההסכם
        </Link>
      )}
    </div>
  );
}
