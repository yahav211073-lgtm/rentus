"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CompanyCarousel } from "@/components/company/CompanyCarousel";
import { SectionHeader } from "@/components/home/SectionHeader";
import { cn } from "@/lib/utils";
import type { CategorySection } from "@/lib/repo/businesses";

/**
 * חיפוש לפי קטגוריה: שורת כפתורים, ומתחתיה חברות מהקטגוריה שנבחרה.
 * סקשן אחד במקום שורה נפרדת לכל קטגוריה. הנתונים כבר בעמוד, ולכן
 * ההחלפה מיידית; הסימון הכתום מחליק והכרטיסים נכנסים מחדש.
 */
export function BrowseByCategory({ sections }: { sections: CategorySection[] }) {
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const reduced = useReducedMotion();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (sections.length === 0) return null;
  const { category, businesses } = sections[index];

  const select = (i: number) => {
    setIndex(i);
    setTouched(true);
    const tab = tabs.current[i];
    tab?.focus({ preventScroll: true });
    tab?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "instant" : "smooth" });
  };

  return (
    <section aria-labelledby="browse">
      <SectionHeader id="browse" title="חיפוש לפי קטגוריה" href={`/category/${category.slug}`} linkLabel="הצגת הכל" />
      <div
        role="tablist"
        aria-label="קטגוריות"
        onKeyDown={(e) => {
          /* RTL: חץ שמאלה מתקדם */
          const step = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          select((index + step + sections.length) % sections.length);
        }}
        className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
      >
        {sections.map((s, i) => {
          const active = i === index;
          return (
            <button
              key={s.category.id}
              ref={(el) => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`browse-tab-${s.category.id}`}
              aria-selected={active}
              aria-controls="browse-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => select(i)}
              className={cn(
                "relative h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition-[color,transform] duration-200 active:scale-95",
                active ? "text-white" : "bg-white text-ink-800 ring-1 ring-inset ring-ink-200 hover:ring-ink-400",
              )}
            >
              {active && (
                <motion.span
                  layoutId="browse-chip"
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-xl bg-accent-600"
                  aria-hidden="true"
                />
              )}
              <span className="relative">{s.category.name}</span>
            </button>
          );
        })}
      </div>
      <div id="browse-panel" role="tabpanel" aria-labelledby={`browse-tab-${category.id}`}>
        <CompanyCarousel
          key={category.id}
          id={`cat-${category.slug}`}
          businesses={businesses}
          columns={3}
          revealNow={touched}
          ariaLabel={`חברות בתחום ${category.name}`}
        />
      </div>
    </section>
  );
}
