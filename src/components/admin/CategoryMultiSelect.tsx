"use client";

import { useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { FlatCategory } from "@/lib/repo/taxonomy";

/**
 * בחירת כמה קטגוריות לחברה אחת.
 *
 * לקוח שמשכיר גם משאיות וגם יאכטות הוא חברה אחת עם פרופיל אחד —
 * לא שתי רשומות. הבחירה כאן נשמרת כשורות ב-business_categories,
 * והחברה מופיעה בכל קטגוריה שסומנה (וגם בקטגוריית האב שלה).
 *
 * "קטגוריה ראשית" קובעת את פירורי הלחם ואת "חברות דומות". כשנבחרה
 * קטגוריה אחת היא הראשית אוטומטית, ולכן הבורר מופיע רק משתיים ומעלה.
 *
 * השדות נשלחים כ-categoryIds (מרובה) ו-primaryCategoryId — גם בטופס
 * היצירה (FormData) וגם בטופס העריכה.
 */
export function CategoryMultiSelect({
  categories, defaultSelected = [], defaultPrimary = null,
}: {
  categories: FlatCategory[];
  defaultSelected?: string[];
  defaultPrimary?: string | null;
}) {
  const uid = useId();
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const [primary, setPrimary] = useState<string | null>(defaultPrimary ?? defaultSelected[0] ?? null);
  const [filter, setFilter] = useState("");

  const parents = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);
  const orphans = categories.filter((c) => c.parentId && !categories.some((p) => p.id === c.parentId));
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const effectivePrimary = primary && selected.includes(primary) ? primary : selected[0] ?? null;
  const q = filter.trim();
  const matches = (c: FlatCategory) => !q || c.name.includes(q);

  function toggle(id: string, on: boolean) {
    setSelected((prev) => (on ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));
  }

  function row(c: FlatCategory, nested: boolean) {
    const checked = selected.includes(c.id);
    return (
      <label
        key={c.id}
        className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xs px-2 text-sm hover:bg-ink-50 ${nested ? "ps-7 text-ink-600" : "font-bold text-ink-800"}`}
      >
        <input
          type="checkbox"
          name="categoryIds"
          value={c.id}
          checked={checked}
          onChange={(e) => toggle(c.id, e.target.checked)}
          className="h-4 w-4 shrink-0 accent-brand-700"
        />
        <span className="min-w-0 flex-1 truncate">{c.name}</span>
        {checked && effectivePrimary === c.id && selected.length > 1 && (
          <span className="shrink-0 rounded-xs bg-brand-50 px-1.5 py-0.5 text-2xs font-bold text-brand-700">ראשית</span>
        )}
      </label>
    );
  }

  return (
    <fieldset className="rounded-xs border border-ink-200 p-3">
      <legend className="px-1 text-xs font-bold text-ink-600">
        קטגוריות <span className="font-normal text-ink-400">(אפשר לבחור כמה)</span>
      </legend>

      {categories.length > 10 && (
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" style={{ insetInlineStart: "0.625rem" }} aria-hidden="true" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="סינון קטגוריות..."
            aria-label="סינון רשימת הקטגוריות"
            className="h-10 w-full rounded-xs border border-ink-200 text-base outline-none focus:border-brand-400 sm:text-sm"
            style={{ paddingInlineStart: "2.25rem", paddingInlineEnd: "0.75rem" }}
          />
        </div>
      )}

      <div className="max-h-72 overflow-y-auto overscroll-contain">
        {parents.map((p) => {
          const kids = childrenOf(p.id);
          const visibleKids = kids.filter(matches);
          if (!matches(p) && visibleKids.length === 0) return null;
          return (
            <div key={p.id} className="border-t border-ink-100 py-1 first:border-t-0">
              {row(p, false)}
              {(q ? visibleKids : kids).map((k) => row(k, true))}
            </div>
          );
        })}
        {orphans.filter(matches).map((c) => row(c, false))}
      </div>

      {/* קטגוריה שנבחרה אבל מוסתרת כרגע מהרשימה (סינון) עדיין נשלחת */}
      {selected
        .filter((id) => q && byId.get(id) && !matches(byId.get(id)!))
        .map((id) => <input key={id} type="hidden" name="categoryIds" value={id} />)}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
        <span className="text-xs text-ink-500" aria-live="polite">
          {selected.length === 0
            ? "לא נבחרה קטגוריה — החברה לא תופיע בעמודי הקטגוריות."
            : selected.length === 1
              ? "נבחרה קטגוריה אחת."
              : `נבחרו ${selected.length} קטגוריות.`}
        </span>
        {selected.length > 1 && (
          <label htmlFor={`${uid}-primary`} className="ms-auto flex items-center gap-2 text-xs font-bold text-ink-600">
            קטגוריה ראשית
            <select
              id={`${uid}-primary`}
              name="primaryCategoryId"
              value={effectivePrimary ?? ""}
              onChange={(e) => setPrimary(e.target.value)}
              className="h-10 rounded-xs border border-ink-200 bg-white px-2 text-base font-normal outline-none focus:border-brand-400 sm:text-sm"
            >
              {selected.map((id) => (
                <option key={id} value={id}>{byId.get(id)?.name ?? id}</option>
              ))}
            </select>
          </label>
        )}
        {selected.length === 1 && <input type="hidden" name="primaryCategoryId" value={selected[0]} />}
      </div>
    </fieldset>
  );
}
