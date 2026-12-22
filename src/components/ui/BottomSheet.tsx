"use client";

import { useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";

/**
 * גיליון תחתון — המעטפת המשותפת לבורר האזור ולמסננים.
 *
 * מרונדר ב-portal: הסרגל העליון משתמש ב-backdrop-filter, שהופך אותו
 * לבלוק המכיל של כל fixed שבתוכו — גיליון שנפתח משם היה נכלא בגובה 56px.
 * נסגר בגרירת הידית מטה, ב-Escape, בלחיצה ברקע ובכפתור.
 */
export function BottomSheet({
  open, onClose, title, children, footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const drag = useDragControls();
  useModalLock(open);
  useDialogFocus(open, ref, onClose);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-brand-950/40"
            aria-hidden="true"
          />
          <motion.div
            key="sheet"
            ref={ref}
            role="dialog" aria-modal="true" aria-label={title}
            tabIndex={-1}
            initial={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
            transition={{ type: "spring", damping: 34, stiffness: 340 }}
            drag={reduced ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
            className="fixed inset-x-0 bottom-0 z-[81] mx-auto flex max-h-[88dvh] max-w-xl flex-col rounded-t-[var(--radius-sheet)] bg-white shadow-2xl outline-none"
          >
            <div className="shrink-0 cursor-grab touch-none pt-2.5" onPointerDown={(e) => drag.start(e)}>
              <span className="mx-auto block h-1 w-10 rounded-full bg-ink-300" aria-hidden="true" />
            </div>
            <div className="flex shrink-0 items-center justify-between ps-4 pe-2 pb-1 pt-1">
              <h2 className="text-lg text-ink-900">{title}</h2>
              <button
                type="button" onClick={onClose} aria-label="סגירה" data-dialog-autofocus
                className="grid h-11 w-11 place-items-center rounded-full text-ink-600 transition-colors hover:bg-ink-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5">{children}</div>
            <div
              className={footer ? "shrink-0 border-t border-ink-100 px-4 pt-3" : undefined}
              style={{ paddingBottom: "calc(var(--safe-area-bottom) + 0.75rem)" }}
            >
              {footer}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
