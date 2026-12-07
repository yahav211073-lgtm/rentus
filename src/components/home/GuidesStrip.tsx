import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleCover } from "@/components/home/BlogSection";
import { getArticles } from "@/lib/repo/articles";

/**
 * מדריכים בטלפון — פס גלילה אופקי נמוך אחרי רשימות החברות.
 *
 * בדסקטופ המדריכים יושבים בעמודת הצד ליד החברות המומלצות (GuidesSidebar)
 * ולא דוחפים כלום. בטלפון אותה עמודה נערמה מעל החברות ודחפה אותן מסך
 * שלם למטה, ולכן כאן הם עוברים לסוף העמוד: מי שגלל עד לכאן כבר ראה את
 * החברות ופנוי לקרוא.
 */
export async function GuidesStrip({ className }: { className?: string }) {
  const articles = (await getArticles()).slice(0, 6);
  if (articles.length === 0) return null;

  return (
    <section className={`pt-6 ${className ?? ""}`} aria-labelledby="guides-strip-title">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6">
        <div className="mb-3 flex items-end justify-between gap-4">
          <h2 id="guides-strip-title" className="font-display text-2xl text-brand-900">מדריכים מומלצים</h2>
          <Link href="/blog" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-600">
            לכל המדריכים
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {articles.map((a) => (
            <li key={a.id} className="w-[15.5rem] shrink-0 snap-start">
              <Link href={`/blog/${a.slug}`} className="surface-card group flex h-full items-center gap-3 p-2">
                <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                  <ArticleCover article={a} compact />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold leading-tight text-ink-900">{a.title}</span>
                  <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-accent-600">
                    לקריאה
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
