"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, RotateCcw, SlidersHorizontal, Star } from "lucide-react";
import type { SearchResult } from "@/types/domain";
import { seedTags } from "@/data/seed";
import { Chip, FilterGroup, PRICE_OPTIONS, RATING_OPTIONS } from "@/components/search/filter-ui";
import { cn } from "@/lib/utils";
import type { FlatCategory, SimpleArea, SimpleCity } from "@/lib/repo/taxonomy";

/**
 * מסננים.
 *
 * מצב המסננים חי ב-URL ולא ב-state מקומי. זו החלטה מרכזית:
 *   · תוצאות מסוננות ניתנות לשיתוף ולסימניה
 *   · כפתור "אחורה" בדפדפן עובד כמו שמצפים
 *   · השרת מרנדר את התוצאות הנכונות מיד, בלי הבהוב
 *
 * הניווט עטוף ב-useTransition כך שהרשימה הקודמת נשארת על המסך
 * ומתעמעמת קלות בזמן הטעינה, במקום להיעלם ולהחליף את עצמה
 * בשלד. זה מה שגורם לסינון להרגיש מיידי גם כשהוא לא.
 *
 * דסקטופ בלבד. במובייל אותם פרמטרים נשלטים מ-FilterBar + FilterBottomSheet.
 */

interface Props {
  facets: SearchResult["facets"];
  categories: FlatCategory[];
  cities: SimpleCity[];
  areas: SimpleArea[];
}

