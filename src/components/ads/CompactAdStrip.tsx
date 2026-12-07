"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import { BannerCard } from "@/components/home/BannerCard";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types/domain";

/**
 * מודעה בגרסה שלא תופסת מקום (מובייל).
 *
 * באנר מרובע בזרימת עמוד הבית דחף את החברות המומלצות שני מסכים
 * למטה. כאן הוא מלבן נמוך (בערך 76px): תמונה ממוזערת שלמה (contain),
 * תג "ממומן" ושם המודעה. לחיצה פותחת חלון עם הבאנר המלא ביחס המקורי
 * שלו, ושם הקישור למפרסם — כך שהקריאייטיב עדיין מוצג בשלמותו, רק לא
 * על חשבון גובה העמוד.
 *
 * ספירת חשיפה ולחיצה נשארות ב-BannerCard שבתוך החלון.
 */
export function CompactAdStrip({ banner, className }: { banner: Banner; className?: string }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useModalLock(open);
  useDialogFocus(open, panelRef, () => setOpen(false));

  const thumb = banner.assetUrlMobile || banner.assetUrl;
  const label = banner.title || banner.alt || "מודעה";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          "surface-card flex min-h-[4.75rem] w-full items-center gap-3 p-2 text-start transition-transform active:scale-[0.99]",
          className,
        )}
      >
        {thumb && (
          <span className="grid h-[3.75rem] w-[3.75rem] shrink-0 place-items-center overflow-hidden rounded-xl bg-ink-50 ring-1 ring-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb} alt="" loading="lazy" className="h-full w-full object-contain" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="mb-1 inline-block rounded-full bg-accent-50 px-2 py-0.5 text-2xs font-bold text-accent-700 ring-1 ring-accent-100">
            ממומן
          </span>
          <span className="line-clamp-2 block text-sm font-bold leading-tight text-ink-900">{label}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-accent-600">
          לצפייה
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-deep/60 p-4 backdrop-blur-[3px]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={`מודעה ממומנת: ${label}`}
              tabIndex={-1}
              initial={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-[1.5rem] bg-white p-3 shadow-[var(--shadow-2xl)]"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגירת המודעה"
                data-dialog-autofocus
                className="absolute -top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white text-ink-700 shadow-md ring-1 ring-ink-100"
                style={{ insetInlineStart: "-0.5rem" }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="max-h-[78dvh] overflow-y-auto">
                <BannerCard banner={banner} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
