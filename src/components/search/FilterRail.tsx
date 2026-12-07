"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, RotateCcw, SlidersHorizontal, Star, X } from "lucide-react";
import type { SearchResult } from "@/types/domain";
import { seedTags } from "@/data/seed";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";
import type { FlatCategory, SimpleCity } from "@/lib/repo/taxonomy";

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
 * במובייל הפאנל נפתח כמגירה תחתונה — שם האגודל נמצא.
 */

interface Props {
  facets: SearchResult["facets"];
  total: number;
  categories: FlatCategory[];
  cities: SimpleCity[];
  /** תוכן נוסף מתחת לתיבת המסננים בעמודת הצד — למשל מדריכים מומלצים. דסקטופ בלבד. */
  children?: React.ReactNode;
}

const RATING_OPTIONS = [4.5, 4, 3.5];
const PRICE_OPTIONS = [
  { value: 1, label: "₪" },
  { value: 2, label: "₪₪" },
  { value: 3, label: "₪₪₪" },
  { value: 4, label: "₪₪₪₪" },
];

export function FilterRail({ facets, total, categories, cities, children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useModalLock(mobileOpen);
  useDialogFocus(mobileOpen, sheetRef, () => setMobileOpen(false));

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
  const activeCategory = params.get("category") ?? "";
  const activeRating = params.get("minRating") ?? "";
  const verifiedOnly = params.get("verified") === "1";

  const activeCount =
    activeTags.length + activePrices.length +
    (activeCity ? 1 : 0) + (activeCategory ? 1 : 0) +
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
    <>
      {/* דסקטופ — עמודה דביקה */}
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
        {children && <div className="mt-5">{children}</div>}
      </aside>

      {/* מובייל — גלולה צפה מעל סרגל הניווט התחתון + מגירה תחתונה.
          קודם היא ישבה ב-bottom-5 בפינה, כלומר בדיוק מתחת לסרגל
          הניווט שנוסף — ולא נראתה בכלל. עכשיו היא ממורכזת ויושבת
          מעליו: זו הפעולה השנייה בחשיבותה בעמוד תוצאות, והמרכז
          התחתון הוא המקום שהאגודל מגיע אליו בלי לשנות אחיזה. */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        data-floating-ui
        className="glass-strong fixed z-[72] inline-flex min-h-12 -translate-x-1/2 items-center gap-2 rounded-full px-5 text-sm font-bold text-brand-900 transition-transform active:scale-95 lg:hidden"
        /* left פיזי ולא insetInlineStart: ב-RTL הקיצור מתמפה ל-right,
           ואילו translateX(-50%) הוא חסר-כיוון תמיד — הצירוף שלהם
           הזיז את הגלולה חצי-רוחב שמאלה מהמרכז במקום למרכז. */
        style={{ left: "50%", bottom: "calc(var(--spacing-bottom-inset) + 0.75rem)" }}
      >
        <SlidersHorizontal className="h-4 w-4" />
        סינון
        {activeCount > 0 && (
          <span className="capsule-navy grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-2xs font-bold">
            {activeCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[80] bg-brand-950/35 backdrop-blur-[3px] lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              ref={sheetRef}
              role="dialog" aria-modal="true" aria-label="מסנני חיפוש"
              tabIndex={-1}
              initial={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
              transition={{ type: "spring", damping: 32, stiffness: 320 }}
              /* max-h ב-dvh ולא vh: בספארי vh כולל את שורת הכתובת, והמגירה
                 נחתכה מתחת לה. dvh עוקב גם אחרי פתיחת המקלדת. */
              className="glass-strong fixed inset-x-2 bottom-2 z-[81] flex max-h-[86dvh] flex-col overflow-hidden rounded-[1.75rem] lg:hidden"
              style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
            >
              <span className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-brand-200" aria-hidden="true" />
              <div className="flex items-center justify-between px-4 pb-3 pt-2">
                <h2 className="font-display text-xl text-brand-900">סינון תוצאות</h2>
                <button
                  type="button" onClick={() => setMobileOpen(false)}
                  aria-label="סגירת מסננים"
                  data-dialog-autofocus
                  className="glass-tint grid h-11 w-11 place-items-center rounded-full text-brand-800"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{content}</div>
              <div className="grid gap-2 border-t border-brand-100/70 p-3">
                <Button variant="accent" size="lg" fullWidth onClick={() => setMobileOpen(false)}>
                  הצגת {total} תוצאות
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  disabled={activeCount === 0}
                  onClick={clearAll}
                  icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                >
                  איפוס סינון
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * תקציר המסננים הפעילים שמופיע מעל התוצאות במובייל.
 *
 * במגירה סגורה אי אפשר היה לדעת למה מתקבלות שלוש תוצאות בלבד.
 * ה־chips משאירים את הסיבה גלויה ומאפשרים להסיר מסנן בנגיעה אחת,
 * בלי לפתוח שוב את כל ה־sheet.
 */
export function ActiveFilterChips({
  categories, cities,
}: { categories: FlatCategory[]; cities: SimpleCity[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const listValues = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? [];
  const chips: { key: string; value: string; label: string }[] = [];
  const category = params.get("category");
  const city = params.get("city");
  const rating = params.get("minRating");

  if (category) {
    chips.push({
      key: "category",
      value: category,
      label: categories.find((item) => item.slug === category)?.name ?? category,
    });
  }
  if (city) {
    chips.push({
      key: "city",
      value: city,
      label: cities.find((item) => item.slug === city)?.name ?? city,
    });
  }
  if (rating) chips.push({ key: "minRating", value: rating, label: `דירוג ${rating}+` });
  for (const value of listValues("price")) {
    chips.push({
      key: "price",
      value,
      label: PRICE_OPTIONS.find((item) => String(item.value) === value)?.label ?? value,
    });
  }
  for (const value of listValues("tags")) {
    chips.push({
      key: "tags",
      value,
      label: seedTags.find((item) => item.slug === value)?.name ?? value,
    });
  }
  if (params.get("verified") === "1") {
    chips.push({ key: "verified", value: "1", label: "מאומתות בלבד" });
  }

  if (chips.length === 0) return null;

  function navigate(next: URLSearchParams) {
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.push(`${pathname}${query ? `?${query}` : ""}`, { scroll: false }));
  }

  function remove(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (key === "price" || key === "tags") {
      const remaining = listValues(key).filter((item) => item !== value);
      if (remaining.length) next.set(key, remaining.join(","));
      else next.delete(key);
    } else {
      next.delete(key);
    }
    navigate(next);
  }

  function clear() {
    const next = new URLSearchParams();
    const query = params.get("q");
    if (query) next.set("q", query);
    navigate(next);
  }

  return (
    <div className={cn("mb-4 lg:hidden", pending && "opacity-60")} aria-label="מסננים פעילים">
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1">
        {chips.map((chip) => (
          <button
            key={`${chip.key}-${chip.value}`}
            type="button"
            onClick={() => remove(chip.key, chip.value)}
            aria-label={`הסרת המסנן ${chip.label}`}
            className="glass-tint inline-flex h-11 shrink-0 snap-start items-center gap-2 rounded-full px-3.5 text-xs font-bold text-brand-800 transition-colors active:bg-brand-50"
          >
            {chip.label}
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ))}
        <button
          type="button"
          onClick={clear}
          className="h-11 shrink-0 snap-start px-2 text-xs font-bold text-brand-700 underline-offset-2 hover:underline"
        >
          ניקוי הכול
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   רכיבי עזר
   ============================================================================ */

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-2xs font-bold uppercase tracking-wide text-ink-400">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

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
        checked ? "bg-brand-50 font-bold text-brand-900 ring-1 ring-brand-200" : "text-ink-600 hover:bg-brand-50/60",
      )}
    >
      <span className="truncate">{label}</span>
      {count != null && (
        <span className="shrink-0 text-2xs tabular-nums text-ink-400">{count}</span>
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
        <span className="shrink-0 text-2xs tabular-nums text-ink-400">{count}</span>
      )}
    </label>
  );
}

function Chip({
  children, active, onClick,
}: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors",
        active
          ? "capsule-navy border-transparent"
          : "border-brand-100 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50",
      )}
    >
      {children}
    </button>
  );
}
