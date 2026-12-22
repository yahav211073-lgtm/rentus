"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, MapPin } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Chip, FilterGroup } from "@/components/search/filter-ui";
import type { SimpleArea, SimpleCity } from "@/lib/repo/taxonomy";

/**
 * בורר האזור בסרגל העליון. בחירה מובילה לתוצאות באזור, ושומרת על
 * מסננים אחרים כשכבר נמצאים בעמוד החיפוש.
 */
export function AreaPicker({ areas, cities }: { areas: SimpleArea[]; cities: SimpleCity[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const area = params.get("area");
  const city = params.get("city");
  const label = areas.find((a) => a.slug === area)?.name ?? cities.find((c) => c.slug === city)?.name ?? "כל הארץ";

  function go(key: "area" | "city" | null, slug = "") {
    const next = new URLSearchParams(params);
    for (const k of ["area", "city", "page"]) next.delete(k);
    if (key) next.set(key, slug);
    setOpen(false);
    router.push(`/search${next.size ? `?${next}` : ""}`);
  }

  if (areas.length === 0 && cities.length === 0) return null;
  return (
    <>
      <button
        type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`בחירת אזור, כרגע ${label}`}
        className="inline-flex h-11 min-w-0 items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink-900"
      >
        <MapPin className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
        <span className="truncate">{label}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-ink-600" aria-hidden="true" />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="איפה מחפשים?">
        <div className="space-y-6 pt-1">
          <Chip active={!area && !city} onClick={() => go(null)}>כל הארץ</Chip>
          {areas.length > 0 && (
            <FilterGroup title="אזור">
              <div className="flex flex-wrap gap-2">
                {areas.map((a) => <Chip key={a.slug} active={a.slug === area} onClick={() => go("area", a.slug)}>{a.name}</Chip>)}
              </div>
            </FilterGroup>
          )}
          {cities.length > 0 && (
            <FilterGroup title="עיר">
              <div className="flex flex-wrap gap-2">
                {cities.map((c) => <Chip key={c.slug} active={c.slug === city} onClick={() => go("city", c.slug)}>{c.name}</Chip>)}
              </div>
            </FilterGroup>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
