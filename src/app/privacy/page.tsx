import type { Metadata } from "next";
import Link from "next/link";
import { getContactDetails } from "@/lib/repo/settings";
import { CookiePreferencesButton } from "@/components/analytics/CookiePreferencesButton";

export const metadata: Metadata = { title: "מדיניות פרטיות", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const contact = await getContactDetails();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="mb-6 font-display text-3xl text-ink-900">מדיניות פרטיות</h1>
      <div className="space-y-5 text-base leading-relaxed text-ink-600">
        <p>אנחנו אוספים רק את המידע הדרוש כדי להפעיל את השירות: פרטי חשבון, פרטי עסק שנרשמים, ופניות שאתם שולחים לעסקים.</p>
        <div>
          <h2 className="mb-2 text-ink-900">מה נשמר</h2>
          <ul className="list-inside list-disc space-y-1.5">
            <li>פרטי חשבון (שם, אימייל) שנוצרים בהרשמה</li>
            <li>פרטי עסק שבעל עסק בוחר לפרסם</li>
            <li>פניות (שם, טלפון, הודעה) שגולש שולח דרך טופס יצירת קשר לעסק</li>
            <li>נתוני שימוש אנונימיים לצורך שיפור החיפוש והשירות — רק אם אישרתם עוגיות מדידה (ראו למטה)</li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-ink-900">שיתוף מידע</h2>
          <p>פרטי פנייה שאתם שולחים לעסק מועברים לאותו עסק בלבד, לצורך יצירת קשר. איננו מוכרים מידע אישי לצד שלישי.</p>
        </div>
        <section id="cookies" className="surface-card scroll-mt-[calc(var(--spacing-header)+16px)] p-5 sm:p-6">
          <h2 className="mb-2 text-ink-900">עוגיות ומדידה</h2>
          <p className="mb-3">
            האתר משתמש בעוגיות חיוניות בלבד כברירת מחדל: התחברות לחשבון, אבטחה, הגבלת שליחת טפסים,
            העדפות נגישות ושמירת הבחירה שלכם לגבי עוגיות.
          </p>
          <p className="mb-3">
            מדידת שימוש פועלת <strong className="text-ink-900">רק אחרי שאישרתם אותה</strong>. כשהיא מאושרת נאספים באופן
            אנונימי: כניסות לעמודים ומקור התנועה (שם האתר המפנה ופרמטרי קמפיין), חיפושים וחיפושים ללא תוצאות,
            צפיות בעמודי ספקים, לחיצות על טלפון ווואטסאפ של ספקים, לחיצות על מודעות והשלמת הרשמה.
            המדידה מתבצעת במערכת של האתר עצמו, לא אצל צד שלישי, ונשמר בה מזהה אקראי בלבד — ללא שם, טלפון,
            מייל או כתובת IP.
          </p>
          <p className="mb-4">
            הבחירה נשמרת לחצי שנה. ביטול ההסכמה מפסיק את המדידה ומוחק את המזהה האקראי מהדפדפן.
          </p>
          <CookiePreferencesButton className="aqua-capsule inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold" />
        </section>
        <div>
          <h2 className="mb-2 text-ink-900">זכויותיכם</h2>
          <p>
            אתם רשאים לבקש לעיין, לתקן או למחוק את המידע האישי שלכם
            {contact.email ? <> בפנייה למייל <a href={`mailto:${contact.email}`} className="font-bold text-brand-700 hover:text-brand-500">{contact.email}</a></> : " דרך עמוד צור הקשר"}.
          </p>
        </div>
        <p className="text-sm">
          ראו גם <Link href="/terms" className="font-bold text-brand-700 hover:text-brand-500">תנאי השימוש</Link>{" "}
          ו<Link href="/accessibility" className="font-bold text-brand-700 hover:text-brand-500">הצהרת הנגישות</Link>.
        </p>
      </div>
    </div>
  );
}
