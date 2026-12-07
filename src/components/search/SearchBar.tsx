"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Building2, ChevronDown, Clock, MapPin, Search, Tag, TrendingUp, X } from "lucide-react";
import { seedBusinesses, seedTrendingSearches } from "@/data/seed";
import { useStoredJson, writeStored } from "@/lib/hooks/browser-state";
import { cn } from "@/lib/utils";
import type { SimpleCity } from "@/lib/repo/taxonomy";

/** תואם גם ל-Category (מהעץ) וגם ל-FlatCategory — כל מה שצריך כאן הוא שלושה שדות. */
interface SearchCategory {
  slug: string;
  name: string;
  parentId?: string | null;
}

/**
 * שורת החיפוש הראשית.
 *
 * שלושה שדות: מה מחפשים, איפה, ובאיזו קטגוריה. בדסקטופ הם יושבים
 * בשורה אחת עם מפרידים; במובייל הם נערמים.
 *
 * ההשלמה האוטומטית:
 * · פותחת ברשימת "חיפושים חמים" + היסטוריה, עוד לפני שהוקלד תו.
 *   שדה חיפוש ריק שלא מציע כלום הוא הזדמנות מבוזבזת.
 * · ניווט מלא במקלדת: חצים, Enter, Escape. aria-activedescendant
 *   מדווח לקורא מסך על הפריט הפעיל בלי להזיז את הפוקוס מהשדה —
 *   זו התבנית הנכונה ל-combobox.
 * · ההיסטוריה ב-localStorage בלבד. חיפושים של גולש אנונימי לא
 *   נשמרים בשרת עם זיהוי.
 */

const HISTORY_KEY = "index:recent-searches";
const HISTORY_MAX = 6;

/* קבוע ברמת המודול: ברירת מחדל חדשה בכל רינדור הייתה מבטלת
   את ה-memo של useStoredJson. */
const EMPTY_HISTORY: string[] = [];

interface Suggestion {
  type: "business" | "category" | "city" | "term";
  label: string;
  sub?: string;
  href: string;
  icon?: string | null;
}

interface Props {
  variant?: "hero" | "compact";
  className?: string;
  defaultQuery?: string;
  categories?: SearchCategory[];
  cities?: SimpleCity[];
}

