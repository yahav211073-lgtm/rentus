"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronDown, Star } from "lucide-react";
import { seedTags } from "@/data/seed";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Chip, FilterGroup, PRICE_OPTIONS, RATING_OPTIONS } from "@/components/search/filter-ui";
import type { FlatCategory, SimpleArea, SimpleCity } from "@/lib/repo/taxonomy";

export interface FilterOptions {
  categories: FlatCategory[];
  cities: SimpleCity[];
  areas: SimpleArea[];
}

/**
 * מסנני החיפוש במובייל — אותו גיליון בעמוד הבית, בקטגוריה ובתוצאות.
 *
 * הבחירות נשמרות כטיוטה ומוחלות רק ב"הצגת תוצאות", ואז הניווט הוא
 * ל-/search עם אותם פרמטרים שהמסננים בדסקטופ כותבים.
 */
export function FilterBottomSheet({
  open, onClose, initial, ...options
}: FilterOptions & { open: boolean; onClose: () => void; initial: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [wasOpen, setWasOpen] = useState(open);
  // פתיחה חדשה מתחילה מהמצב הנוכחי של העמוד ולא מטיוטה שננטשה
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(initial);
  }

  const params = new URLSearchParams(draft);
  const get = (key: string) => params.get(key) ?? "";
  const list = (key: string) => get(key).split(",").filter(Boolean);
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(draft);
    if (value) next.set(key, value); else next.delete(key);
    next.delete("page");
    setDraft(next.toString());
  };
  const toggle = (key: string, value: string) => set(key, get(key) === value ? "" : value);
  const toggleList = (key: string, value: string) => {
    const cur = list(key);
    set(key, (cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]).join(","));
  };

  const selected = options.categories.find((c) => c.slug === get("category"));
  const parentId = selected?.parentId ?? selected?.id;
  const children = options.categories.filter((c) => c.parentId && c.parentId === parentId);

  function reset() {
    const next = new URLSearchParams();
    for (const key of ["q", "sort"]) if (get(key)) next.set(key, get(key));
    setDraft(next.toString());
  }

  return (
    <BottomSheet
      open={open} onClose={onClose} title="סינון"
      footer={
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button variant="ghost" size="lg" onClick={reset}>איפוס</Button>
          <Button variant="accent" size="lg" fullWidth onClick={() => { onClose(); router.push(`/search${draft ? `?${draft}` : ""}`); }}>
            הצגת תוצאות
          </Button>
        </div>
      }
    >
      <div className="space-y-6 pt-1">
        <FilterGroup title="קטגוריה">
          <div className="flex flex-wrap gap-2">
            {options.categories.filter((c) => !c.parentId).map((c) => (
              <Chip key={c.slug} active={c.id === parentId} onClick={() => set("category", c.id === parentId ? "" : c.slug)}>{c.name}</Chip>
            ))}
          </div>
          {children.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-ink-100 pt-3">
              {children.map((c) => (
                <Chip
                  key={c.slug} active={get("category") === c.slug}
                  onClick={() => set("category", get("category") === c.slug
                    ? options.categories.find((p) => p.id === c.parentId)?.slug ?? "" : c.slug)}
                >{c.name}</Chip>
              ))}
            </div>
          )}
        </FilterGroup>

        {options.areas.length > 0 && (
          <FilterGroup title="אזור">
            <div className="flex flex-wrap gap-2">
              {options.areas.map((a) => (
                <Chip key={a.slug} active={get("area") === a.slug} onClick={() => toggle("area", a.slug)}>{a.name}</Chip>
              ))}
            </div>
          </FilterGroup>
        )}

        <FilterGroup title="עיר">
          <div className="relative">
            <select
              value={get("city")} onChange={(e) => set("city", e.target.value)} aria-label="בחירת עיר"
              className="h-12 w-full appearance-none rounded-xl bg-field ps-4 pe-10 text-ink-900"
            >
              <option value="">כל הערים</option>
              {options.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3.5 top-4 h-4 w-4 text-ink-500" aria-hidden="true" />
          </div>
        </FilterGroup>

        <FilterGroup title="דירוג מינימלי">
          <div className="flex flex-wrap gap-2">
            {RATING_OPTIONS.map((r) => (
              <Chip key={r} active={get("minRating") === String(r)} onClick={() => toggle("minRating", String(r))}>
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" aria-hidden="true" />{r}+
              </Chip>
            ))}
          </div>
        </FilterGroup>

        <FilterGroup title="טווח מחירים">
          <div className="flex flex-wrap gap-2">
            {PRICE_OPTIONS.map((p) => (
              <Chip key={p.value} active={list("price").includes(String(p.value))} onClick={() => toggleList("price", String(p.value))}>{p.label}</Chip>
            ))}
          </div>
        </FilterGroup>

        <FilterGroup title="מאפיינים">
          <div className="flex flex-wrap gap-2">
            <Chip active={get("verified") === "1"} onClick={() => toggle("verified", "1")}>
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />פרטי קשר נבדקו
            </Chip>
            {seedTags.map((t) => (
              <Chip key={t.slug} active={list("tags").includes(t.slug)} onClick={() => toggleList("tags", t.slug)}>{t.name}</Chip>
            ))}
          </div>
        </FilterGroup>
      </div>
    </BottomSheet>
  );
}