export function FilterRail({ facets, categories, cities, areas }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  /** כותב ערך ל-URL. null מוחק את הפרמטר. תמיד מאפס לעמוד 1. */
  const setParam = useCallback((key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    // שינוי מסנן תמיד מחזיר לעמוד הראשון. בלי זה המשתמש מסנן
    // ונוחת על עמוד 4 של תוצאות שכבר לא קיימות.
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  }, [params, pathname, router]);

  const toggleInList = useCallback((key: string, value: string) => {
    const current = params.get(key)?.split(",").filter(Boolean) ?? [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setParam(key, next.length ? next.join(",") : null);
  }, [params, setParam]);

  const activeTags = params.get("tags")?.split(",").filter(Boolean) ?? [];
  const activePrices = params.get("price")?.split(",").filter(Boolean) ?? [];
  const activeCity = params.get("city") ?? "";
  const activeArea = params.get("area") ?? "";
  const activeCategory = params.get("category") ?? "";
  const activeRating = params.get("minRating") ?? "";
  const verifiedOnly = params.get("verified") === "1";

  const activeCount =
    activeTags.length + activePrices.length +
    (activeCity ? 1 : 0) + (activeArea ? 1 : 0) + (activeCategory ? 1 : 0) +
    (activeRating ? 1 : 0) + (verifiedOnly ? 1 : 0);

  function clearAll() {
    const next = new URLSearchParams();
    const q = params.get("q");
    // מונח החיפוש נשאר. "ניקוי מסננים" הוא לא "התחל מחדש".
    if (q) next.set("q", q);
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  const content = (
    <div className={cn("space-y-6", isPending && "opacity-60 transition-opacity")}>
      <FilterGroup title="קטגוריה">
        <ScrollList>
          <RadioRow
            label="כל הקטגוריות"
            checked={!activeCategory}
            onSelect={() => setParam("category", null)}
          />
          {categories.map((c) => (
            <RadioRow
              key={c.slug}
              label={c.parentId ? `— ${c.name}` : c.name}
              count={facets?.categories.find((f) => f.slug === c.slug)?.count}
              checked={activeCategory === c.slug}
              onSelect={() => setParam("category", c.slug)}
            />
          ))}
        </ScrollList>
      </FilterGroup>

      {areas.length > 0 && (
        <FilterGroup title="אזור">
          <div className="flex flex-wrap gap-2">
            {areas.map((a) => (
              <Chip key={a.slug} active={activeArea === a.slug} onClick={() => setParam("area", activeArea === a.slug ? null : a.slug)}>
                {a.name}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="עיר">
        <ScrollList>
          <RadioRow
            label="בכל הארץ"
            checked={!activeCity}
            onSelect={() => setParam("city", null)}
          />
          {cities.map((c) => (
            <RadioRow
              key={c.slug}
              label={c.name}
              count={facets?.cities.find((f) => f.slug === c.slug)?.count}
              checked={activeCity === c.slug}
              onSelect={() => setParam("city", c.slug)}
            />
          ))}
        </ScrollList>
      </FilterGroup>

      <FilterGroup title="דירוג מינימלי">
        <div className="flex flex-wrap gap-2">
          {RATING_OPTIONS.map((r) => (
            <Chip
              key={r}
              active={activeRating === String(r)}
              onClick={() => setParam("minRating", activeRating === String(r) ? null : String(r))}
            >
              <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" aria-hidden="true" />
              {r}+
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="טווח מחירים">
        <div className="flex flex-wrap gap-2">
          {PRICE_OPTIONS.map((p) => (
            <Chip
              key={p.value}
              active={activePrices.includes(String(p.value))}
              onClick={() => toggleInList("price", String(p.value))}
            >
              {p.label}
            </Chip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="מאפיינים">
        <div className="space-y-1.5">
          {seedTags.map((t) => {
            const count = facets?.tags.find((f) => f.slug === t.slug)?.count;
            return (
              <CheckRow
                key={t.slug}
                label={t.name}
                count={count}
                checked={activeTags.includes(t.slug)}
                onToggle={() => toggleInList("tags", t.slug)}
              />
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="אמון">
        <CheckRow
          label="חברות מאומתות בלבד"
          icon={<BadgeCheck className="h-4 w-4 text-brand-600" />}
          checked={verifiedOnly}
          onToggle={() => setParam("verified", verifiedOnly ? null : "1")}
        />
      </FilterGroup>

      {activeCount > 0 && (
        <button
          type="button"
          onClick={clearAll}
          className="flex w-full items-center justify-center gap-2 rounded-sm border border-ink-200 py-2.5 text-sm font-semibold text-ink-600 transition-colors hover:border-danger-500/40 hover:bg-danger-50 hover:text-danger-700"
        >
          <RotateCcw className="h-4 w-4" />
          ניקוי כל המסננים ({activeCount})
        </button>
      )}
    </div>
  );

  return (
      <aside
        className="hidden lg:block lg:w-[276px] lg:shrink-0"
        aria-label="מסנני חיפוש"
      >
        <div className="sticky top-[calc(var(--spacing-header)+16px)] max-h-[calc(100vh-var(--spacing-header)-32px)] overflow-y-auto surface-card p-5">
          <div className="mb-5 flex items-center gap-2 border-b border-ink-100 pb-4">
            <SlidersHorizontal className="h-4.5 w-4.5 text-brand-700" />
            <h2 className="text-sm text-ink-900">סינון תוצאות</h2>
            {activeCount > 0 && (
              <span className="capsule-navy ms-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-2xs font-bold">
                {activeCount}
              </span>
            )}
          </div>
          {content}
        </div>
      </aside>

  );
}

/* ============================================================================
   רכיבי עזר
   ============================================================================ */

/** רשימה גלילה עם גובה מוגבל — מונע מ-12 ערים לדחוף את כל השאר. */
function ScrollList({ children }: { children: React.ReactNode }) {
  return <div className="max-h-52 space-y-0.5 overflow-y-auto pe-1">{children}</div>;
}

function RadioRow({
  label, count, checked, onSelect,
}: { label: string; count?: number; checked: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={checked}
      className={cn(
        "flex min-h-10 w-full items-center justify-between gap-2 rounded-full px-3.5 py-2 text-start text-sm transition-colors",
        checked ? "bg-accent-50 font-bold text-accent-700" : "text-ink-600 hover:bg-brand-50/60",
      )}
    >
      <span className="truncate">{label}</span>
      {count != null && (
        <span className="shrink-0 text-2xs tabular-nums text-ink-500">{count}</span>
      )}
    </button>
  );
}

function CheckRow({
  label, count, checked, onToggle, icon,
}: {
  label: string; count?: number; checked: boolean;
  onToggle: () => void; icon?: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xs px-2.5 py-2 transition-colors hover:bg-ink-50">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-4 w-4 shrink-0 rounded border-ink-300 accent-brand-800"
      />
      {icon}
      <span className={cn("flex-1 truncate text-sm", checked ? "font-bold text-brand-800" : "text-ink-600")}>
        {label}
      </span>
      {count != null && (
        <span className="shrink-0 text-2xs tabular-nums text-ink-500">{count}</span>
      )}
    </label>
  );
}
