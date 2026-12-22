import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "חדשות ההשכרה",
  description: "חדשות ועדכונים מעולם ההשכרות בישראל.",
  alternates: { canonical: "/news" },
};

/**
 * חדשות ההשכרה — מקום שמור. עדיין אין מקור תוכן, ולכן העמוד מציג
 * מצב ריק ולא כתבות מומצאות. כשיהיה מקור (טבלה/פיד) מחברים אותו כאן.
 */
export default function NewsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="mb-2 font-display text-3xl text-ink-900 sm:text-4xl">חדשות ההשכרה</h1>
      <p className="mb-8 text-ink-500">עדכונים, מגמות וחידושים מעולם ההשכרות בישראל.</p>
      <div className="surface-card flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700">
          <Newspaper className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-lg font-bold text-ink-900">הכתבות הראשונות בדרך</p>
        <p className="max-w-sm text-sm text-ink-500">בינתיים אפשר לקרוא את המדריכים שלנו.</p>
        <ButtonLink href="/blog" variant="primary">למדריכים</ButtonLink>
      </div>
    </div>
  );
}
