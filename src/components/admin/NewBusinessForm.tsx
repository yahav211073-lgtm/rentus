"use client";

import { HoursFieldset } from "@/components/business/HoursFieldset";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { createBusinessAdmin } from "@/app/admin/businesses/actions";
import type { FlatCategory, SimpleCity } from "@/lib/repo/taxonomy";
import { CategoryMultiSelect } from "@/components/admin/CategoryMultiSelect";
import { CityCombobox } from "@/components/admin/CityCombobox";
import { DEFAULT_BUSINESS_LOGO, LOGO_UPLOAD_TIP } from "@/lib/brand-assets";

/**
 * הוספת עסק ידנית מהניהול.
 *
 * הטופס נשלח כ-FormData ישירות ל-Server Action, והוולידציה של
 * התמונה (סוג, גודל) קורית בשרת. גרסה קודמת בנתה אובייקט ידנית
 * והעלתה את הקובץ בלי בדיקה — כלומר כל קובץ שהמשתמש בחר, בכל גודל,
 * נכנס לאחסון.
 */
export function NewBusinessForm({
  categories, cities,
}: { categories: FlatCategory[]; cities: SimpleCity[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  return (
    <form
      action={(fd) =>
        startTransition(async () => {
          setError("");
          const result = await createBusinessAdmin(fd);
          if (result.ok && result.businessId) {
            const warn = "warning" in result && result.warning ? `?warning=${encodeURIComponent(result.warning)}` : "";
            router.push(`/admin/businesses/${result.businessId}${warn}`);
          } else setError(("error" in result && result.error) || "השמירה נכשלה.");
        })
      }
      className="max-w-2xl space-y-4 rounded-lg border border-ink-200/70 bg-white p-6"
    >
      <p className="text-sm text-ink-500">
        שימוש טיפוסי: דיברתם בטלפון עם לקוח שפנה, ואתם בונים לו את הפרופיל בעצמכם.
        רק שם העסק הוא שדה חובה.
      </p>

      {/* הלוגו אינו חובה: בלי לוגו מוצג הסמל של Rentus, ולוגו שיועלה
          בהמשך מחליף אותו בכל האתר. */}
      <ImageUploadField
        name="logo"
        label="לוגו (לא חובה)"
        aspect="1/1"
        fit="contain"
        placeholderUrl={DEFAULT_BUSINESS_LOGO}
        hint="JPG, PNG, WebP או AVIF · עד 5MB"
        tip={LOGO_UPLOAD_TIP}
      />

      <ImageUploadField
        name="cover"
        label="תמונת שער (לא חובה)"
        hint="התמונה הרחבה בראש עמוד העסק"
      />


      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="שם העסק" required />
        <Field name="tagline" label="שורת תיאור קצרה" />
      </div>

      <div>
        <label htmlFor="new-description" className="mb-1.5 block text-xs font-bold text-ink-600">תיאור</label>
        <textarea
          id="new-description" name="description" rows={3}
          className="w-full rounded-xs border border-ink-200 px-3.5 py-2.5 text-base outline-none focus:border-brand-400"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="address" label="כתובת" />
        <div>
          <label htmlFor="new-city" className="mb-1.5 block text-xs font-bold text-ink-600">עיר</label>
          <CityCombobox id="new-city" cities={cities} />
        </div>
      </div>

      <CategoryMultiSelect categories={categories} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="phone" label="טלפון" type="tel" />
        <Field name="whatsapp" label="וואטסאפ" type="tel" />
        <Field name="email" label="אימייל" type="email" />
      </div>

      {/* שעות פעילות בטופס היצירה ולא רק במסך העריכה: הן אחד
          התנאים לאימות, ובלעדיהן כל עסק שנוצר מהניהול היה נשאר
          לא-מאומת עד שמישהו חוזר ופותח אותו שוב. */}
      <HoursFieldset />

      {/* פרסום ואימות — שתי החלטות נפרדות. חברה מפורסמת מופיעה באתר
          גם בלי תג "מאומת"; התג מסמן רק שהפרטים נבדקו. */}
      <fieldset className="space-y-2 rounded-xs border border-ink-200 bg-ink-50 p-3">
        <legend className="px-1 text-xs font-bold text-ink-600">פרסום ואימות</legend>
        <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink-700">
          <input type="checkbox" name="publish" defaultChecked className="h-4 w-4 accent-brand-700" />
          לפרסם באתר מיד
          <span className="text-2xs font-normal text-ink-400">(בלי סימון — נשמר כטיוטה)</span>
        </label>
        <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink-700">
          <input type="checkbox" name="isVerified" className="h-4 w-4 accent-brand-700" />
          פרטי הקשר נבדקו
          <span className="text-2xs font-normal text-ink-400">(תג אמון — לא חובה)</span>
        </label>
      </fieldset>

      <Button type="submit" variant="primary" size="lg" loading={pending} icon={<Save className="h-4.5 w-4.5" />}>
        יצירת העסק
      </Button>
      {error && <p role="alert" className="text-sm font-semibold text-danger-500">{error}</p>}
    </form>
  );
}

function Field({
  name, label, type = "text", required,
}: { name: string; label: string; type?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={`new-${name}`} className="mb-1.5 block text-xs font-bold text-ink-600">
        {label}
        {required && <span className="text-danger-500"> *</span>}
      </label>
      <input
        id={`new-${name}`} name={name} type={type} required={required}
        className="h-11 w-full rounded-xs border border-ink-200 px-3.5 text-base outline-none focus:border-brand-400"
      />
    </div>
  );
}
