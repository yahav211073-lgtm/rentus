/**
 * זהות מפעיל האתר, כפי שהיא מופיעה במסמכים המשפטיים.
 *
 * הפרטים אומתו מול מאגר החברות של רשות התאגידים ב-data.gov.il
 * (22.12.2026). טלפון, מייל וכתובת לא נמצאים כאן: הם נערכים בניהול
 * ונקראים מ-getContactDetails().
 */
export const OPERATOR = {
  name: "טליסול תקשורת בע״מ",
  companyId: "514575836",
} as const;

/** תאריך העדכון האחרון של כל מסמך. לעדכן בכל שינוי מהותי בתוכן. */
export const LEGAL_UPDATED = "22 בדצמבר 2026";

/** מה הסימון אומר ומה לא. מוצג בכל מקום שבו הסימון מופיע. */
export const VERIFIED_LABEL = "פרטי הקשר נבדקו";
export const VERIFIED_EXPLANATION =
  "הסימון מציין שצוות Rentus בדק את פרטי הקשר של החברה. הוא אינו בדיקה של רישיונות, ביטוח, איכות הציוד או השירות.";

/** נושאי הפנייה בטופס יצירת הקשר. key = הערך בקישור ‎/contact?subject=‎ */
export const CONTACT_SUBJECTS = [
  { key: "general", label: "שאלה כללית" },
  { key: "bug", label: "בעיה טכנית באתר" },
  { key: "business", label: "רישום או עריכה של עסק" },
  { key: "ads", label: "פרסום ושיתופי פעולה" },
  { key: "complaint", label: "תלונה על עסק" },
  { key: "content", label: "דיווח על תוכן או הפרת זכויות" },
  { key: "review", label: "דיווח על ביקורת" },
  { key: "privacy", label: "בקשה בנושא פרטיות" },
  { key: "accessibility", label: "נגישות האתר" },
] as const;
