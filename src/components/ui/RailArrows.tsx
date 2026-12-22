"use client";

import { useEffect, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * חיצי ניווט לרשימה נגללת אופקית, בדסקטופ בלבד. במובייל גוללים באצבע.
 * נעלמים כשאין לאן לגלול. scrollLeft שלילי ב-RTL, ולכן Math.abs.
 */
export function RailArrows({
  target, labels, className,
}: { target: RefObject<HTMLElement | null>; labels: [prev: string, next: string]; className?: string }) {
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const sync = () => {
      const pos = Math.abs(el.scrollLeft);
      const next = { start: pos <= 4, end: pos >= el.scrollWidth - el.clientWidth - 4 };
      setEdge((e) => (e.start === next.start && e.end === next.end ? e : next));
    };
    sync();
    const size = new ResizeObserver(sync);
    size.observe(el);
    el.addEventListener("scroll", sync, { passive: true });
    return () => { size.disconnect(); el.removeEventListener("scroll", sync); };
  }, [target]);

  const step = (dir: 1 | -1) => {
    const el = target.current;
    el?.scrollBy({ left: -dir * el.clientWidth * 0.75, behavior: "smooth" });
  };

  return (["start", "end"] as const).map((side, i) => {
    const Icon = side === "start" ? ChevronRight : ChevronLeft;
    return (
      <button
        key={side}
        type="button"
        onClick={() => step(side === "start" ? -1 : 1)}
        disabled={edge[side]}
        aria-label={labels[i]}
        style={side === "start" ? { insetInlineStart: "-0.75rem" } : { insetInlineEnd: "-0.75rem" }}
        className={cn(
          "absolute top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink-900 shadow-[var(--shadow-float)] transition-[opacity,transform] duration-200 hover:scale-105 active:scale-90 disabled:pointer-events-none disabled:opacity-0 lg:grid",
          className,
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  });
}
