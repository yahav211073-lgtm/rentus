"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";
import { CategoryThumb } from "@/components/ui/CategoryThumb";
import { RevealItem, RevealStagger } from "@/components/motion/Reveal";
import { businessCountLabel } from "@/lib/utils";
import type { CarouselCategory } from "@/components/categories/CategoryCarousel";

/**
 * חיפוש חופשי + רשת כל הקטגוריות (כולל תתי-קטגוריות, שטוחות).
 * הסינון מקומי לגמרי — 13 קטגוריות זה לא נפח שמצדיק בקשת שרת.
 */
export function CategoryGridSearch({ items }: { items: CarouselCategory[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return items;
    return items.filter((c) => c.name.includes(q) || Boolean(c.parentName?.includes(q)));
  }, [items, query]);

  return (
    <div>
      <div className="relative mx-auto mb-8 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" style={{ insetInlineStart: "0.875rem" }} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש קטגוריה..."
          className="h-12 w-full rounded-full border border-ink-200 bg-white text-base text-ink-900 outline-none transition-colors focus:border-brand-400"
          style={{ paddingInlineStart: "2.75rem", paddingInlineEnd: "1rem" }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-ink-300 bg-white p-10 text-center">
          <SearchX className="mx-auto mb-3 h-8 w-8 text-ink-300" aria-hidden="true" />
          <p className="font-bold text-ink-800">לא נמצאה קטגוריה בשם &laquo;{query}&raquo;</p>
        </div>
      ) : (
        /* שתי עמודות כבר במובייל, ארבע מ-lg.
           התמונה היא עכשיו החלק העיקרי של האריח — מלוא הרוחב ביחס 4:3 —
           ולא אייקון של 40–48px בפינה. קודם התמונה שהמנהל העלה תפסה
           כ-5% מהכרטיס, וזה מה שהלקוח תיאר כ"תמונות ממש קטנות".
           4:3 ולא ריבוע: אותו יחס כמו הקרוסלה מעל הרשת בדסקטופ, והוא
           מתאים לצילומי ציוד שרובם רוחביים. object-cover עם מיקוד מרכזי
           חותך מעט מהשוליים בלבד. */
        <RevealStagger className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {filtered.map((cat) => (
            <RevealItem key={cat.id}>
              <Link
                href={`/category/${cat.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink-200 bg-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_20px_45px_-24px_rgba(11,59,117,.4)] motion-reduce:transform-none"
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden bg-brand-50">
                  <CategoryThumb
                    imageUrl={cat.imageUrl}
                    icon={cat.icon}
                    name=""
                    sizes="(max-width: 640px) 46vw, (max-width: 1024px) 46vw, 330px"
                    iconClassName="h-10 w-10 sm:h-12 sm:w-12"
                    className="absolute inset-0 h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                  />
                </span>
                <span className="flex flex-1 flex-col justify-between gap-1 p-3 sm:p-4">
                  {cat.parentName && (
                    <span className="block truncate text-2xs font-bold text-brand-600">{cat.parentName}</span>
                  )}
                  <span className="block font-display text-sm font-extrabold leading-tight text-ink-900 sm:text-lg">{cat.name}</span>
                  <span className="block text-xs font-semibold text-ink-500">
                    {businessCountLabel(cat.businessCount)}
                  </span>
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealStagger>
      )}
    </div>
  );
}