export function SearchBar({
  variant = "hero", className, defaultQuery = "", categories = [], cities = [],
}: Props) {
  const router = useRouter();
  const reduced = useReducedMotion();

  const [query, setQuery] = useState(defaultQuery);
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // ההיסטוריה נקראת מ-localStorage דרך useSyncExternalStore.
  // אחסון חסום (מצב פרטי) פשוט מחזיר רשימה ריקה.
  const history = useStoredJson<string[]>("local", HISTORY_KEY, EMPTY_HISTORY);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // סגירה בלחיצה מחוץ לרכיב
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  /**
   * ההצעות. בזמן פיתוח הן מסוננות מקומית מתוך תוכן ההדגמה;
   * כשיש Supabase הן מגיעות מ-/api/search/suggest עם debounce.
   */
  const suggestions = useMemo<Suggestion[]>(() => {
    const q = query.trim();
    if (q.length < 1) return [];

    const norm = (s: string) => s.toLowerCase();
    const match = (s: string) => norm(s).includes(norm(q));
    const out: Suggestion[] = [];

    for (const b of seedBusinesses) {
      if (match(b.name) || (b.tagline && match(b.tagline))) {
        out.push({
          type: "business", label: b.name,
          sub: [b.primaryCategory?.name, b.city?.name].filter(Boolean).join(" · "),
          href: `/business/${b.slug}`,
        });
      }
      if (out.length >= 4) break;
    }

    for (const c of categories) {
      if (match(c.name)) {
        out.push({
          type: "category", label: c.name,
          href: `/category/${c.slug}`,
        });
      }
      if (out.length >= 8) break;
    }

    for (const c of cities) {
      if (match(c.name)) {
        out.push({ type: "city", label: c.name, sub: "עיר", href: `/search?city=${c.slug}` });
      }
      if (out.length >= 10) break;
    }

    return out.slice(0, 8);
  }, [query, categories, cities]);

  const showEmptyState = open && query.trim().length === 0;
  const items = showEmptyState ? [] : suggestions;

  function saveToHistory(term: string) {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...history.filter((h) => h !== clean)].slice(0, HISTORY_MAX);
    writeStored("local", HISTORY_KEY, next);
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    saveToHistory(query);

    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    if (category) params.set("category", category);

    setOpen(false);
    router.push(`/search?${params.toString()}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      saveToHistory(items[activeIndex].label);
      router.push(items[activeIndex].href);
      setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const isHero = variant === "hero";

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      {/*
        מבנה מובייל שונה מהותית מדסקטופ, לא ערימה שלו.

        בדסקטופ שלושת השדות והכפתור יושבים בשורה אחת. הערימה הישירה של
        אותו מבנה במובייל ייצרה ארבע שורות בגובה מלא — כרטיס חיפוש שתפס
        שני-שליש מהמסך והציג בדיוק את אותו מידע.

        במקום זה: שורה אחת של שדה חיפוש + כפתור, ומתחתיה שני מסנני
        גלולה בשתי עמודות. אותם שלושה שדות בדיוק, בשליש מהגובה.
        md:contents מבטל את שתי המעטפות מ-768 ומעלה, כך שהילדים
        חוזרים להיות ילדים ישירים של ה-flex ושורת הדסקטופ נשארת
        בדיוק כפי שהייתה — בלי DOM כפול ובלי חוקי דריסה.
      */}
      <form
        onSubmit={submit}
        role="search"
        aria-label="חיפוש להשכרה"
        className={cn(
          "relative flex flex-col gap-2 p-2 md:flex-row md:items-center md:gap-0 md:p-1.5",
          /* Liquid Glass: על ההירו זכוכית אטומה יותר (טקסט מעל תמונה),
             בעמודים הלבנים זכוכית רגילה עם גוון כחול ומסגרת. */
          /* בהירו במובייל אין כרטיס: כל שדה הוא גלולה לבנה עצמאית על
             התמונה, כמו בהדמיות. מ-md חוזרת שורת הזכוכית הרציפה. */
          isHero ? "search-hero p-0 md:rounded-full md:p-1.5" : "glass rounded-[1.25rem] md:rounded-full",
        )}
      >
        <div className="flex items-center gap-2 md:contents">
          {/* מה מחפשים */}
          <div className="relative flex flex-1 items-center gap-2.5 rounded-xl bg-white px-3.5 shadow-[0_6px_18px_-12px_rgb(12_29_64/0.45)] ring-1 ring-brand-100 md:rounded-full md:bg-transparent md:shadow-none md:py-1 md:ring-0">
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setOpen(true); setActiveIndex(-1); }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              placeholder="מה אתם מחפשים?"
              aria-label="מה אתם מחפשים"
              role="combobox"
              aria-expanded={open}
              aria-controls="search-suggestions"
              aria-autocomplete="list"
              aria-activedescendant={activeIndex >= 0 ? `suggestion-${activeIndex}` : undefined}
              /* 16px מפורש במובייל: ספארי מזייף זום על כל שדה שגופנו
                 קטן מ-16px בפוקוס, והזום הזה לא חוזר לאחור. */
              className="w-full bg-transparent py-2.5 text-[1rem] text-ink-900 outline-none placeholder:text-ink-400 md:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(""); inputRef.current?.focus(); }}
                aria-label="ניקוי החיפוש"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* כפתור מובייל — ריבוע צמוד לשדה, כמו בכל אפליקציית חיפוש */}
          <button
            type="submit"
            aria-label="חיפוש"
            className="cta grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform active:scale-95 md:hidden"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <Divider />

        <div className="grid grid-cols-2 gap-2 md:contents">
          <SelectField
            icon={<Building2 className="h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />}
            value={category}
            onChange={setCategory}
            label="כל הקטגוריות"
            ariaLabel="בחירת קטגוריה"
            options={categories.map((c) => ({ value: c.slug, label: c.parentId ? `— ${c.name}` : c.name }))}
          />

          <Divider />

          <SelectField
            icon={<MapPin className="h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />}
            value={city}
            onChange={setCity}
            label="כל האזורים"
            ariaLabel="בחירת אזור"
            options={cities.map((c) => ({ value: c.slug, label: c.name }))}
          />
        </div>

        {/* בהירו זה כפתור עם מילים ולא ריבוע אייקון. הפעולה הראשית
            של העמוד ראויה לתווית: "חפש עכשיו" אומר מה יקרה, זכוכית
            מגדלת לבדה מבקשת מהגולש לנחש. בשורה הקומפקטית אין מקום
            לטקסט, ושם האייקון נשאר. במובייל הכפתור הזה מוסתר לגמרי
            לטובת הריבוע שצמוד לשדה. */}
        <button
          type="submit"
          aria-label="חיפוש"
          className={cn(
            "cta hidden shrink-0 font-bold transition-transform active:scale-95 md:block",
            isHero
              ? "md:inline-flex md:h-12 md:items-center md:justify-center md:gap-2 md:rounded-full md:px-7 md:text-base"
              : "md:grid md:h-11 md:w-11 md:place-items-center md:rounded-full",
          )}
        >
          <Search className={isHero ? "h-4.5 w-4.5" : "h-5 w-5"} />
          {isHero && <span className="hidden sm:inline">חפש עכשיו</span>}
        </button>
      </form>

      {/* --- חלונית ההצעות --- */}
      <AnimatePresence>
        {open && (items.length > 0 || showEmptyState) && (
          <motion.div
            id="search-suggestions"
            role="listbox"
            aria-label="הצעות חיפוש"
            initial={{ opacity: 0, y: reduced ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[1.25rem] p-2"
          >
            {showEmptyState ? (
              <div className="space-y-4 p-2">
                {history.length > 0 && (
                  <div>
                    <SectionLabel icon={<Clock className="h-3.5 w-3.5" />}>חיפושים אחרונים</SectionLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {history.map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => { setQuery(h); inputRef.current?.focus(); }}
                          className="rounded-full border border-ink-200 px-3 py-1.5 text-xs text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <SectionLabel icon={<TrendingUp className="h-3.5 w-3.5" />}>חיפושים חמים</SectionLabel>
                  <div className="flex flex-wrap gap-1.5">
                    {seedTrendingSearches.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setQuery(t); inputRef.current?.focus(); }}
                        className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-100"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <ul className="max-h-[min(60vh,420px)] overflow-y-auto">
                {items.map((s, i) => (
                  <li key={`${s.type}-${s.label}-${i}`}>
                    <button
                      type="button"
                      id={`suggestion-${i}`}
                      role="option"
                      aria-selected={i === activeIndex}
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => { saveToHistory(s.label); router.push(s.href); setOpen(false); }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-start transition-colors",
                        i === activeIndex ? "bg-brand-50" : "hover:bg-ink-50",
                      )}
                    >
                      <span className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-sm",
                        s.type === "business" ? "bg-brand-100 text-brand-700"
                          : s.type === "category" ? "bg-accent-100 text-accent-700"
                          : "bg-ink-100 text-ink-500",
                      )}>
                        {s.type === "business" ? <Building2 className="h-4 w-4" />
                          : s.type === "city" ? <MapPin className="h-4 w-4" />
                          : <Tag className="h-4 w-4" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-800">{s.label}</span>
                        {s.sub && <span className="block truncate text-xs text-ink-400">{s.sub}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Divider() {
  return <span className="hidden h-8 w-px shrink-0 bg-brand-100 md:block" aria-hidden="true" />;
}

function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wide text-ink-400">
      {icon}
      {children}
    </p>
  );
}

/**
 * select מעוצב.
 * ה-select עצמו נשאר במקומו ושקוף מעל התצוגה — כך התפריט הוא
 * התפריט המקורי של המערכת (נגיש, עובד במובייל), והמראה שלנו.
 */
function SelectField({
  icon, value, onChange, label, options, ariaLabel,
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  label: string;
  ariaLabel: string;
  options: { value: string; label: string }[];
}) {
  const selected = options.find((o) => o.value === value);

  return (
    /* במובייל זו גלולה עצמאית בתוך רשת שתי עמודות — גבול משלה, רקע
       משלה, גובה 40px. בדסקטופ היא חוזרת להיות מקטע שקוף בתוך השורה
       הרציפה, מופרד בקו אנכי בלבד. */
    <div className="relative flex h-11 items-center gap-1.5 rounded-xl bg-white px-3 shadow-[0_6px_18px_-12px_rgb(12_29_64/0.45)] ring-1 ring-brand-100 focus-within:ring-2 focus-within:ring-brand-500 md:h-auto md:min-w-[168px] md:gap-2.5 md:bg-transparent md:px-3 md:py-1 md:ring-0">
      {icon}
      <span className={cn("min-w-0 flex-1 truncate text-sm md:text-base", selected ? "text-ink-900" : "text-ink-400")}>
        {selected?.label ?? label}
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
