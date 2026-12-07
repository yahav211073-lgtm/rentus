"use client";

import { useEffect } from "react";
import { useConsent } from "@/lib/analytics/consent";
import { sessionKey, todayKey, track, type TrackData } from "@/lib/analytics/track";
import type { AnalyticsEvent } from "@/lib/analytics/consent-shared";

/**
 * דיווח אירוע אחד מעמוד שרת (צפייה בספק, חיפוש, הרשמה).
 *
 * per: "day" — פעם ביום למבקר (צפייה בספק); "session" — פעם בסשן
 * לאותו צירוף (חיפוש). כך רענון עמוד לא מנפח את המספרים.
 */
export function TrackEvent({
  event, data, per = "session", scope = "",
}: { event: AnalyticsEvent; data?: TrackData; per?: "day" | "session"; scope?: string }) {
  const consent = useConsent();
  const key = JSON.stringify(data ?? {});

  useEffect(() => {
    if (consent !== "granted") return;
    const base = per === "day" ? todayKey() : sessionKey();
    track(event, JSON.parse(key) as TrackData, `${base}:${scope}`);
  }, [consent, event, key, per, scope]);

  return null;
}
