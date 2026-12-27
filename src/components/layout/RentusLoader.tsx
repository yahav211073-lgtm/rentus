"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { imageUrl } from "@/lib/image-url";
import { NAVIGATION_START } from "@/lib/navigation-event";

/** מעבר מהיר מזה לא מציג מסך טעינה, כדי שלא יהבהב. */
const SHOW_AFTER_MS = 250;
/** רשת ביטחון: מעבר שבוטל או נכשל לא משאיר את הגולש מאחורי המסך. */
const GIVE_UP_MS = 10_000;

/**
 * מסך הטעינה של Rentus.
 *
 * בכניסה לאתר: מוצג מיד ב-HTML ונעלם באנימציית CSS בלבד, כך שהוא לא
 * תלוי ב-JavaScript ולא יכול להיתקע. במעבר בין עמודים: רק אם העמוד
 * הבא מתעכב. סינון או מיון באותו עמוד לא מפעילים אותו.
 */
export function RentusLoader({ brandName, logoUrl }: { brandName: string; logoUrl: string | null }) {
  const pathname = usePathname();
  const [loadingFrom, setLoadingFrom] = useState<string | null>(null);

  useEffect(() => {
    let show: ReturnType<typeof setTimeout>;
    let giveUp: ReturnType<typeof setTimeout>;
    const start = (e: Event) => {
      clearTimeout(show);
      clearTimeout(giveUp);
      const next = new URL((e as CustomEvent<string>).detail, window.location.href);
      if (next.pathname === new URL(pathname, window.location.href).pathname) return setLoadingFrom(null);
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
  const mark = (
    <span className="flex flex-col items-center gap-6">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(logoUrl, 384)} alt="" className="rentus-loader-logo h-24 w-auto max-w-[220px] object-contain" />
      ) : (
        <span className="rentus-loader-logo text-4xl font-extrabold text-brand-900">{brandName}</span>
      )}
      <span className="rentus-loader-bar h-1 w-36 overflow-hidden rounded-full bg-ink-100" />
    </span>
  );

  return (
    <>
      <div className="rentus-loader rentus-loader-intro" aria-hidden="true">{mark}</div>
      {navigating && <div className="rentus-loader" aria-hidden="true">{mark}</div>}
      <span role="status" className="sr-only">{navigating ? "העמוד נטען" : ""}</span>
    </>
  );
}
