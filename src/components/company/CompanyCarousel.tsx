"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { CompanyCard } from "@/components/company/CompanyCard";
import { RailArrows } from "@/components/ui/RailArrows";
import { cn } from "@/lib/utils";
import type { BusinessCard } from "@/types/domain";

/**
 * קרוסלת חברות — גלילה אופקית ילידית עם scroll-snap, בלי מעבר אוטומטי.
 *
 * במובייל כרטיס הוא 64vw: כרטיס אחד מלא וכמעט חצי מהבא, הרמז שאומר
 * לאצבע שיש לאן לגלול. בדסקטופ ארבעה (או שלושה) בשורה עם חיצי ניווט.
 *
 * המיקום נשמר ב-sessionStorage לפי id, כך שחזרה מפרופיל חברה מחזירה
 * את הגולש לכרטיס שממנו יצא. הכרטיסים נכנסים בזה אחר זה כשהשורה
 * מגיעה למסך (data-reveal ב-globals.css).
 */
export function CompanyCarousel({
  id, businesses, ariaLabel, columns = 4, revealNow = false,
}: {
  id: string;
  businesses: BusinessCard[];
  ariaLabel: string;
  columns?: 3 | 4;
  /** להנפיש מיד, גם כשהשורה כבר במסך (החלפת קטגוריה) */
  revealNow?: boolean;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const key = `rentus:rail:${id}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      const saved = Number(sessionStorage.getItem(key));
      if (saved) el.scrollTo({ left: saved, behavior: "instant" });
    } catch { /* אחסון חסום */ }

    let t: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        try { sessionStorage.setItem(key, String(Math.round(el.scrollLeft))); } catch { /* אחסון חסום */ }
      }, 100);
    };
    el.addEventListener("scroll", save, { passive: true });
    return () => { clearTimeout(t); el.removeEventListener("scroll", save); };
  }, [key]);

  useEffect(() => {
    const el = ref.current;
    if (!el || revealNow || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = "wait";
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.reveal = "in";
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(el);
    return () => { io.disconnect(); delete el.dataset.reveal; };
  }, [revealNow]);

  return (
    <div className="relative" role="region" aria-label={ariaLabel}>
      <ul
        ref={ref}
        data-reveal={revealNow ? "in" : undefined}
        className="no-scrollbar -mx-4 flex snap-x snap-proximity scroll-px-4 gap-2.5 overflow-x-auto scroll-smooth px-4 pb-5 pt-1 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:-mx-2 lg:scroll-px-2 lg:px-2"
      >
        {businesses.map((b, i) => (
          <li
            key={b.id}
            style={{ "--i": i } as CSSProperties}
            className={cn(
              "w-[clamp(13.75rem,64vw,17.5rem)] shrink-0 snap-start",
              columns === 3 ? "lg:w-[calc((100%-2rem)/3)]" : "lg:w-[calc((100%-3rem)/4)]",
            )}
          >
            <CompanyCard business={b} />
          </li>
        ))}
      </ul>
      <RailArrows target={ref} labels={["לחברות הקודמות", "לחברות הבאות"]} />
    </div>
  );
}
