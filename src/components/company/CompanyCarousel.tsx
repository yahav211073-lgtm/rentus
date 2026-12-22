"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CompanyCard } from "@/components/company/CompanyCard";
import { cn } from "@/lib/utils";
import type { BusinessCard } from "@/types/domain";

/**
 * קרוסלת חברות — גלילה אופקית ילידית עם scroll-snap, בלי מעבר אוטומטי.
 *
 * במובייל כרטיס הוא 64vw: כרטיס אחד מלא וכמעט חצי מהבא, הרמז שאומר
 * לאצבע שיש לאן לגלול. בדסקטופ ארבעה בשורה עם חיצי ניווט.
 *
 * המיקום נשמר ב-sessionStorage לפי id, כך שחזרה מפרופיל חברה מחזירה
 * את הגולש לכרטיס שממנו יצא. scrollLeft שלילי ב-RTL ונשמר כמו שהוא.
 */
export function CompanyCarousel({
  id, businesses, ariaLabel, half = false,
}: {
  id: string;
  businesses: BusinessCard[];
  ariaLabel: string;
  /** חצי רוחב בדסקטופ: שני כרטיסים בשורה במקום ארבעה */
  half?: boolean;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const key = `rentus:rail:${id}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      const saved = Number(sessionStorage.getItem(key));
      if (saved) el.scrollLeft = saved;
    } catch { /* אחסון חסום */ }

    let t: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      try { sessionStorage.setItem(key, String(Math.round(el.scrollLeft))); } catch { /* אחסון חסום */ }
    };
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      setEdge((e) => {
        const next = { start: pos <= 4, end: pos >= max - 4 };
        return e.start === next.start && e.end === next.end ? e : next;
      });
      clearTimeout(t);
      t = setTimeout(save, 100);
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      clearTimeout(t);
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [key]);

  const step = useCallback((dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: -dir * el.clientWidth * 0.75 });
  }, []);

  return (
    <div className="relative" role="region" aria-label={ariaLabel}>
      <ul
        ref={ref}
        className="no-scrollbar -mx-4 flex snap-x snap-proximity scroll-px-4 gap-2.5 overflow-x-auto scroll-smooth px-4 pb-5 pt-1 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:-mx-2 lg:scroll-px-2 lg:px-2"
      >
        {businesses.map((b) => (
          <li
            key={b.id}
            className={cn("w-[clamp(13.75rem,64vw,17.5rem)] shrink-0 snap-start", half ? "lg:w-[calc((100%-1rem)/2)]" : "lg:w-[calc((100%-3rem)/4)]")}
          >
            <CompanyCard business={b} />
          </li>
        ))}
      </ul>
      {!(edge.start && edge.end) && (
        <>
          <Arrow side="start" disabled={edge.start} onClick={() => step(-1)} />
          <Arrow side="end" disabled={edge.end} onClick={() => step(1)} />
        </>
      )}
    </div>
  );
}

function Arrow({ side, disabled, onClick }: { side: "start" | "end"; disabled: boolean; onClick: () => void }) {
  const Icon = side === "start" ? ChevronRight : ChevronLeft;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "start" ? "לחברות הקודמות" : "לחברות הבאות"}
      style={side === "start" ? { insetInlineStart: "-0.75rem" } : { insetInlineEnd: "-0.75rem" }}
      className="absolute top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-brand-900 shadow-[var(--shadow-float)] transition-[opacity,transform] duration-200 hover:scale-105 disabled:pointer-events-none disabled:opacity-0 lg:grid"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
