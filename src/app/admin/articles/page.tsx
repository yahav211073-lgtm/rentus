import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ArticlesManager } from "@/components/admin/ArticlesManager";
import { NEWS_CATEGORY } from "@/lib/news";
import { ADMIN_ARTICLE_SELECT, toAdminArticle } from "@/lib/repo/admin-articles";

export const metadata = { title: "ניהול מאמרים", robots: { index: false, follow: false } };

export default async function AdminArticlesPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [{ data: articles }, { data: categories }] = await Promise.all([
    supabase
      .from("articles")
      .select(ADMIN_ARTICLE_SELECT)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("article_categories").select("id, name, slug").order("sort_order"),
  ]);

  /* חדשות מנוהלות בנפרד ב-/admin/news */
  const newsId = categories?.find((c) => c.slug === NEWS_CATEGORY.slug)?.id;
  const items = (articles ?? []).map(toAdminArticle).filter((a) => !newsId || a.categoryId !== newsId);

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl text-ink-900">מאמרים ומדריכים</h1>
      <p className="mb-6 text-sm text-ink-500">
        מאמר במצב ״מפורסם״ מופיע מיד ב-/blog ובעמוד הבית. טיוטה נשמרת אבל אינה גלויה לגולשים.
      </p>
      <ArticlesManager articles={items} categories={(categories ?? []).filter((c) => c.id !== newsId)} />
    </div>
  );
}
