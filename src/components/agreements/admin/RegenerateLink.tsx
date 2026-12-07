"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { regenerateLinkAction } from "@/app/admin/agreements/actions";
import { LinkResultPanel } from "./LinkResultPanel";

export function RegenerateLink({ signerId, role }: { signerId: string; role: "client" | "guardian" }) {
  const [state, action, pending] = useActionState(regenerateLinkAction, null);
  return (
    <div className="space-y-2">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="signerId" value={signerId} />
        <input type="hidden" name="role" value={role} />
        <select name="expiresDays" defaultValue="14" aria-label="תוקף הקישור החדש" className="h-10 rounded-md border border-ink-300 bg-white px-2 text-sm">
          <option value="3">3 ימים</option>
          <option value="7">7 ימים</option>
          <option value="14">14 ימים</option>
          <option value="30">30 ימים</option>
        </select>
        <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-1.5 rounded-md border border-ink-300 bg-white px-3 text-sm font-semibold text-ink-700 hover:border-brand-300 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} aria-hidden="true" /> קישור חדש
        </button>
      </form>
      <LinkResultPanel state={state} showOpen={false} />
    </div>
  );
}
