import type { AdminArticle } from "@/components/admin/ArticlesManager";

export const ADMIN_ARTICLE_SELECT =
  "id, slug, title, excerpt, content, cover_url, cover_alt, status, is_featured, reading_min, published_at, category_id";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toAdminArticle(a: any): AdminArticle {
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    content: Array.isArray(a.content) ? (a.content as string[]) : [],
    coverUrl: a.cover_url,
    coverAlt: a.cover_alt,
    status: a.status,
    isFeatured: a.is_featured,
    readingMin: a.reading_min,
    publishedAt: a.published_at,
    categoryId: a.category_id,
  };
}
