import { cache } from "react";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { NEWS_CATEGORY, NEWS_IMPORTED_KEY } from "@/lib/news";
import { licensedImage } from "@/lib/licensed-images";
import { starterNews } from "@/data/news";
import { replacedNews } from "@/lib/replaced-news";
import type { Article } from "@/types/domain";

/**
 * מדריכים.
 *
 * עד עכשיו זו הייתה רשימה קשיחה ב-src/data/seed.ts, למרות שטבלת
 * `articles` קיימת במסד מאז 0005. זה בדיוק סוג הפער שגרם לתחושה
 * שהניהול והאתר לא מסונכרנים: לא היה שום מקום לערוך את התוכן הזה,
 * ולכן שום עריכה לא הופיעה. עכשיו המקור היחיד הוא המסד, והעריכה
 * נעשית ב-/admin/articles.
 *
 * גוף הכתבה נשמר כמערך פסקאות ב-jsonb. פורמט פשוט בכוונה — הוא
 * מרונדר כטקסט ולא כ-HTML, ולכן אין דרך להזריק סקריפט דרך עורך
 * התוכן.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

const SELECT = `
  id, slug, title, excerpt, content, cover_url, cover_alt,
  reading_min, published_at, status, is_featured,
  category:article_categories(name, slug),
  author:profiles(full_name)
`;

/**
 * תיקוני תצוגה לתוכן שכבר שמור במסד (LEGAL-AUDIT.md):
 * שאריות של סימוני מקור שהודבקו מכלי כתיבה, וקביעה משפטית על תדרי
 * קשר שלא נמצא לה מקור ישראלי רשמי. אחרי עריכה בניהול אין להם השפעה.
 */
function cleanCopy(text: string): string {
  return text
    .replace(/([.!?])[ \t]+(?:Genie|gov\.il)(?=\s*(?:\n|$))/g, "$1")
    .replace(
      "שבישראל ובאירופה מותר להפעיל ללא רישיון תדר. ההספק שלהם מוגבל לחצי וואט, ולכן",
      "שנמכרים לשימוש בלי רישיון תדר. ודאו עם הספק שהדגם מותר לשימוש בישראל. ההספק שלהם נמוך, ולכן",
    );
}

function toParagraphs(content: unknown): string[] {
  if (Array.isArray(content)) return content.map((p) => String(p)).filter(Boolean);
  if (typeof content === "string") return content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return [];
}

function mapArticle(row: Row): Article {
  const content = toParagraphs(row.content);
  const news = replacedNews(row.slug, content);
  return {
    id: row.id,
    slug: row.slug,
    title: news?.title ?? row.title,
    excerpt: news?.excerpt ?? row.excerpt,
    content: news?.content ?? content.map(cleanCopy),
    coverUrl: licensedImage(row.cover_url),
    coverAlt: (news ? news.title : row.cover_alt) ?? row.title,
    categoryName: row.category?.name ?? null,
    isNews: row.category?.slug === NEWS_CATEGORY.slug,
    isFeatured: Boolean(row.is_featured),
    authorName: row.author?.full_name ?? null,
    readingMin: news?.readingMin ?? row.reading_min,
    publishedAt: news?.publishedAt ?? row.published_at,
  };
}

const getNewsCategoryId = cache(async (): Promise<string | null> => {
  const { data } = await createSupabasePublicClient()!
    .from("article_categories").select("id").eq("slug", NEWS_CATEGORY.slug).maybeSingle();
  return data?.id ?? null;
});

async function getPublished(section: "guides" | "news", limit: number): Promise<Article[]> {
  const supabase = isSupabaseConfigured ? createSupabasePublicClient() : null;
  if (!supabase) return [];
  const newsId = await getNewsCategoryId();
  if (section === "news" && !newsId) return [];

  let query = supabase.from("articles").select(SELECT).eq("status", "published");
  if (section === "news") query = query.eq("category_id", newsId!);
  else if (newsId) query = query.or(`category_id.is.null,category_id.neq.${newsId}`);

  const { data } = await query.order("published_at", { ascending: false, nullsFirst: false }).limit(limit);
  return (data ?? []).map(mapArticle);
}

/** מדריכים בלבד. חדשות מוצגות ב-/news. */
export const getArticles = cache((limit = 24) => getPublished("guides", limit));

/** כתבות הפתיחה מוצגות עד שהמנהל מעביר אותן לניהול ב-/admin/news. */
const getStarterNews = cache(async (): Promise<Article[]> => {
  const supabase = isSupabaseConfigured ? createSupabasePublicClient() : null;
  if (!supabase) return starterNews;
  const { data, error } = await supabase.from("settings").select("key").eq("key", NEWS_IMPORTED_KEY).maybeSingle();
  return data || error ? [] : starterNews;
});

export const getNews = cache(async (): Promise<Article[]> => {
  const [live, starter] = await Promise.all([getPublished("news", 60), getStarterNews()]);
  return [...live, ...starter.filter((s) => !live.some((a) => a.slug === s.slug))]
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
});

export async function getNewsBySlug(slug: string): Promise<Article | null> {
  const article = await getArticleBySlug(slug);
  if (article) return article.isNews ? article : null;
  return (await getStarterNews()).find((n) => n.slug === slug) ?? null;
}

/**
 * עטוף ב-cache(): נקרא גם מ-generateMetadata וגם מגוף העמוד
 * ב-blog/[slug] עם אותו slug באותה בקשה — בלי דה-דופליקציה זו
 * שאילתת Supabase רצה פעמיים ברצף (ראו התיקון הזהה ב-getBusinessBySlug).
 */
export const getArticleBySlug = cache(async (slug: string): Promise<Article | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createSupabasePublicClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("articles")
    .select(SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return data ? mapArticle(data) : null;
});

/**
 * זמן קריאה משוער.
 * מחושב פעם אחת בשמירה ולא בכל הצגה — 200 מילים לדקה זו ההערכה
 * המקובלת לעברית, ומשך של פחות מדקה מעוגל לדקה כי "0 דקות קריאה"
 * נראה כמו באג.
 */
export function estimateReadingMinutes(paragraphs: string[]): number {
  const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
