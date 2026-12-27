"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { imageUrl } from "@/lib/image-url";
import { NAVIGATION_START } from "@/lib/navigation-event";

/** מעבר מהיר מזה לא מציג מסך טעינה, כדי שלא יהבהב. */
const SHOW_AFTER_MS = 250;
/** רשת ביטחון: מעבר שבוטל או נכשל לא משאיר את הגולש מאחורי המסך. */
const GIVE_UP_MS = 10_000;

/** משך הפתיחה בכניסה לאתר ומשך הווילון לבדו (ראו rentus-loader ב-globals.css). */
const INTRO_MS = 2600;
const LEAVE_MS = 1300;

/**
 * מסך הטעינה של Rentus, והווילון שחושף אחריו את האתר.
 *
 * בכניסה לאתר: מוצג מיד ב-HTML ונפתח באנימציית CSS בלבד, כך שהוא לא
 * תלוי ב-JavaScript ולא יכול להיתקע. במעבר בין עמודים: רק אם העמוד
 * הבא מתעכב. סינון או מיון באותו עמוד לא מפעילים אותו.
 *
 * האלמנט יורד מהעמוד כשהפתיחה נגמרת: כל עוד הוא קיים, תוכן חדש
 * ב-<main> מקבל את אנימציית העלייה.
 */
export function RentusLoader({ brandName, logoUrl }: { brandName: string; logoUrl: string | null }) {
  const pathname = usePathname();
  const [intro, setIntro] = useState(true);
  const [loadingFrom, setLoadingFrom] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), INTRO_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let show: ReturnType<typeof setTimeout>;
    let giveUp: ReturnType<typeof setTimeout>;
    const start = (e: Event) => {
      clearTimeout(show);
      clearTimeout(giveUp);
      const next = new URL((e as CustomEvent<string>).detail, window.location.href);
      if (next.pathname === new URL(pathname, window.location.href).pathname) return setLoadingFrom(null);
      setIntro(false);
      show = setTimeout(() => setLoadingFrom(pathname), SHOW_AFTER_MS);
      giveUp = setTimeout(() => setLoadingFrom(null), GIVE_UP_MS);
    };
    window.addEventListener(NAVIGATION_START, start);
    return () => {
      window.removeEventListener(NAVIGATION_START, start);
      clearTimeout(show);
      clearTimeout(giveUp);
    };
  }, [pathname]);

  const navigating = loadingFrom === pathname;
  // העמוד החדש הגיע: הווילון נפתח ואז המסך יורד.
  const leaving = loadingFrom !== null && !navigating;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLoadingFrom(null), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  const state = navigating ? "rentus-loader-wait" : leaving ? "rentus-loader-leave" : intro ? "rentus-loader-intro" : null;

  return (
    <>
      {state && (
        <div className={`rentus-loader ${state}`} aria-hidden="true">
          <span className="rentus-loader-trail" />
          <span className="rentus-loader-panel">
            <span className="rentus-loader-mark">
              <span className="rentus-loader-tile">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(logoUrl, 384)} alt="" fetchPriority="high" className="h-24 w-auto max-w-[200px] object-contain lg:h-28" />
                ) : (
                  <span className="text-4xl font-extrabold text-brand-900">{brandName}</span>
                )}
              </span>
              <span className="rentus-loader-bar" />
            </span>
          </span>
        </div>
      )}
      <span role="status" className="sr-only">{navigating ? "העמוד נטען" : ""}</span>
    </>
  );
}
