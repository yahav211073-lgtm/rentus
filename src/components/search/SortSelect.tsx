"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ArrowUpDown, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * בורר מיון.
 *
 * select ילידי מוסתר מעל תצוגה מעוצבת.
 * התפריט שנפתח הוא של מערכת ההפעלה, כלומר נגיש, נוח במגע, ותומך
 * בהקלדה לחיפוש. תפריט מותאם היה נראה זהה ועובד פחות טוב.
 */

const OPTIONS = [
  { value: "relevance", label: "הכי רלוונטי" },
  { value: "rating", label: "דירוג גבוה" },
  { value: "reviews", label: "הכי הרבה ביקורות" },
  { value: "newest", label: "הצטרפו לאחרונה" },
  { value: "name", label: "לפי שם א׳–ת׳" },
];

export function SortSelect({ defaultSort = "relevance" }: { defaultSort?: "relevance" | "rating" }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const current = params.get("sort") ?? defaultSort;
  const label = OPTIONS.find((o) => o.value === current)?.label ?? OPTIONS[0].label;

  function onChange(value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === defaultSort) next.delete("sort");
    else next.set("sort", value);
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  return (
    <div className={cn(
      "relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3.5 focus-within:ring-2 focus-within:ring-accent-500",
      isPending && "opacity-60",
    )}>
      <ArrowUpDown className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
      <span className="whitespace-nowrap text-[0.8125rem] font-semibold text-ink-700">{label}</span>
      <ChevronDown className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />

      <select
        value={current}
        onChange={(e) => onChange(e.target.value)}
        aria-label="מיון תוצאות"
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
