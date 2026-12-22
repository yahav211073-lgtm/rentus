"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

interface Fit { cover: boolean; background?: string }

const GRID = 32;

/** תמונות שכבר נטענו בביקור הזה: ההתאמה שחושבה והקובץ שבדפדפן. כך
 *  בפתיחת חברה התמונה הראשית מתחילה מתמונת הכרטיס ולא מריבוע ריק. */
const seen = new Map<string, { fit: Fit; file: string }>();

/**
 * צילום או לוגו? דוגמים את התמונה ל-32×32: בלוגו ארבעה צבעים מכסים
 * את רוב השטח, ובצילום הם לא מגיעים ל-42%. נבדק על תמונות האתר.
 */
function analyze(img: HTMLImageElement): Fit {
  const ratio = (img.naturalWidth / img.naturalHeight) / (img.clientWidth / img.clientHeight);
  const matches = Math.min(ratio, 1 / ratio) >= 0.95;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = GRID;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { cover: matches };
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, GRID, GRID);
    ctx.drawImage(img, 0, 0, GRID, GRID);
    const { data } = ctx.getImageData(0, 0, GRID, GRID);

    const counts = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
      const k = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const top = [...counts.values()].sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0);
    if (matches || top / (GRID * GRID) < 0.42) return { cover: true };

    /* רקע אחיד וצבעוני ללוגו (ארבע פינות דומות) נמשך לכל המסגרת. */
    const last = GRID - 3;
    const corners = [[2, 2], [last, 2], [2, last], [last, last]].map(([x, y]) => {
      const i = (y * GRID + x) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    });
    const [r, g, b] = corners[0];
    const uniform = corners.every((c) => Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 110);
    if (uniform && Math.min(r, g, b) < 225) return { cover: false, background: `rgb(${r} ${g} ${b})` };
    return { cover: false };
  } catch {
    return { cover: matches };
  }
}

/**
 * תמונת חברה במסגרת קבועה.
 *
 * צילום ממלא את המסגרת. לוגו מוצג שלם, כי object-cover חותך אותו באמצע
 * השם: על הרקע הצבעוני של עצמו, או על אפור בהיר כש-multiply מעלים את
 * הלבן שסביבו — בשני המקרים לא נראית קופסה בתוך קופסה.
 */
export function CoverImage({
  src, sizes, alt = "", preload = false, className,
}: { src: string; sizes: string; alt?: string; preload?: boolean; className?: string }) {
  const [known] = useState(() => seen.get(src));
  const [fit, setFit] = useState<Fit>(known?.fit ?? { cover: false });
  const [loaded, setLoaded] = useState(false);
  /* ref בנוסף ל-onLoad: תמונה שנטענה לפני ההידרציה לא יורה onLoad */
  const measure = useCallback((img: HTMLImageElement | null) => {
    if (!img?.complete || !img.naturalHeight || !img.clientHeight) return;
    const next = analyze(img);
    seen.set(src, { fit: next, file: img.currentSrc });
    setFit(next);
    setLoaded(true);
  }, [src]);
  const look = cn(
    fit.cover ? "object-cover" : fit.background ? "object-contain" : "object-contain p-2.5 mix-blend-multiply",
    className,
  );

  return (
    <span className="absolute inset-0 isolate block bg-field" style={{ background: fit.background }}>
      {known && !loaded && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={known.file} alt="" className={cn("absolute inset-0 h-full w-full", look)} />
      )}
      <Image
        ref={measure} src={src} alt={alt} fill sizes={sizes} preload={preload}
        onLoad={(e) => measure(e.currentTarget)}
        className={cn(look, known && !loaded && "opacity-0")}
      />
    </span>
  );
}
