"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DEFAULT_BUSINESS_LOGO, LOGO_UPLOAD_TIP } from "@/lib/brand-assets";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { submitBusinessRequest } from "@/app/business/register/actions";
import { HoursFieldset } from "@/components/business/HoursFieldset";
import type { FlatCategory, SimpleCity } from "@/lib/repo/taxonomy";
import { FormNotice } from "@/components/legal/FormNotice";

interface Props {
  categories: FlatCategory[];
  cities: SimpleCity[];
}

/**
 * טופס בקשה להוספת עסק.
 *
 * הטופס נשלח כ-FormData ל-Server Action, שם נבדקים גם הקובץ (סוג
 * וגודל) וגם השדות. בגרסה הקודמת ההעלאה נעשתה מהדפדפן עם
 * accept="image/*" בלבד — כלומר כל קובץ, בכל גודל, נכנס לאחסון.
 * ולידציה בדפדפן היא נוחות; ולידציה בשרת היא ההגנה.
 */
export function RegisterBusinessForm({ categories, cities }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (done) {
    return (
      <section className="rounded-lg border border-success-500/30 bg-success-50 p-7 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-11 w-11 text-success-500" aria-hidden="true" />
        <h2 className="mb-1.5 font-display text-lg text-ink-900">הבקשה נשלחה</h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-600">
          הבקשה נכנסה לתור האישור של הצוות. תקבלו התראה באתר
          ברגע שתתקבל החלטה, ותוכלו לעקוב אחרי הסטטוס מ־
          <Link href="/business/dashboard" className="font-bold text-brand-700 hover:text-brand-500">
            אזור בעלי החברות
          </Link>.
        </p>
      </section>
    );
  }

  return (
    <form
      action={(fd) =>
        startTransition(async () => {
          setError("");
          const res = await submitBusinessRequest(fd);
          if (res.ok) {
            setDone(true);
            router.refresh();
          } else {
            setError(res.error);
          }
        })
      }
      className="space-y-5 surface-card p-5 sm:p-6"
    >
      {/* הלוגו אינו חובה: בלי לוגו מוצג הסמל של Rentus, ולוגו שיועלה
          בהמשך מלוח הבקרה מחליף אותו. התמונה הראשית נשארת חובה — היא
          הרקע בראש עמוד החברה. */}
      <ImageUploadField
        name="logo"
        label="לוגו החברה (לא חובה)"
        aspect="1/1"
        fit="contain"
        placeholderUrl={DEFAULT_BUSINESS_LOGO}
        hint="JPG, PNG, WebP או AVIF · עד 5MB"
        tip={LOGO_UPLOAD_TIP}
      />

      <ImageUploadField
        name="cover"
        label="תמונה ראשית של החברה"
        required
        hint="התמונה שתופיע בראש עמוד החברה"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="reg-name" name="name" label="שם החברה" required />
        <Field id="reg-tagline" name="tagline" label="שורת תיאור קצרה" placeholder="במה אתם מתמחים?" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-category" className="mb-1.5 block text-xs font-bold text-ink-600">
            קטגוריה <span className="text-danger-500">*</span>
          </label>
          <select
            id="reg-category" name="category" required
            className="h-11 w-full field-glass px-3.5 text-base"
          >
            <option value="">בחרו קטגוריה</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.parentId ? `— ${c.name}` : c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="reg-city" className="mb-1.5 block text-xs font-bold text-ink-600">עיר</label>
          <select
            id="reg-city" name="city"
            className="h-11 w-full field-glass px-3.5 text-base"
          >
            <option value="">בחרו עיר</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <Field id="reg-address" name="address" label="כתובת" placeholder="רחוב ומספר" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="reg-phone" name="phone" label="טלפון" type="tel" inputMode="tel" placeholder="050-0000000" />
        <Field id="reg-whatsapp" name="whatsapp" label="וואטסאפ" type="tel" inputMode="tel" placeholder="050-0000000" />
        <Field id="reg-email" name="email" label="אימייל" type="email" />
      </div>
      <p className="-mt-3 text-2xs text-ink-500">צריך טלפון או וואטסאפ אחד לפחות כדי שנוכל לחזור אליכם.</p>

      <HoursFieldset />

      <div>
        <label htmlFor="reg-description" className="mb-1.5 block text-xs font-bold text-ink-600">תיאור החברה</label>
        <textarea
          id="reg-description" name="description" rows={4}
          className="w-full field-glass px-3.5 py-2.5 text-base placeholder:text-ink-400"
          placeholder="במה אתם עוסקים ומה מייחד אתכם"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink-700">
        <input type="checkbox" name="rights" value="1" required className="mt-1 h-5 w-5 shrink-0 accent-brand-700" />
        <span>
          אני מוסמך/ת לפעול בשם החברה, הפרטים נכונים, ויש לנו זכות להשתמש בלוגו ובתמונות. אני מאשר/ת לפרסם אותם באתר לפי{" "}
          <Link href="/terms" className="font-bold text-brand-700 underline underline-offset-2">תנאי השימוש</Link>.
        </span>
      </label>
      <FormNotice purpose="לבדוק את הבקשה ולפרסם את החברה" shared="אחרי האישור פרטי החברה יוצגו לכולם." />

      <Button
        type="submit" variant="accent" size="lg" fullWidth
        loading={pending}
        icon={<Send className="h-4.5 w-4.5" />}
      >
        שליחת הבקשה לאישור
      </Button>

      {error && <p role="alert" className="text-sm font-semibold text-danger-500">{error}</p>}
    </form>
  );
}

function Field({
  id, name, label, type = "text", required, ...rest
}: {
  id: string; name: string; label: string; type?: string; required?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-ink-600">
        {label}
        {required && <span className="text-danger-500"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        className="h-11 w-full field-glass px-3.5 text-base placeholder:text-ink-400"
        {...rest}
      />
    </div>
  );
}
