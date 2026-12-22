import type { Metadata } from "next";
import { getBrandSettings } from "@/lib/repo/branding";
import { LegalLink, LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "מדיניות ביקורות", alternates: { canonical: "/review-policy" } };

export default async function ReviewPolicyPage() {
  const brand = await getBrandSettings();

  return (
    <LegalPage title="מדיניות ביקורות">
      <p>כך נכתבות, נבדקות ומוסרות ביקורות ב-{brand.name}.</p>
      <LegalSection title="איך זה עובד">
        <LegalList items={[
          "רק מי שמחובר לחשבון יכול לכתוב ביקורת, וביקורת אחת לכל חברה.",
          "כל ביקורת נבדקת לפני הפרסום. ביקורת שנראית מזויפת, פוגענית, מפרה פרטיות או לא רלוונטית לא תאושר.",
          "איננו מאמתים שהכותב אכן שכר מהחברה. הביקורת היא דעתו של הכותב.",
          "הדירוג הממוצע מחושב מהביקורות שאושרו בלבד.",
          "חברה אינה יכולה לערוך או למחוק ביקורת, ואינה יכולה לשלם לנו כדי להסיר אותה.",
        ]} />
      </LegalSection>
      <LegalSection title="מה אסור">
        <p>
          אסור לכתוב ביקורת על חברה שלכם או של מתחרה בלי לגלות זאת, לכתוב תמורת תשלום או הטבה, להתחזות לאדם אחר או לפרסם
          פרטים אישיים, איומים או האשמות שאינכם יודעים שהן נכונות.
        </p>
      </LegalSection>
      <LegalSection title="דיווח ותגובה">
        <p>
          חשבתם שביקורת מפרה את המדיניות, או שאתם בעלי החברה ורוצים להגיב? <LegalLink href="/contact?subject=review">שלחו לנו דיווח</LegalLink>
          {" "}עם שם החברה ותוכן הביקורת. נבדוק, ונסיר ביקורת רק אם היא מפרה את המדיניות או את הדין.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
