"use client";

import { useActionState, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createAgreementAction } from "@/app/admin/agreements/actions";
import { LinkResultPanel } from "./LinkResultPanel";

export const fieldCls =
  "block h-11 w-full rounded-md border border-ink-300 bg-white px-3 text-base text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export function CreateAgreementForm() {
  const [state, action, pending] = useActionState(createAgreementAction, null);
  const [guardian, setGuardian] = useState(false);

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="clientEmail" className="mb-1 block font-semibold text-ink-800">מייל הלקוח (גלעד) — אליו נשלחת ההזמנה</label>
          <input id="clientEmail" name="clientEmail" type="email" dir="ltr" required className={`${fieldCls} text-left`} autoComplete="off" />
        </div>
        <label className="flex items-start gap-3 rounded-md border border-ink-200 p-3">
          <input type="checkbox" name="requiresGuardian" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} className="mt-1 h-5 w-5 accent-brand-800" />
          <span>
            <span className="font-semibold text-ink-800">נדרשת חתימת הורה או אפוטרופוס של ספק השירות</span>
            <span className="block text-sm text-ink-600">תיווצר הזמנה נפרדת, וההסכם יושלם רק אחרי שכל החתימות יתקבלו.</span>
          </span>
        </label>
        {guardian && (
          <div>
            <label htmlFor="guardianEmail" className="mb-1 block font-semibold text-ink-800">מייל ההורה / האפוטרופוס</label>
            <input id="guardianEmail" name="guardianEmail" type="email" dir="ltr" required className={`${fieldCls} text-left`} autoComplete="off" />
          </div>
        )}
        <div>
          <label htmlFor="expiresDays" className="mb-1 block font-semibold text-ink-800">תוקף הקישור</label>
          <select id="expiresDays" name="expiresDays" defaultValue="14" className={fieldCls}>
            <option value="3">3 ימים</option>
            <option value="7">7 ימים</option>
            <option value="14">14 ימים</option>
            <option value="30">30 ימים</option>
          </select>
        </div>
        <button type="submit" disabled={pending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-strong)] px-6 font-bold text-white hover:bg-[var(--accent-stronger)] disabled:opacity-60 sm:w-auto">
          {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
          יצירת הסכם וקישור לחתימה
        </button>
      </form>
      <LinkResultPanel state={state} />
    </div>
  );
}
