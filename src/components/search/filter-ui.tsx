import { cn } from "@/lib/utils";

/** פרימיטיבים ואפשרויות שמשותפים לעמודת המסננים, לגיליון ולשורת הצ'יפים. */

export const RATING_OPTIONS = [4.5, 4, 3.5];
export const PRICE_OPTIONS = [
  { value: 1, label: "₪" },
  { value: 2, label: "₪₪" },
  { value: 3, label: "₪₪₪" },
  { value: 4, label: "₪₪₪₪" },
];

export function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-bold text-ink-900">{title}</legend>
      {children}
    </fieldset>
  );
}

export function Chip({
  children, active, onClick, className,
}: { children: React.ReactNode; active: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[0.8125rem] font-semibold transition-colors after:absolute after:-inset-y-0.5 after:inset-x-0 after:content-['']",
        active
          ? "border-accent-500 bg-accent-50 text-accent-700"
          : "border-ink-200 bg-white text-ink-700 hover:border-ink-300",
        className,
      )}
    >
      {children}
    </button>
  );
}
