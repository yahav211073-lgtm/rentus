"use client";

import { imageUrl } from "@/lib/image-url";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Banner } from "@/types/domain";
import { cn } from "@/lib/utils";

/**
 * באנר בזרימת העמוד (לא הבאנר הצף SideBanner).
 *
 * כללי התצוגה:
 * · הקריאייטיב מוצג בשלמותו — object-contain, בלי חיתוך ובלי שכבת
 *   טקסט מעליו. המפרסם עיצב את הגרפיקה, והטקסט שלו הוא חלק ממנה.
 * · המקום שמור מראש (aspect-ratio לפי המשבצת) ומשטח זכוכית כחלחל
 *   מתחת, כך שאין קפיצת תוכן בזמן הטעינה. כשהתמונה נטענת, היחס
 *   האמיתי שלה נקבע על המיכל — הבאנר "נסגר" לגובה הנכון בלי חיתוך.
 * · גרסת מובייל (assetUrlMobile) נטענת מתחת ל-640px דרך <picture>.
 * · תמיד מסומן "ממומן". יעד הלחיצה מהמערכת, עם rel="sponsored".
 * · data-ad-id — כך המדידה הגלובלית (AnalyticsProvider) סופרת לחיצה.
 */
export function BannerCard({
  banner,
  compact = false,
  className,
}: {
  banner: Banner;
  compact?: boolean;
  className?: string;
}) {
  const trackedRef = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);

  const measure = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || trackedRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !trackedRef.current) {
            trackedRef.current = true;
            void fetch("/api/ads/event", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ bannerId: banner.id, type: "impression", path: window.location.pathname }),
              keepalive: true,
            }).catch(() => { /* התעלמות */ });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [banner.id]);

  function trackClick() {
    void fetch("/api/ads/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bannerId: banner.id, type: "click", path: window.location.pathname }),
      keepalive: true,
    }).catch(() => { /* התעלמות */ });
  }

  const content = (
    <div
      ref={ref}
      className={cn(
        "glass-tint relative w-full overflow-hidden rounded-[1.25rem] p-1.5",
        !ratio && (compact ? "aspect-[16/5]" : "aspect-[4/3]"),
      )}
      style={ratio ? { aspectRatio: String(ratio) } : undefined}
    >
      <picture>
        {banner.assetUrlMobile && <source media="(max-width: 639px)" srcSet={imageUrl(banner.assetUrlMobile, 828)} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl(banner.assetUrl ?? "", 1200)}
          alt={banner.alt}
          loading="lazy"
          decoding="async"
          /* ref בנוסף ל-onLoad: תמונה שנטענה לפני ההידרציה לא יורה onLoad */
          ref={measure}
          onLoad={(e) => measure(e.currentTarget)}
          className="h-full w-full rounded-[0.9rem] object-contain"
        />
      </picture>
      <span
        className="absolute top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-2xs font-bold text-brand-800 shadow-sm ring-1 ring-brand-100"
        style={{ insetInlineEnd: "0.625rem" }}
      >
        ממומן
      </span>
    </div>
  );

  return (
    <div className={className} data-ad-id={banner.id}>
      {banner.href ? (
        <a
          href={banner.href}
          target={banner.href.startsWith("http") ? "_blank" : undefined}
          rel="noopener noreferrer sponsored"
          onClick={trackClick}
          aria-label={`ממומן: ${banner.alt || banner.title}`}
          className="block h-full rounded-[1.25rem] transition-transform duration-200 active:scale-[0.99]"
        >
          {content}
        </a>
      ) : content}
    </div>
  );
}
