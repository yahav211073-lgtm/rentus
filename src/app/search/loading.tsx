import { Skeleton } from "@/components/ui/Skeleton";

/**
 * מצב טעינה לחיפוש.
 *
 * החיפוש הוא העמוד היחיד שבו ההמתנה מורגשת — הוא רץ שאילתת טקסט
 * מלא ושאילתת פאסטים במקביל. שלד שמשמר את הפריסה עדיף על ספינר
 * ממורכז, כי הוא מונע את הקפיצה שקורית כשהתוכן נכנס.
 */
export default function SearchLoading() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-4 pt-1.5 sm:px-6 lg:px-8">
      <Skeleton className="mb-5 h-[3.25rem] w-full rounded-full lg:mx-auto lg:max-w-3xl" />
      <Skeleton className="mb-4 h-8 w-48" />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="hidden space-y-3 lg:block">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="surface-card p-4">
              <Skeleton className="mb-3 h-4 w-24" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            </div>
          ))}
        </div>
        <div role="status" aria-label="טוען תוצאות" className="grid content-start gap-3 md:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex min-h-[8.25rem] rounded-[var(--radius-card)] bg-white p-2 shadow-[var(--shadow-card)]">
              <Skeleton className="w-[6.75rem] shrink-0 rounded-xl sm:w-36" />
              <div className="flex-1 space-y-2.5 ps-3 pt-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
