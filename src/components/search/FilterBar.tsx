"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { seedTags } from "@/data/seed";
import { SortSelect } from "@/components/search/SortSelect";
import { FilterBottomSheet, type FilterOptions } from "@/components/search/FilterBottomSheet";
import { Chip, PRICE_OPTIONS } from "@/components/search/filter-ui";
import { cn } from "@/lib/utils";

const FILTER_KEYS = ["category", "area", "city", "minRating", "price", "tags", "verified"];

/**
 * שורת הצ'יפים מעל התוצאות: סינון, מיון, המסננים הפעילים (לחיצה מסירה)
 * ואחריהם קיצורים לאזורים.
 *
 * בעמוד קטגוריה (`category`) המסננים מובילים ל-/search עם הקטגוריה
 * מסומנת — עמוד הקטגוריה עצמו נשאר כתובת אחת נקייה ל-SEO.
 */
export function FilterBar({ category, withRail = false, className, ...options }: FilterOptions & {
  category?: string;
  /** בדסקטופ עמודת המסננים מוצגת לצד הרשימה, וכפתור הסינון מיותר */
  withRail?: boolean;
  className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const params = new URLSearchParams(search.toString());
  if (category) { params.set("category", category); params.delete("page"); }

  const labelOf = (key: string, value: string) => {
    switch (key) {
      case "category": return options.categories.find((c) => c.slug === value)?.name;
      case "area": return options.areas.find((a) => a.slug === value)?.name;
      case "city": return options.cities.find((c) => c.slug === value)?.name;
      case "minRating": return `דירוג ${value}+`;
      case "price": return PRICE_OPTIONS.find((p) => String(p.value) === value)?.label;
      case "tags": return seedTags.find((t) => t.slug === value)?.name;
      default: return "פרטי הקשר נבדקו";
    }
  };
  const active = FILTER_KEYS
    .filter((key) => !(category && key === "category"))
    .flatMap((key) => (params.get(key)?.split(",").filter(Boolean) ?? []).map((value) => ({ key, value })));

  function go(next: URLSearchParams) {
    next.delete("page");
    startTransition(() => router.push(`${category ? "/search" : pathname}?${next.toString()}`, { scroll: false }));
  }
  function remove(key: string, value: string) {
    const rest = (params.get(key)?.split(",") ?? []).filter((v) => v !== value);
    const next = new URLSearchParams(params);
    if (rest.length) next.set(key, rest.join(",")); else next.delete(key);
    go(next);
  }

  return (
    <div className={cn(pending && "opacity-60", className)}>
      <div role="group" aria-label="סינון ומיון" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <button
          type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
          className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-navy px-4 text-[0.8125rem] font-bold text-white transition-transform active:scale-95", withRail && "lg:hidden")}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          סינון
          {active.length > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-2xs text-navy">{active.length}</span>
          )}
        </button>
        <SortSelect defaultSort={category ? "rating" : "relevance"} />
        {active.map(({ key, value }) => (
          <Chip key={`${key}-${value}`} active onClick={() => remove(key, value)}>
            {labelOf(key, value) ?? value}
            <X className="h-3.5 w-3.5" aria-label="הסרה" />
          </Chip>
        ))}
        {!params.get("area") && options.areas.map((a) => (
          <Chip key={a.slug} active={false} onClick={() => { const n = new URLSearchParams(params); n.set("area", a.slug); go(n); }}>
            {a.name}
          </Chip>
        ))}
      </div>
      <FilterBottomSheet open={open} onClose={() => setOpen(false)} initial={params.toString()} {...options} />
    </div>
  );
}
