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
          className="h-12 w-full rounded-full field-glass text-base text-ink-900"
          style={{ paddingInlineStart: "2.75rem", paddingInlineEnd: "1rem" }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-tint rounded-[1.375rem] p-10 text-center">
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
              {/* כרטיס בסגנון Houzz: תמונה גבוהה בצורת 3:4 עם גלולה לבנה
                  בתחתית — השם והספירה בתוך הגלולה. */}
              <Link
                href={`/category/${cat.slug}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-ink-100 transition-transform duration-300 hover:-translate-y-1 motion-reduce:transform-none"
              >
                <CategoryThumb
                  imageUrl={cat.imageUrl}
                  icon={cat.icon}
                  name=""
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 46vw, 330px"
                  iconClassName="h-12 w-12"
                  className="absolute inset-0 h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] motion-reduce:transform-none"
                />
                <span className="absolute inset-x-3 bottom-3 rounded-full bg-white px-4 py-2.5 shadow-[0_6px_20px_-8px_rgb(0_0_0/0.35)] sm:inset-x-4 sm:bottom-4 sm:py-3">
                  <span className="block truncate text-sm font-bold leading-tight text-ink-900 sm:text-lg">{cat.name}</span>
                  <span className="block truncate text-2xs text-ink-500 sm:text-xs">
                    <span className="hidden sm:inline">{cat.parentName ? `${cat.parentName} · ` : ""}</span>{businessCountLabel(cat.businessCount)}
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
