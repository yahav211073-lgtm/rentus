"use server";

import { refreshPublicContent } from "@/lib/public-cache";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkWebUrl, resolveImageField } from "@/lib/uploads";
import { estimateReadingMinutes } from "@/lib/repo/articles";
import { starterNews } from "@/data/news";
import { NEWS_CATEGORY, NEWS_IMPORTED_KEY, sourceLine } from "@/lib/news";
import { slugify } from "@/lib/utils";

/**
 * ניהול מאמרים.
 *
 * גוף המאמר נשמר כמערך פסקאות ב-jsonb: המנהל כותב טקסט רגיל, שורה
 * ריקה מפרידה בין פסקאות. אין כאן HTML בכוונה — התצוגה מרנדרת את
 * הפסקאות כטקסט, ולכן אין דרך להזריק סקריפט דרך עורך התוכן.
 */
function refresh(slug?: string) {
  refreshPublicContent();
  revalidatePath("/admin/articles");
  revalidatePath("/admin");
  revalidatePath("/blog");
  revalidatePath("/");
  revalidatePath("/admin/news");
  revalidatePath("/news");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidatePath(`/blog/${slug}`);
    revalidatePath(`/news/${slug}`);
  }
}

type Admin = NonNullable<ReturnType<typeof createSupabaseAdminClient>>;

/** מזהה קטגוריית החדשות; נוצרת אם המיגרציה שיוצרת אותה לא רצה. */
async function newsCategoryId(supabase: Admin): Promise<string | null> {
  const find = () => supabase.from("article_categories").select("id").eq("slug", NEWS_CATEGORY.slug).maybeSingle();
  const { data } = await find();
  if (data) return data.id;
  await supabase.from("article_categories").insert(NEWS_CATEGORY);
  return (await find()).data?.id ?? null;
}

/** מעביר את כתבות הפתיחה למסד. בטוח להרצה חוזרת: slug קיים לא נדרס. */
export async function importStarterNews(): Promise<{ ok: boolean; error?: string }> {
  const user = await requireStaff("content.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };
  const categoryId = await newsCategoryId(supabase);
  if (!categoryId) return { ok: false, error: "לא ניתן ליצור קטגוריית חדשות." };

  const { error } = await supabase.from("articles").upsert(
    starterNews.map((n) => ({
      slug: n.slug, title: n.title, excerpt: n.excerpt, content: n.content, category_id: categoryId,
      status: "published", published_at: n.publishedAt, reading_min: n.readingMin, cover_alt: n.title,
    })),
    { onConflict: "slug", ignoreDuplicates: true },
  );
  if (error) return { ok: false, error: error.message };

  const { error: flagError } = await supabase.from("settings").upsert(
    { key: NEWS_IMPORTED_KEY, group_name: "content", value: { imported: true }, is_public: true, updated_by: user.id },
    { onConflict: "key" },
  );
  refresh();
  return flagError ? { ok: false, error: flagError.message } : { ok: true };
}

function paragraphsFrom(raw: unknown): string[] {
  return String(raw ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

async function buildPayload(supabase: Admin, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "כותרת היא שדה חובה." } as const;

  const content = paragraphsFrom(formData.get("content"));
  if (content.length === 0) return { error: "תוכן המאמר ריק." } as const;

  const isNews = formData.get("section") === "news";
  if (isNews && formData.get("sourceUrl")) {
    const url = checkWebUrl(formData.get("sourceUrl"));
    if (!url.ok) return { error: url.error } as const;
    if (url.url) {
      const name = String(formData.get("sourceName") ?? "").trim() || new URL(url.url).hostname;
      content.push(sourceLine({ name, url: url.url }));
    }
  }

  const cover = await resolveImageField(formData, {
    fileKey: "cover", urlKey: "__none__", clearKey: "coverClear", folder: "articles",
  });
  if (!cover.ok) return { error: cover.error } as const;

  const categoryId = isNews
    ? await newsCategoryId(supabase)
    : String(formData.get("categoryId") ?? "") || null;
  if (isNews && !categoryId) return { error: "לא ניתן ליצור קטגוריית חדשות." } as const;
  const status = String(formData.get("status") ?? "draft");

  const payload: Record<string, unknown> = {
    title,
    excerpt: String(formData.get("excerpt") ?? "").trim() || null,
    content,
    category_id: categoryId,
    status: ["draft", "published", "archived"].includes(status) ? status : "draft",
    is_featured: formData.get("isFeatured") === "on",
    reading_min: estimateReadingMinutes(content),
    cover_alt: String(formData.get("coverAlt") ?? "").trim() || title,
  };

  // undefined = המשתמש לא נגע בשדה התמונה; לא דורסים את הקיימת.
  if (cover.url !== undefined) payload.cover_url = cover.url;

  // published_at נחתם ברגע הפרסום הראשון בלבד — מאמר שנערך שוב לא
  // אמור לקפוץ לראש הרשימה כאילו נכתב היום.
  if (payload.status === "published") payload.published_at_if_missing = true;

  return { payload } as const;
}

export async function createArticle(formData: FormData) {
  await requireStaff("content.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const built = await buildPayload(supabase, formData);
  if ("error" in built) return { ok: false, error: built.error };

  const { published_at_if_missing, ...payload } = built.payload;
  const title = String(payload.title);
  const slug = `${slugify(title).slice(0, 60)}-${Math.random().toString(36).slice(2, 6)}`;

  const { error } = await supabase.from("articles").insert({
    ...payload,
    slug,
    published_at: published_at_if_missing ? new Date().toISOString() : null,
  });

  refresh(slug);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function updateArticle(id: string, formData: FormData) {
  await requireStaff("content.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const built = await buildPayload(supabase, formData);
  if ("error" in built) return { ok: false, error: built.error };

  const { published_at_if_missing, ...payload } = built.payload;

  const { data: existing } = await supabase
    .from("articles").select("slug, published_at").eq("id", id).maybeSingle();

  if (published_at_if_missing && !existing?.published_at) {
    payload.published_at = new Date().toISOString();
  }

  const { error } = await supabase.from("articles").update(payload).eq("id", id);

  refresh(existing?.slug);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function setArticleStatus(id: string, status: "draft" | "published" | "archived") {
  await requireStaff("content.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data: existing } = await supabase
    .from("articles").select("slug, published_at").eq("id", id).maybeSingle();

  const patch: Record<string, unknown> = { status };
  if (status === "published" && !existing?.published_at) {
    patch.published_at = new Date().toISOString();
  }

  const { error } = await supabase.from("articles").update(patch).eq("id", id);

  refresh(existing?.slug);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteArticle(id: string) {
  await requireStaff("content.manage");
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: "אין חיבור למסד הנתונים." };

  const { data: existing } = await supabase
    .from("articles").select("slug").eq("id", id).maybeSingle();

  const { error } = await supabase.from("articles").delete().eq("id", id);

  refresh(existing?.slug);
  return error ? { ok: false, error: error.message } : { ok: true };
}
