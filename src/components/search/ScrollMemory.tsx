"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * שמירת מיקום הגלילה ברשימות (תוצאות חיפוש, קטגוריה).
 *
 * הסינון עצמו חי ב-URL, ולכן חזרה מפרופיל ספק מחזירה אותו כמו שהוא.
 * מה שהולך לאיבוד הוא מיקום הגלילה — כשהעמוד נטען מחדש מהשרת, הגולש
 * נזרק לראש הרשימה ומאבד את המקום שבו עצר. הרכיב שומר את המיקום
 * לכל כתובת (נתיב + פרמטרים) ב-sessionStorage, ומשחזר אותו רק בחזרה
 * אחורה/קדימה (popstate) — כניסה רגילה לעמוד מתחילה מלמעלה.
 */

let lastPopAt = 0;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { lastPopAt = Date.now(); });
}

export function ScrollMemory() {
  const pathname = usePathname();
  const params = useSearchParams();
  const key = `rentus:scroll:${pathname}?${params.toString()}`;

  useEffect(() => {
    const isBack = Date.now() - lastPopAt < 2000;
    if (isBack) {
      let saved: number | null = null;
      try { saved = Number(sessionStorage.getItem(key)) || null; } catch { /* חסום */ }
      if (saved) {
        // שני פריימים: התוכן מהשרת והתמונות השמורות צריכים לתפוס גובה
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: saved!, behavior: "instant" as ScrollBehavior })));
      }
    }

    let t: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        try { sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch { /* חסום */ }
      }, 120);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); clearTimeout(t); };
  }, [key]);

  return null;
}
