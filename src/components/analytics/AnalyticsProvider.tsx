"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "@/lib/analytics/consent";
import { track } from "@/lib/analytics/track";

/**
 * מדידה גלובלית: צפיות בעמודים + קליקים לטלפון, לוואטסאפ ולמודעות.
 *
 * הקליקים נאספים במאזין אחד מואצל (delegation) ולא בכל כפתור: כך כל
 * קישור tel: או wa.me באתר — בכרטיס, בפרופיל, בסרגל הפעולה — נמדד בלי
 * לגעת בכל רכיב, ואין סכנה שכפתור חדש "ישכח" לדווח.
 *
 * הספק מזוהה לפי data-business-id על האב הקרוב; מודעה לפי data-ad-id.
 * לא נשלח המספר עצמו — רק המזהה של הספק.
 *
 * עמודי ניהול לא נמדדים.
 */
export function AnalyticsProvider() {
  const pathname = usePathname();
  const consent = useConsent();

  useEffect(() => {
    if (consent !== "granted" || pathname.startsWith("/admin")) return;
    track("page_view", {}, `${pathname}:${Math.floor(Date.now() / 5000)}`);
  }, [pathname, consent]);

  /* הרשמה דרך Google חוזרת עם ?signup=1 (ראו auth/callback). מדווחים
     פעם אחת ומסירים את הסימון מהכתובת גם בלי הסכמה — הוא לא צריך
     להישאר בהיסטוריה או להישלח הלאה בשיתוף קישור. */
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("signup") !== "1") return;
    if (consent === "granted") track("signup_complete", {}, "google");
    if (consent === "unknown") return;
    url.searchParams.delete("signup");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [consent, pathname]);

  useEffect(() => {
    if (consent !== "granted") return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a, button");
      if (!el) return;
      const businessId = el.closest<HTMLElement>("[data-business-id]")?.dataset.businessId;
      const adId = el.closest<HTMLElement>("[data-ad-id]")?.dataset.adId;
      const href = el.getAttribute("href") ?? "";

      if (adId) track("ad_click", { bannerId: adId });
      if (href.startsWith("tel:")) track("phone_click", { businessId });
      else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) track("whatsapp_click", { businessId });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [consent]);

  return null;
}
