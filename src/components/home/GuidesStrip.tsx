import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SectionHeader } from "@/components/home/SectionHeader";
import { ArticleCover } from "@/components/home/BlogSection";
import { getArticles } from "@/lib/repo/articles";

/** מדריכים מומלצים — פס גלילה נמוך אחרי שתי שורות החברות. מאמר שסומן "מודגש" בניהול מוצג ראשון. */
export async function GuidesStrip() {
  const articles = (await getArticles()).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 6);
  if (articles.length === 0) return null;

  return (
    <section aria-labelledby="guides">
      <SectionHeader id="guides" title="מאמרים מומלצים" href="/blog" linkLabel="לכל המאמרים" />
      <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:px-1">
          {articles.map((a) => (
            <li key={a.id} className="w-[16.5rem] shrink-0 snap-start lg:w-auto">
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
    </section>
  );
}
