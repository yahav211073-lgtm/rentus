import { imageUrl } from "@/lib/image-url";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { formatNewsDate, splitSource } from "@/lib/news";
import { getNews } from "@/lib/repo/articles";

export const metadata: Metadata = {
  title: "חדשות ההשכרה",
  description: "חדשות ועדכונים מעולם ההשכרות: ציוד, רכב, בנייה ותעשייה, בישראל ובעולם.",
  alternates: { canonical: "/news" },
};

/** חדשות ההשכרה — רשימה אחת לפי תאריך. מנוהל ב-/admin/news. */
export default async function NewsPage() {
  const news = await getNews();
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-12">
      <h1 className="mb-1 font-display text-3xl text-ink-900 sm:text-4xl">חדשות ההשכרה</h1>
      <p className="mb-6 text-ink-600">מה קורה בעולם ההשכרות, בישראל ובעולם.</p>

      {news.length === 0 ? (
        <p className="surface-card px-6 py-12 text-center font-semibold text-ink-700">אין כרגע כתבות להצגה.</p>
      ) : (
        <ul className="space-y-3">
          {news.map((n) => {
            const { source } = splitSource(n.content);
            return (
              <li key={n.id}>
                <article className="surface-card group relative flex items-center gap-4 p-4 transition-transform active:scale-[0.99] sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="mb-1 text-xs font-semibold text-ink-600">
                      {n.publishedAt && <time dateTime={n.publishedAt}>{formatNewsDate(n.publishedAt)}</time>}
                      {source && <> · <bdi>{source.name}</bdi></>}
                    </p>
                    <h2 className="text-lg font-bold leading-snug text-ink-900">
                      <Link href={`/news/${n.slug}`} className="after:absolute after:inset-0 after:content-['']">{n.title}</Link>
                    </h2>
                    {n.excerpt && <p className="mt-1 text-sm leading-relaxed text-ink-600">{n.excerpt}</p>}
                  </div>
                  {n.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(n.coverUrl, 384)} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:h-24 sm:w-36" />
                  ) : (
                    <ChevronLeft className="h-5 w-5 shrink-0 text-ink-500 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
