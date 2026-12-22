import type { MetadataRoute } from "next";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getArticles, getNews } from "@/lib/repo/articles";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { createSupabasePublicClient } from "@/lib/supabase/server";

/**
 * מפת אתר.
 *
 * כל הכתובות נקראות מהמסד. בעבר הן נבנו מנתוני ההדגמה (seed.ts),
 * ורוב הכתובות שנשלחו לגוגל החזירו 404.
 *
 * מה שלא נכנס לכאן במכוון: ‎/search‎ (noindex), ניהול, אזור אישי,
 * ועסקים שאינם published.
 */
export const revalidate = 3600;

const STATIC: [path: string, frequency: "daily" | "weekly" | "monthly" | "yearly", priority: number][] = [
  ["", "daily", 1],
  ["/categories", "weekly", 0.9],
  ["/blog", "daily", 0.8],
  ["/pricing", "monthly", 0.7],
  ["/news", "weekly", 0.5],
  ["/business/register", "monthly", 0.5],
  ["/about", "yearly", 0.4],
  ["/faq", "monthly", 0.4],
  ["/contact", "yearly", 0.4],
  ["/accessibility", "yearly", 0.3],
  ["/terms", "yearly", 0.2],
  ["/privacy", "yearly", 0.2],
  ["/review-policy", "yearly", 0.2],
];

async function getPublishedBusinesses(): Promise<{ slug: string; updated_at: string | null }[]> {
  const supabase = isSupabaseConfigured ? createSupabasePublicClient() : null;
  if (!supabase) return [];
  const { data } = await supabase
    .from("businesses").select("slug, updated_at").eq("status", "published").limit(5000);
  return data ?? [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, businesses, articles, news] = await Promise.all([
    getCategoriesWithCounts(), getPublishedBusinesses(), getArticles(1000), getNews(),
  ]);
  const at = (path: string) => `${env.siteUrl}${path}`;
  const date = (iso?: string | null) => (iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso) : undefined);

  return [
    ...STATIC.map(([path, changeFrequency, priority]) => ({ url: at(path), changeFrequency, priority })),
    ...categories.flatMap((c) => [c, ...(c.children ?? [])]).map((c) => ({
      url: at(`/category/${encodeURIComponent(c.slug)}`),
      changeFrequency: "weekly" as const,
      priority: c.parentId ? 0.6 : 0.8,
    })),
    ...businesses.map((b) => ({
      url: at(`/business/${encodeURIComponent(b.slug)}`),
      lastModified: date(b.updated_at), changeFrequency: "weekly" as const, priority: 0.6,
    })),
    ...articles.map((a) => ({
      url: at(`/blog/${encodeURIComponent(a.slug)}`),
      lastModified: date(a.publishedAt), changeFrequency: "monthly" as const, priority: 0.5,
    })),
    ...news.map((n) => ({
      url: at(`/news/${encodeURIComponent(n.slug)}`),
      lastModified: date(n.publishedAt), changeFrequency: "yearly" as const, priority: 0.5,
    })),
  ];
}
