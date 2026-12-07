"use client";

import { openConsentPreferences } from "@/lib/analytics/consent";

/** קישור קבוע בפוטר לחלון העדפות העוגיות. כפתור ולא קישור — הוא לא מנווט. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentPreferences} className={className}>
      העדפות עוגיות
    </button>
  );
}
