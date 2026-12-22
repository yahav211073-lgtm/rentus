"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, MapPin, Search, SlidersHorizontal, Tag, X } from "lucide-react";
import { BusinessLogo } from "@/components/business/BusinessLogo";
import { FilterBottomSheet, type FilterOptions } from "@/components/search/FilterBottomSheet";
import { useStoredJson, writeStored } from "@/lib/hooks/browser-state";
import { cn } from "@/lib/utils";
import type { BusinessSuggestion } from "@/lib/repo/search";

const HISTORY_KEY = "index:recent-searches";
const HISTORY_MAX = 6;
const EMPTY_HISTORY: string[] = [];

type Item =
  | { type: "business"; label: string; sub: string; href: string; logoUrl: string | null }
  | { type: "category" | "city"; label: string; sub: string; href: string };

/**
 * שדה החיפוש של האתר: בעמוד הבית, בקטגוריה ובתוצאות.
 *
 * ההצעות אמיתיות: חברות מפורסמות מ-/api/search/suggest, וקטגוריות
 * וערים מהמערכת. שדה ריק מציג את החיפושים האחרונים של הגולש (נשמרים
 * במכשיר בלבד) ואת קטגוריות-העל.
 *
 * combobox מלא במקלדת: חצים, Enter, Escape, עם aria-activedescendant.
 */
