"use client";

import { imageUrl } from "@/lib/image-url";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, X } from "lucide-react";
import { BannerCard } from "@/components/home/BannerCard";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types/domain";

/**
 * מודעה בגרסה שלא תופסת מקום .
 *
 * רצועה של 100px: הקריאייטיב מימין, שם המודעה וסימון "ממומן" במרכז,
 * וחץ בשמאל. לחיצה פותחת חלון עם הבאנר המלא ביחס המקורי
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
          "group surface-card flex h-[6.25rem] w-full items-center gap-3 overflow-hidden rounded-[var(--radius-banner)] pe-3 text-start transition-transform active:scale-[0.99]",
          className,
        )}
      >
        {thumb && (
          /* הקריאייטיב שלם ולא חתוך, על רקע מטושטש של עצמו — כך כל
             יחס ממלא את המשבצת בלי לאבד טקסט. */
          <span className="relative h-full w-[7.5rem] shrink-0 overflow-hidden bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(thumb, 384)} alt="" loading="lazy" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-lg" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(thumb, 384)} alt="" loading="lazy" className="relative h-full w-full object-contain" />
          </span>
        )}
        <span className="min-w-0 flex-1 ps-1">
          <span className="line-clamp-2 block text-[0.9375rem] font-bold leading-snug text-ink-900">{label}</span>
          <span className="mt-1 block text-xs text-ink-600">ממומן</span>
        </span>
        <span className="grid bg-ink-100 text-ink-900 h-11 w-11 shrink-0 place-items-center rounded-full transition-transform group-hover:-translate-x-0.5">
          <ArrowLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
          <span className="sr-only">לצפייה במודעה</span>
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
