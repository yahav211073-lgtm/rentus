"use client";

import { useSyncExternalStore } from "react";
import { CONSENT_COOKIE, type ConsentValue, parseConsent } from "@/lib/analytics/consent-shared";

/**
 * הסכמת עוגיות — מקור אמת יחיד בצד הלקוח.
 *
 * ההסכמה נשמרת בעוגייה (ולא ב-localStorage) כדי שגם השרת יוכל לבדוק
 * אותה: נתיב /api/analytics מסרב לכתוב כשאין הסכמה, גם אם סקריפט
 * כלשהו ניסה לשלוח אירוע. כך "לא אישרתי" מכובד בשתי השכבות.
 *
 * מודל opt-in: עד שהגולש בחר, הערך הוא null ושום דבר לא נמדד.
 */

const EVENT = "rentus:consent";
const OPEN_EVENT = "rentus:consent-open";
const MAX_AGE = 60 * 60 * 24 * 180; // חצי שנה, ואז שואלים שוב

function read(): ConsentValue {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  return parseConsent(raw?.slice(CONSENT_COOKIE.length + 1));
}

export function getConsent(): ConsentValue {
  return read();
}

export function setConsent(value: "granted" | "denied") {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax${secure}`;
  if (value === "denied") {
    // ביטול הסכמה מוחק גם את המזהה האנונימי — לא רק מפסיק לשלוח
    try {
      localStorage.removeItem("rentus:vid");
      sessionStorage.removeItem("rentus:sid");
    } catch { /* אחסון חסום */ }
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useConsent(): ConsentValue | "unknown" {
  return useSyncExternalStore(subscribe, read, () => "unknown" as const);
}

/** פתיחת חלון ההעדפות מכל מקום (קישור קבוע בפוטר). */
export function openConsentPreferences() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenConsentPreferences(cb: () => void) {
  window.addEventListener(OPEN_EVENT, cb);
  return () => window.removeEventListener(OPEN_EVENT, cb);
}
