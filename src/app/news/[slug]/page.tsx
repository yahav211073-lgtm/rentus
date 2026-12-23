import { imageUrl } from "@/lib/image-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink } from "lucide-react";
import { env } from "@/lib/env";
import { formatNewsDate, splitSource } from "@/lib/news";
import { getNews, getNewsBySlug } from "@/lib/repo/articles";
import { decodeParam, jsonLd } from "@/lib/utils";

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getNewsBySlug(decodeParam((await params).slug));
  if (!item) return { title: "הכתבה לא נמצאה" };
  return {
    title: item.title,
    description: item.excerpt ?? undefined,
    alternates: { canonical: `/news/${item.slug}` },
    openGraph: {
      type: "article", title: item.title, description: item.excerpt ?? undefined,
      publishedTime: item.publishedAt ?? undefined, images: item.coverUrl ? [item.coverUrl] : undefined,
    },
  };
}

export default async function NewsArticlePage({ params }: Props) {
  const slug = decodeParam((await params).slug);
  const item = await getNewsBySlug(slug);
  if (!item) notFound();

  const { body, sources } = splitSource(item.content);
  const more = (await getNews()).filter((n) => n.slug !== item.slug).slice(0, 3);
  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.excerpt ?? undefined,
    image: item.coverUrl ?? undefined,
    datePublished: item.publishedAt ?? undefined,
    dateModified: item.publishedAt ?? undefined,
    author: { "@type": "Organization", name: "Rentus", url: env.siteUrl },
    citation: sources.map((s) => s.url),
    mainEntityOfPage: `${env.siteUrl}/news/${item.slug}`,
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6 sm:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <article>
        <Link href="/news" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-700 hover:text-ink-900">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          לכל החדשות
        </Link>
        {item.publishedAt && (
          <p className="mb-2 text-sm text-ink-600"><time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time></p>
        )}
        <h1 className="mb-3 font-display text-3xl leading-tight text-ink-900 sm:text-4xl">{item.title}</h1>
        {item.excerpt && <p className="mb-6 text-lg leading-relaxed text-ink-600">{item.excerpt}</p>}
        {item.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(item.coverUrl, 1200)} alt={item.coverAlt ?? ""} className="mb-6 aspect-[16/9] w-full rounded-2xl object-cover" />
        )}
        <div className="space-y-4 text-base leading-relaxed text-ink-800 sm:text-lg">
          {body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {sources.length > 0 && (
          <section aria-labelledby="sources" className="mt-6">
            <h2 id="sources" className="mb-1 text-base text-ink-900">מקורות</h2>
            <ul>
              {sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-500"
                  >
                    <bdi>{s.name}</bdi>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="sr-only">(נפתח בחלון חדש)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-4 text-sm text-ink-600">
          נכתב על ידי מערכת Rentus. מידע כללי, לא ייעוץ מקצועי.{" "}
          <Link href="/contact?subject=content" className="font-semibold text-brand-700 underline underline-offset-4">דיווח על טעות</Link>
        </p>
      </article>

      {more.length > 0 && (
        <section aria-labelledby="more-news" className="mt-10 border-t border-ink-200 pt-6">
          <h2 id="more-news" className="mb-2 text-xl text-ink-900">עוד חדשות</h2>
          <ul>
            {more.map((n) => (
              <li key={n.id} className="border-b border-ink-100 last:border-0">
                <Link href={`/news/${n.slug}`} className="block py-3 font-semibold leading-snug text-ink-900 hover:text-accent-700">{n.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
