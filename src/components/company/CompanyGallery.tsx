"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { MediaItem } from "@/types/domain";
import { CoverImage } from "@/components/company/CoverImage";
import { cn } from "@/lib/utils";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";

/**
 * גלריית החברה בראש הפרופיל: החלקה בין תמונות עם נקודות ומונה, ולחיצה
 * פותחת לייטבוקס. תמונת השער ראשונה ואחריה הגלריה.
 *
 * הגלילה ילידית עם scroll-snap, והנקודה הפעילה נגזרת ממיקום הגלילה
 * בפועל. בלייטבוקס: Escape סוגר, ובעברית חץ שמאלה מתקדם קדימה.
 */
export function CompanyGallery({
  images, businessName,
}: { images: Pick<MediaItem, "id" | "url" | "alt" | "caption">[]; businessName: string }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [openAt, setOpenAt] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const isOpen = openAt !== null;
  useModalLock(isOpen);
  useDialogFocus(isOpen, dialogRef, () => setOpenAt(null));

  const go = useCallback(
    (delta: number) => {
      setOpenAt((current) =>
        current === null ? null : (current + delta + images.length) % images.length,
      );
    },
    [images.length],
  );

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      // ב-RTL: ArrowLeft = הבא, ArrowRight = הקודם
      if (e.key === "ArrowLeft") go(1);
      if (e.key === "ArrowRight") go(-1);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, go]);

  if (images.length === 0) return null;

  const active = openAt !== null ? images[openAt] : null;

  return (
    <>
      <div className="relative h-full" role="group" aria-label={`תמונות של ${businessName}`}>
        <ul
          ref={trackRef}
          onScroll={(e) => setCurrent(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {images.map((image, index) => (
            <li key={image.id} className="relative h-full w-full shrink-0 snap-center overflow-hidden">
              <button
                type="button" onClick={() => setOpenAt(index)}
                aria-label={`הגדלת תמונה ${index + 1} מתוך ${images.length}`}
                className="block h-full w-full cursor-zoom-in"
              >
                <CoverImage
                  src={image.url} alt={image.alt || `תמונה של ${businessName}`} preload={index === 0} minVisible={0.88}
                  sizes="(max-width: 1024px) 100vw, 720px"
                />
              </button>
            </li>
          ))}
        </ul>

        {images.length > 1 && (
          <>
            <p className="pointer-events-none absolute bottom-3 end-3 rounded-full bg-brand-950/65 px-2.5 py-1 text-xs font-bold tabular-nums text-white" aria-live="polite">
              <bdi>{current + 1}/{images.length}</bdi>
            </p>
            {images.length <= 10 && (
              <span className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5" aria-hidden="true">
                {images.map((image, i) => (
                  <span key={image.id} className={cn("h-1.5 rounded-full bg-white shadow-sm transition-all duration-300", i === current ? "w-5" : "w-1.5 opacity-65")} />
                ))}
              </span>
            )}
            <span className="hidden lg:contents">
              {current > 0 && (
                <GalleryNav side="start" label="התמונה הקודמת" onClick={() => trackRef.current?.scrollBy({ left: trackRef.current.clientWidth })}>
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </GalleryNav>
              )}
              {current < images.length - 1 && (
                <GalleryNav side="end" label="התמונה הבאה" onClick={() => trackRef.current?.scrollBy({ left: -trackRef.current.clientWidth })}>
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </GalleryNav>
              )}
            </span>
          </>
        )}
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`גלריית התמונות של ${businessName}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            /* z-[86]: לייטבוקס במסך מלא חייב לכסות גם את סרגל הניווט
               התחתון (z-70) ואת סרגל הפעולה של העסק (z-71). */
            className="fixed inset-0 z-[86] flex flex-col bg-brand-950/94 backdrop-blur-sm"
            onClick={() => setOpenAt(null)}
          >
            <div className="flex items-center justify-between p-4 text-white">
              <span className="text-sm tabular-nums text-white/70">
                {(openAt ?? 0) + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setOpenAt(null)}
                aria-label="סגירת הגלריה"
                data-dialog-autofocus
                className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center px-4 pb-6">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full w-full max-w-5xl"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={active.url}
                  alt={active.alt || `תמונה מהגלריה של ${businessName}`}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </motion.div>

              {images.length > 1 && (
                <>
                  <GalleryNav side="start" onClick={() => go(-1)} label="התמונה הקודמת">
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  </GalleryNav>
                  <GalleryNav side="end" onClick={() => go(1)} label="התמונה הבאה">
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  </GalleryNav>
                </>
              )}
            </div>

            {active.caption && (
              <p className="px-4 pb-6 text-center text-sm text-white/70">{active.caption}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function GalleryNav({
  side, onClick, label, children,
}: { side: "start" | "end"; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="absolute top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-brand-950/45 text-white backdrop-blur transition-colors hover:bg-brand-950/65"
      style={side === "start" ? { insetInlineStart: 12 } : { insetInlineEnd: 12 }}
    >
      {children}
    </button>
  );
}