export function GlobalSearch({
  defaultQuery = "", params = "", filterButton = true, className, ...options
}: FilterOptions & {
  defaultQuery?: string;
  /** מסננים פעילים (query string) שחיפוש חדש צריך לשמור */
  params?: string;
  filterButton?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(defaultQuery);
  const [open, setOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [found, setFound] = useState<{ q: string; items: BusinessSuggestion[] }>({ q: "", items: [] });
  const history = useStoredJson<string[]>("local", HISTORY_KEY, EMPTY_HISTORY);
  const q = query.trim();

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  useEffect(() => {
    if (!open || q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d: { items: BusinessSuggestion[] }) => setFound({ q, items: d.items }))
        .catch(() => { /* בוטל או נכשל: נשארות הצעות הקטגוריה והעיר */ });
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  const { categories, cities } = options;
  const items = useMemo<Item[]>(() => {
    if (!q) return [];
    const has = (s: string) => s.toLowerCase().includes(q.toLowerCase());
    return [
      ...categories.filter((c) => has(c.name)).slice(0, 4)
        .map((c) => ({ type: "category" as const, label: c.name, sub: "קטגוריה", href: `/category/${c.slug}` })),
      // תוצאות מהקלדה קודמת מוצגות רק אם הן עדיין מתאימות למה שכתוב
      ...found.items.filter((b) => found.q === q || has(b.name))
        .map((b) => ({ type: "business" as const, label: b.name, sub: b.sub, href: `/business/${b.slug}`, logoUrl: b.logoUrl })),
      ...cities.filter((c) => has(c.name)).slice(0, 2)
        .map((c) => ({ type: "city" as const, label: c.name, sub: "עיר", href: `/search?city=${c.slug}` })),
    ];
  }, [q, categories, cities, found]);

  function remember(term: string) {
    if (!term) return;
    writeStored("local", HISTORY_KEY, [term, ...history.filter((h) => h !== term)].slice(0, HISTORY_MAX));
  }
  function run(term: string) {
    remember(term);
    const next = new URLSearchParams(params);
    if (term) next.set("q", term); else next.delete("q");
    next.delete("page");
    setOpen(false);
    inputRef.current?.blur();
    router.push(`/search${next.size ? `?${next}` : ""}`);
  }
  function pick(item: Item) {
    remember(item.label);
    setOpen(false);
    router.push(item.href);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { setOpen(false); setActiveIndex(-1); return; }
    if (!open || items.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIndex((i) => (i + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIndex((i) => (i <= 0 ? items.length - 1 : i - 1)); }
    else if (e.key === "Enter" && items[activeIndex]) { e.preventDefault(); pick(items[activeIndex]); }
  }

  const topLevel = categories.filter((c) => !c.parentId);
  const showList = open && items.length > 0;
  const showEmpty = open && !q && (history.length > 0 || topLevel.length > 0);

  return (
    <div ref={rootRef} className={cn("relative z-30", className)}>
      <form
        role="search" aria-label="חיפוש להשכרה"
        onSubmit={(e) => { e.preventDefault(); run(q); }}
        className="flex h-[3.25rem] items-center rounded-full bg-field ps-1 pe-1 ring-1 ring-inset ring-ink-900/5 transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-accent-500 lg:h-14"
      >
        <button type="submit" aria-label="חיפוש" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand-900">
          <Search className="h-[1.35rem] w-[1.35rem]" strokeWidth={2.2} aria-hidden="true" />
        </button>
        <input
          ref={inputRef}
          type="search" enterKeyHint="search" autoComplete="off"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActiveIndex(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="מה תרצו להשכיר?"
          aria-label="מה תרצו להשכיר?"
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          /* 16px: ספארי מזייף זום על שדה עם גופן קטן יותר */
          className="h-full min-w-0 flex-1 bg-transparent text-[1rem] text-ink-900 outline-none focus-visible:outline-none placeholder:text-ink-600 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button" aria-label="ניקוי החיפוש"
            onClick={() => { setQuery(""); setActiveIndex(-1); inputRef.current?.focus(); }}
            className="grid h-11 w-10 shrink-0 place-items-center text-ink-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {filterButton && (
          <button
            type="button" aria-label="סינון לפי אזור, קטגוריה ועוד" aria-haspopup="dialog"
            onClick={() => { setOpen(false); setFiltersOpen(true); }}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-brand-900 shadow-sm transition-transform active:scale-95"
          >
            <SlidersHorizontal className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
          </button>
        )}
      </form>

      <AnimatePresence>
        {(showList || showEmpty) && (
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -4 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-full mt-2 max-h-[min(60dvh,26rem)] overflow-y-auto rounded-[var(--radius-banner)] bg-white p-2 shadow-[var(--shadow-float)] ring-1 ring-ink-900/5"
          >
            {showList ? (
              <ul id={listId} role="listbox" aria-label="הצעות חיפוש">
                {items.map((s, i) => (
                  <li
                    key={s.href} id={`${listId}-${i}`} role="option" aria-selected={i === activeIndex}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => pick(s)}
                    className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2", i === activeIndex && "bg-ink-100")}
                  >
                    {s.type === "business" ? (
                      <BusinessLogo src={s.logoUrl} name="" className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-ink-100" imgClassName="p-1" />
                    ) : (
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-field text-brand-800">
                        {s.type === "city" ? <MapPin className="h-4.5 w-4.5" aria-hidden="true" /> : <Tag className="h-4.5 w-4.5" aria-hidden="true" />}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">{s.label}</span>
                      <span className="block truncate text-xs text-ink-600">{s.sub}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-4 p-2">
                {history.length > 0 && (
                  <Group title="חיפושים אחרונים">
                    {history.map((h) => (
                      <Suggest key={h} onClick={() => { setQuery(h); run(h); }}>
                        <Clock className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />{h}
                      </Suggest>
                    ))}
                  </Group>
                )}
                {topLevel.length > 0 && (
                  <Group title="קטגוריות">
                    {topLevel.slice(0, 8).map((c) => (
                      <Suggest key={c.slug} onClick={() => { setOpen(false); router.push(`/category/${c.slug}`); }}>{c.name}</Suggest>
                    ))}
                  </Group>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {filterButton && (
        <FilterBottomSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} initial={params} {...options} />
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold text-ink-600">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Suggest({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" onClick={onClick}
      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-field px-4 text-[0.8125rem] font-semibold text-ink-800 transition-colors hover:bg-ink-200"
    >
      {children}
    </button>
  );
}
