import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ArticlesManager } from "@/components/admin/ArticlesManager";
import { ImportNewsButton } from "@/components/admin/ImportNewsButton";
import { starterNews } from "@/data/news";
import { formatNewsDate, NEWS_CATEGORY, NEWS_IMPORTED_KEY } from "@/lib/news";
import { ADMIN_ARTICLE_SELECT, toAdminArticle } from "@/lib/repo/admin-articles";

export const metadata = { title: "ניהול חדשות ההשכרה", robots: { index: false, follow: false } };

export default async function AdminNewsPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [{ data: category }, { data: imported }] = await Promise.all([
    supabase.from("article_categories").select("id").eq("slug", NEWS_CATEGORY.slug).maybeSingle(),
    supabase.from("settings").select("key").eq("key", NEWS_IMPORTED_KEY).maybeSingle(),
  ]);
  const { data: rows } = category
    ? await supabase
        .from("articles").select(ADMIN_ARTICLE_SELECT).eq("category_id", category.id)
        .order("published_at", { ascending: false, nullsFirst: true }).limit(100)
    : { data: [] };

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl text-ink-900">חדשות ההשכרה</h1>
      <p className="mb-6 text-sm text-ink-500">
        כתבה במצב ״מפורסם״ מופיעה מיד בעמוד חדשות ההשכרה. טיוטה נשמרת אבל אינה גלויה לגולשים.
      </p>

      {!imported && (
        <section aria-labelledby="starter-news" className="mb-6 rounded-lg border border-ink-200 bg-white p-5">
          <h2 id="starter-news" className="text-base font-bold text-ink-900">
            {starterNews.length} כתבות פתיחה כבר מוצגות באתר
          </h2>
          <p className="mb-3 mt-1 text-sm text-ink-600">כדי לערוך, להסתיר או למחוק אותן, מעבירים אותן לניהול בלחיצה אחת.</p>
          <ul className="mb-4 space-y-1.5 text-sm text-ink-800">
            {starterNews.map((n) => (
              <li key={n.id}>{n.title} <span className="text-ink-500">· {formatNewsDate(n.publishedAt)}</span></li>
            ))}
          </ul>
          <ImportNewsButton />
        </section>
      )}

      <ArticlesManager section="news" articles={(rows ?? []).map(toAdminArticle)} categories={[]} />
    </div>
  );
}
