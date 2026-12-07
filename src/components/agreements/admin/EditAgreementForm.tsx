"use client";

import { useActionState, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveAgreementChangesAction } from "@/app/admin/agreements/actions";
import type { AgreementContent } from "@/lib/agreements/template";
import { fieldCls } from "./CreateAgreementForm";
import { LinkResultPanel } from "./LinkResultPanel";

interface Props {
  agreementId: string;
  content: AgreementContent;
  clientEmail: string;
  guardianEmail: string;
  requiresGuardian: boolean;
  hasSignatures: boolean;
}

export function EditAgreementForm(p: Props) {
  const [state, action, pending] = useActionState(saveAgreementChangesAction, null);
  const [guardian, setGuardian] = useState(p.requiresGuardian);
  const services = [...p.content.services, ...Array(Math.max(0, 3 - p.content.services.length)).fill({ name: "", included: "", price: "" })];

  return (
    <div className="space-y-5">
      {p.hasSignatures && (
        <p className="rounded-md bg-warning-50 px-3 py-2 font-semibold text-warning-700">
          כבר יש חתימות על הגרסה הזו. שמירת שינוי תיצור גרסה חדשה עם קישורים חדשים, וכל הצדדים יצטרכו לחתום מחדש.
        </p>
      )}
      <form action={action} className="space-y-5">
        <input type="hidden" name="agreementId" value={p.agreementId} />
        <fieldset className="space-y-3 rounded-lg border border-ink-200 p-4">
          <legend className="px-1 font-bold text-ink-900">פרטי ההתקשרות</legend>
          {([
            ["providerLine", "ספק השירות", p.content.providerLine],
            ["clientName", "הלקוח", p.content.clientName],
            ["site", "אתר", p.content.site],
            ["siteEndDate", "סיום ניהול האתר", p.content.siteEndDate],
          ] as const).map(([name, label, value]) => (
            <div key={name}>
              <label htmlFor={name} className="mb-1 block text-sm font-semibold text-ink-800">{label}</label>
              <input id={name} name={name} defaultValue={value} className={fieldCls} />
            </div>
          ))}
        </fieldset>

        <fieldset className="space-y-3 rounded-lg border border-ink-200 p-4">
          <legend className="px-1 font-bold text-ink-900">גוף ההסכם</legend>
          <label htmlFor="paragraphs" className="block text-sm text-ink-600">פסקה ריקה (שורה ריקה) מפרידה בין סעיפים.</label>
          <textarea id="paragraphs" name="paragraphs" rows={10} defaultValue={p.content.paragraphs.join("\n\n")} className="block w-full rounded-md border border-ink-300 bg-white p-3 text-base leading-relaxed text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200" />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-ink-200 p-4">
          <legend className="px-1 font-bold text-ink-900">טבלת שירותים ותמחור</legend>
          {services.map((s, i) => (
            <div key={i} className="grid gap-2 rounded-md bg-ink-50 p-3 sm:grid-cols-[1fr_2fr_1fr]">
              <input name={`service_${i}_name`} defaultValue={s.name} placeholder="שירות" aria-label={`שירות ${i + 1} — שם`} className={fieldCls} />
              <textarea name={`service_${i}_included`} defaultValue={s.included} placeholder="מה כלול" aria-label={`שירות ${i + 1} — מה כלול`} rows={2} className="block w-full rounded-md border border-ink-300 bg-white p-2 text-base text-ink-900" />
              <input name={`service_${i}_price`} defaultValue={s.price} placeholder="מחיר" aria-label={`שירות ${i + 1} — מחיר`} className={fieldCls} />
            </div>
          ))}
          <div>
            <label htmlFor="totalPrice" className="mb-1 block text-sm font-semibold text-ink-800">סה״כ</label>
            <input id="totalPrice" name="totalPrice" defaultValue={p.content.totalPrice} className={fieldCls} />
          </div>
        </fieldset>

        <fieldset className="space-y-3 rounded-lg border border-ink-200 p-4">
          <legend className="px-1 font-bold text-ink-900">חותמים</legend>
          <div>
            <label htmlFor="clientEmail" className="mb-1 block text-sm font-semibold text-ink-800">מייל ההזמנה של הלקוח</label>
            <input id="clientEmail" name="clientEmail" type="email" dir="ltr" required defaultValue={p.clientEmail} className={`${fieldCls} text-left`} />
          </div>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="requiresGuardian" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} className="mt-1 h-5 w-5 accent-brand-800" />
            <span className="font-semibold text-ink-800">נדרשת חתימת הורה או אפוטרופוס</span>
          </label>
          {guardian && (
            <div>
              <label htmlFor="guardianEmail" className="mb-1 block text-sm font-semibold text-ink-800">מייל ההורה / האפוטרופוס</label>
              <input id="guardianEmail" name="guardianEmail" type="email" dir="ltr" required defaultValue={p.guardianEmail} className={`${fieldCls} text-left`} />
            </div>
          )}
          <div>
            <label htmlFor="expiresDays" className="mb-1 block text-sm font-semibold text-ink-800">תוקף קישורים חדשים (אם תיווצר גרסה)</label>
            <select id="expiresDays" name="expiresDays" defaultValue="14" className={fieldCls}>
              <option value="7">7 ימים</option>
              <option value="14">14 ימים</option>
              <option value="30">30 ימים</option>
            </select>
          </div>
        </fieldset>

        <button type="submit" disabled={pending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-6 font-bold text-white hover:bg-brand-700 disabled:opacity-60 sm:w-auto">
          {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Save className="h-5 w-5" aria-hidden="true" />} שמירת שינויים
        </button>
      </form>
      <LinkResultPanel state={state} />
    </div>
  );
}
