import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** כותרת סקשן בימין וכפתור "הכל" קומפקטי בשמאל. */
export function SectionHeader({
  title, href, linkLabel, id,
}: { title: string; href?: string; linkLabel?: string; id?: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3 lg:mb-4">
      <h2 id={id} className="min-w-0 text-[1.375rem] leading-tight text-ink-900 lg:text-[1.625rem]">{title}</h2>
      {href && (
        <Link
          href={href}
          className="group relative inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-accent-50 ps-3.5 pe-2 text-[0.8125rem] font-bold text-accent-700 transition-colors after:absolute after:-inset-1 after:content-[''] hover:bg-accent-100"
        >
          {linkLabel}
          <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
