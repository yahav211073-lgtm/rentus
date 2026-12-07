/** משותף לשרת וללקוח: שם עוגיית ההסכמה ופענוח הערך. */
export const CONSENT_COOKIE = "rentus_consent";

export type ConsentValue = "granted" | "denied" | null;

export function parseConsent(raw: string | undefined | null): ConsentValue {
  if (raw === "granted" || raw === "denied") return raw;
  return null;
}

export const ANALYTICS_EVENTS = [
  "page_view", "search", "search_no_results", "business_view",
  "phone_click", "whatsapp_click", "ad_click", "signup_complete",
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];
