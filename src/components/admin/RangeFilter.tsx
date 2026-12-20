"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { RANGE_LABEL, type RangeKey } from "@/lib/admin/range";

/** סינון טווח: היום / השבוע / החודש / השנה / טווח מותאם. מצב ה-URL הוא מקור האמת. */
const KEYS: RangeKey[] = ["day", "week", "month", "year", "custom"];

export function RangeFilter({ active, from, to }: { active: RangeKey; from: string; to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [showCustom, setShowCustom] = useState(active === "custom");
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);

  function go(next: Record<string, string>) {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(next)) q.set(k, v);
    if (next.range !== "custom") { q.delete("from"); q.delete("to"); }
    start(() => router.push(`${pathname}?${q.toString()}`, { scroll: false }));
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <div role="group" aria-label="טווח זמן" className="adm-card flex items-center gap-0.5 rounded-full p-1">
        {KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={active === k}
            onClick={() => (k === "custom" ? setShowCustom((v) => !v) : (setShowCustom(false), go({ range: k })))}
            className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-all",
              active === k ? "bg-gradient-to-b from-brand-600 to-brand-900 text-white shadow-md" : "text-ink-500 hover:text-ink-900")}>
            {k === "custom" && <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
            {RANGE_LABEL[k]}
          </button>
        ))}
      </div>
      {showCustom && (
        <form className="adm-card flex flex-wrap items-center gap-2 rounded-full p-1 ps-4"
          onSubmit={(e) => { e.preventDefault(); if (f && t) go({ range: "custom", from: f, to: t }); }}>
          <label className="text-xs text-ink-500">מתאריך
            <input type="date" value={f} max={t || undefined} onChange={(e) => setF(e.target.value)} required
              className="ms-1.5 h-9 rounded-full bg-ink-50 px-3 text-xs text-ink-900" /></label>
          <label className="text-xs text-ink-500">עד
            <input type="date" value={t} min={f || undefined} onChange={(e) => setT(e.target.value)} required
              className="ms-1.5 h-9 rounded-full bg-ink-50 px-3 text-xs text-ink-900" /></label>
          <button type="submit" className="adm-btn adm-btn-primary !min-h-9 !px-4 text-xs">החלה</button>
        </form>
      )}
      {pending && <span role="status" className="text-xs text-ink-400">טוען…</span>}
    </div>
  );
}
