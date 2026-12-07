/**
 * תוכן ההסכם — מבנה נתונים, לא HTML.
 *
 * הנוסח כאן מועתק מקובץ ה-PDF המקורי "RIMOV-Rentus-Agreement" מילה
 * במילה. השינוי המבני היחיד: טבלת "שירותים ותמחור" עברה אל אחרי אזור
 * החתימות, כטבלה האחרונה במסמך. סעיף הסה״כ והקיזוז נשאר בגוף ההסכם.
 *
 * התוכן נשמר כ-jsonb בכל גרסה (agreements.content). מה שנחתם הוא
 * בדיוק מה ששמור בשורה — לא מה שכתוב בקובץ הזה ברגע ההורדה. הקובץ
 * הזה הוא רק ברירת המחדל להסכם חדש.
 */

export type SignerRole = "client" | "provider" | "guardian";

export interface AgreementService {
  name: string;
  included: string;
  price: string;
}

export interface AgreementContent {
  docTitle: string;
  subtitle: string;
  partiesHeading: string;
  providerLine: string;
  clientName: string;
  site: string;
  siteEndDate: string;
  bodyHeading: string;
  paragraphs: string[];
  signaturesHeading: string;
  signatureLabels: Record<SignerRole, string>;
  servicesHeading: string;
  services: AgreementService[];
  totalLabel: string;
  totalPrice: string;
  footerStart: string;
  footerEnd: string;
}

export const DEFAULT_AGREEMENT_TITLE = "הסכם עבודה — RIMOV Technologies × Rentus";

export const DEFAULT_AGREEMENT_CONTENT: AgreementContent = {
  docTitle: "הסכם עבודה למתן שירותים",
  subtitle: "ניהול אתר ופנייה יזומה לעסקים | Rentus",
  partiesHeading: "פרטי ההתקשרות",
  providerLine: "ינאי מזרחי | RIMOV Technologies",
  clientName: "גלעד שעשוע",
  site: "rentus.co.il",
  siteEndDate: "1 בינואר 2027",
  bodyHeading: "תשלום, הוספת עסקים והמשך עבודה",
  paragraphs: [
    "סה״כ לשני השירותים: 398 ₪. כל תשלום שכבר שולם יקוזז מהשירות שעבורו שולם. הארכת הניהול או סבב פניות נוסף טעונים אישור מראש בכתב.",
    "הוספת עסקים: ינאי יעביר לגלעד לאישור את נוסח הפנייה לפני השליחה. לעסקים שהסכימו, ינאי יעביר לגלעד את פרטי העסק ואת האישור בכתב. גלעד יעלה את העסקים לאתר. העלאה על ידי ינאי תתומחר מראש אם תתבקש. מספר הפניות הוא יעד, ומספר המצטרפים תלוי בתגובות העסקים.",
    "גלעד יספק את הגישה והחומרים הדרושים לניהול האתר. פיתוח חדש, שינויים מהותיים ועלויות של שירותים חיצוניים יתומחרו בנפרד ויבוצעו לאחר אישור בכתב.",
  ],
  signaturesHeading: "חתימות",
  signatureLabels: {
    client: "שם וחתימת הלקוח",
    provider: "חתימת ספק השירות",
    guardian: "שם וחתימת הורה או אפוטרופוס של ספק השירות, ככל שנדרש",
  },
  servicesHeading: "שירותים ותמחור",
  services: [
    {
      name: "פנייה יזומה",
      included:
        "איתור ופנייה במייל לכ־300 עד 350 עסקי השכרה רלוונטיים, ריכוז התשובות והעברת פרטי העסקים שהסכימו לפרסום.",
      price: "199 ₪ לסבב אחד",
    },
    {
      name: "ניהול האתר",
      included:
        "תחזוקה שוטפת, טיפול בתקלות, עדכוני תוכן ושיפורי תצוגה ותפקוד לפי תיאום עד 1 בינואר 2027.",
      price: "199 ₪ לתקופה",
    },
  ],
  totalLabel: "סה״כ לשני השירותים",
  totalPrice: "398 ₪",
  footerStart: "הסכם עבודה | Rentus",
  footerEnd: "RIMOV TECHNOLOGIES",
};

/** שם הקובץ של העותק הסופי — זהה בהורדה מהניהול ומהקישור האישי. */
export function pdfFileName(agreement: { version: number; id: string }) {
  return `RIMOV-Rentus-Agreement-v${agreement.version}-${agreement.id.slice(0, 8)}.pdf`;
}

export const ROLE_LABEL: Record<SignerRole, string> = {
  client: "הלקוח",
  provider: "ספק השירות",
  guardian: "הורה / אפוטרופוס",
};

/** סדר הופעת החתימות במסמך — כמו במקור: לקוח, ספק, הורה. */
export const SIGNER_ORDER: SignerRole[] = ["client", "provider", "guardian"];

export const STATUS_LABEL: Record<string, string> = {
  pending: "ממתין לחתימות",
  completed: "הושלם",
  superseded: "הוחלף בגרסה חדשה",
  cancelled: "בוטל",
};

export const EVENT_LABEL: Record<string, string> = {
  created: "ההסכם נוצר והופקו קישורים",
  version_created: "נוצרה גרסה חדשה",
  content_updated: "הנוסח עודכן (לפני חתימות)",
  link_regenerated: "נוצר קישור חדש",
  viewed: "הקישור נפתח לראשונה",
  signed: "נחתם",
  completed: "כל החתימות התקבלו — ההסכם הושלם",
  pdf_generated: "העותק הסופי הופק ונשמר",
  pdf_regenerated: "העותק הסופי הופק מחדש",
  pdf_failed: "הפקת העותק נכשלה",
  pdf_downloaded: "העותק הורד",
  superseded: "הוחלף בגרסה חדשה",
  cancelled: "בוטל",
};
