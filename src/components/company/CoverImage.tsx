"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

/** מתחת לחלק הזה של התמונה גלוי במילוי מלא — מציגים אותה שלמה. */
const MIN_VISIBLE = 0.78;

/**
 * תמונת חברה במסגרת קבועה.
 *
 * חברות רבות מעלות לוגו כתמונת שער, ו-object-cover במסגרת רחבה חותך
 * אותו באמצע השם. כשהיחס של התמונה קרוב למסגרת היא ממלאת אותה; כשהוא
 * רחוק היא מוצגת שלמה על רקע מטושטש של עצמה, כך שהמסגרת תמיד מלאה.
 */
export function CoverImage({
  src, sizes, alt = "", preload = false, minVisible = MIN_VISIBLE, className,
}: { src: string; sizes: string; alt?: string; preload?: boolean; minVisible?: number; className?: string }) {
  const [fills, setFills] = useState(false);
  const measure = useCallback((img: HTMLImageElement | null) => {
    if (!img?.complete || !img.naturalHeight || !img.clientHeight) return;
    const ratio = (img.naturalWidth / img.naturalHeight) / (img.clientWidth / img.clientHeight);
    setFills(Math.min(ratio, 1 / ratio) >= minVisible);
  }, [minVisible]);

  return (
    <>
      {!fills && <Image src={src} alt="" fill sizes="64px" className="scale-110 object-fill blur-xl lg:hidden" aria-hidden="true" />}
      <Image
        ref={measure} src={src} alt={alt} fill sizes={sizes} preload={preload}
        onLoad={(e) => measure(e.currentTarget)}
        className={cn(fills ? "object-cover" : "object-contain lg:bg-white lg:p-3", className)}
      />
    </>
  );
}
