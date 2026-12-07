"use client";

import { getConsent } from "@/lib/analytics/consent";
import type { AnalyticsEvent } from "@/lib/analytics/consent-shared";

/**
 * שליחת אירוע מדידה.
 *
 * · לא עושה כלום בלי הסכמה מפורשת (opt-in).
 * · לא שולח מידע אישי: אין מייל, טלפון או שם — רק מזהים טכניים
 *   (מזהה ספק/באנר), נתיב, ושאילתת חיפוש מקוצרת שהשרת מנקה ממספרים.
 * · מניעת כפילות בשתי שכבות: Set בזיכרון לאותה טעינת עמוד (מונע
 *   ירי כפול מ-StrictMode ומלחיצה כפולה), ו-dedupe_key ייחודי במסד
 *   שמונע ספירה כפולה גם בין טעינות (צפייה בספק פעם ביום למבקר).
 */

export interface TrackData {
  businessId?: string;
  bannerId?: string;
  query?: string;
  category?: string;
  city?: string;
  resultCount?: number;
}

const sent = new Set<string>();

function randomId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function storedId(storage: "local" | "session", key: string): string {
  try {
    const s = storage === "local" ? localStorage : sessionStorage;
    let v = s.getItem(key);
    if (!v) { v = randomId(); s.setItem(key, v); }
    return v;
  } catch {
    return "ephemeral-" + randomId();
  }
}

/** מקור התנועה נקרא פעם אחת לסשן — בכניסה, לא בכל ניווט פנימי. */
function trafficSource() {
  try {
    if (sessionStorage.getItem("rentus:src")) return null;
    sessionStorage.setItem("rentus:src", "1");
  } catch { /* ממשיכים */ }
  const url = new URL(location.href);
  let referrerHost: string | undefined;
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.host !== location.host) referrerHost = ref.host;
  } catch { /* referrer לא תקין */ }
  return {
    referrerHost,
    utmSource: url.searchParams.get("utm_source") ?? undefined,
    utmMedium: url.searchParams.get("utm_medium") ?? undefined,
    utmCampaign: url.searchParams.get("utm_campaign") ?? undefined,
  };
}

/**
 * @param scope מה הופך את האירוע לייחודי. ברירת המחדל: חלון של 10
 *              שניות — לחיצה כפולה על "התקשרות" נספרת פעם אחת.
 */
export function track(event: AnalyticsEvent, data: TrackData = {}, scope?: string) {
  if (typeof window === "undefined" || getConsent() !== "granted") return;

  const visitorId = storedId("local", "rentus:vid");
  const sessionId = storedId("session", "rentus:sid");
  const target = data.businessId ?? data.bannerId ?? "";
  const keyScope = scope ?? String(Math.floor(Date.now() / 10_000));
  const dedupeKey = `${event}:${visitorId}:${target}:${keyScope}`.slice(0, 200);

  if (sent.has(dedupeKey)) return;
  sent.add(dedupeKey);

  const body = JSON.stringify({
    event,
    visitorId,
    sessionId,
    path: location.pathname,
    dedupeKey,
    ...(event === "page_view" ? trafficSource() : null),
    ...data,
  });

  try {
    if (navigator.sendBeacon) {
      const ok = navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
      if (ok) return;
    }
    void fetch("/api/analytics", {
      method: "POST", body, keepalive: true,
      headers: { "Content-Type": "application/json" },
    });
  } catch { /* מדידה לעולם לא שוברת את הממשק */ }
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function sessionKey() {
  try { return sessionStorage.getItem("rentus:sid") ?? "s"; } catch { return "s"; }
}
