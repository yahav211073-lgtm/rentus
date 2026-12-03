"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { SimpleCity } from "@/lib/repo/taxonomy";
import { cn } from "@/lib/utils";

const clean = (s: string) => s.trim().replace(/\s+/g, " ");

/**
 * שדה עיר: חיפוש בעיר קיימת, או הוספת עיר שאינה ברשימה מתוך השדה.
 *
 * שולח שני שדות נסתרים: cityId (עיר קיימת) או newCityName (עיר חדשה).
 * העיר החדשה נוצרת בשרת רק כשהחברה נשמרת — דרך findOrCreateCity, שמנקה
 * רווחים ומחזירה עיר קיימת אם השם כבר קיים (גם בהבדלי רווחים/רישיות).
 * כך הקלדה של "חיפה " לא יוצרת חיפה שנייה, והעיר החדשה מופיעה ברשימה
 * בפעם הבאה ובסינון באתר.
 *
 * מבנה ARIA של combobox עם listbox: חיצים, Enter ו-Escape עובדים.
 */
export function CityCombobox({
  cities, defaultCityId = null, id,
}: {
  cities: SimpleCity[];
  defaultCityId?: string | null;
  id?: string;
}) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-city`;
  const listId = `${autoId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);

  const initial = cities.find((c) => c.id === defaultCityId) ?? null;
  const [query, setQuery] = useState(initial?.name ?? "");
  const [cityId, setCityId] = useState<string | null>(initial?.id ?? null);
  const [newName, setNewName] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const q = clean(query);
  const matches = useMemo(() => {
    if (!q) return cities.slice(0, 8);
    return cities.filter((c) => c.name.includes(q)).slice(0, 8);
  }, [cities, q]);
  const exact = cities.find((c) => clean(c.name).toLowerCase() === q.toLowerCase());
  const canCreate = q.length > 0 && !exact;
  const options = [
    ...matches.map((c) => ({ kind: "city" as const, id: c.id, label: c.name })),
    ...(canCreate ? [{ kind: "new" as const, id: "__new__", label: q }] : []),
  ];

  function choose(i: number) {
    const o = options[i];
    if (!o) return;
    if (o.kind === "city") {
      setCityId(o.id);
      setNewName(null);
      setQuery(o.label);
    } else {
      setCityId(null);
      setNewName(o.label);
      setQuery(o.label);
    }
    setOpen(false);
  }

  function onType(value: string) {
    setQuery(value);
    setOpen(true);
    setActive(0);
    // הקלדה מבטלת בחירה קודמת. התאמה מדויקת לעיר קיימת נבחרת מיד,
    // כדי שמי שהקליד שם מלא ויצא מהשדה לא ישמור "בלי עיר".
    const match = cities.find((c) => clean(c.name).toLowerCase() === clean(value).toLowerCase());
    setCityId(match?.id ?? null);
    setNewName(null);
  }

  function onBlur() {
    // יציאה מהשדה עם טקסט שאינו עיר קיימת = הוספת עיר חדשה בשם הזה.
    // אחרת המנהל היה רואה שם בשדה ושומר חברה בלי עיר.
    window.setTimeout(() => {
      setOpen(false);
      if (!cityId && q) setNewName(q);
      if (!q) { setCityId(null); setNewName(null); }
    }, 120);
  }

  return (
    <div className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={query}
          placeholder="חיפוש או הקלדת עיר חדשה"
          onChange={(e) => onType(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && open && options.length > 0) { e.preventDefault(); choose(active); }
            else if (e.key === "Escape") setOpen(false);
          }}
          className="h-11 w-full rounded-xs border border-ink-200 bg-white text-base outline-none focus:border-brand-400"
          style={{ paddingInlineStart: "0.875rem", paddingInlineEnd: "2.75rem" }}
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(""); setCityId(null); setNewName(null); inputRef.current?.focus(); }}
            aria-label="ניקוי העיר"
            className="absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xs text-ink-400 hover:bg-ink-50 hover:text-ink-700"
            style={{ insetInlineEnd: "0.25rem" }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xs border border-ink-200 bg-white py-1 shadow-lg"
        >
          {options.map((o, i) => (
            <li
              key={o.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(i); }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm",
                i === active ? "bg-brand-50 text-brand-800" : "text-ink-700",
                o.kind === "new" && "border-t border-ink-100 font-bold text-brand-700",
              )}
            >
              {o.kind === "new" ? (
                <>
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  הוספת עיר חדשה: «{o.label}»
                </>
              ) : (
                <>
                  <span className="flex-1">{o.label}</span>
                  {o.id === cityId && <Check className="h-4 w-4 text-brand-600" aria-hidden="true" />}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {newName && !cityId && (
        <p className="mt-1 text-2xs text-ink-500">
          «{newName}» תתווסף לרשימת הערים כשתשמרו.
        </p>
      )}

      <input type="hidden" name="cityId" value={cityId ?? ""} />
      <input type="hidden" name="newCityName" value={!cityId && newName ? newName : ""} />
    </div>
  );
}
