import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** כותרת סקשן בימין וחץ עגול לכל הרשימה בשמאל (בדסקטופ עם טקסט). */
export function SectionHeader({
  title, href, linkLabel, id,
}: { title: string; href?: string; linkLabel?: string; id?: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3 lg:mb-4">
      <h2 id={id} className="min-w-0 text-[1.375rem] leading-tight text-ink-900 lg:text-[1.625rem]">{title}</h2>
      {href && (
        <Link
          href={href}
          aria-label={linkLabel}
          className="group relative inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-full bg-ink-100 text-[0.8125rem] font-semibold text-ink-800 transition-[background-color,transform] after:absolute after:-inset-0.5 after:content-[''] hover:bg-ink-200 active:scale-90 lg:ps-4 lg:pe-2.5"
        >
          <span className="max-lg:hidden">{linkLabel}</span>
          <ChevronLeft className="h-[1.15rem] w-[1.15rem] transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
