import type { BusinessCard, SearchFilters, SearchResult, SortOption } from "@/types/domain";
import { seedBusinesses, seedCategories, seedCities, seedTags } from "@/data/seed";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";

/**
 * שכבת החיפוש.
 *
 * היום היא מסננת בזיכרון מעל תוכן ההדגמה. כשיהיה Supabase, הסינון
 * עובר ל-SQL (websearch_to_tsquery על search_vector + מסננים) —
 * החתימה של searchBusinesses לא משתנה, ולכן שום רכיב לא צריך לדעת.
 *
 * הערה על המיון: המיון הוא תמיד דו-שלבי — קודם ממומנים, אחר כך
 * הקריטריון שהמשתמש ביקש. אבל **רק** ממומנים שעברו את הסינון.
 * עסק ממומן לא נדחף לתוצאות שהוא לא רלוונטי להן; זה מה שהופך
 * אינדקס לספאם.
 */

export const PAGE_SIZE = 12;

function norm(s: string): string {
  return s.toLowerCase().trim();
}

/**
 * ניקוד רלוונטיות.
 * התאמה בשם שווה יותר מהתאמה בשורת התיאור, ששווה יותר מהתאמה
 * בקטגוריה. אותה היררכיה שמיושמת במשקלי ה-tsvector ב-DB —
 * חשוב שהשתיים לא יסתרו זו את זו.
 */
function relevanceScore(b: BusinessCard, q: string): number {
  const nq = norm(q);
  if (!nq) return 0;

  let score = 0;
  const name = norm(b.name);

  if (name === nq) score += 100;
  else if (name.startsWith(nq)) score += 60;
  else if (name.includes(nq)) score += 40;

  if (b.tagline && norm(b.tagline).includes(nq)) score += 18;
  if (b.primaryCategory && norm(b.primaryCategory.name).includes(nq)) score += 12;
  if (b.city && norm(b.city.name).includes(nq)) score += 8;
  if (b.tags?.some((t) => norm(t.name).includes(nq))) score += 5;

  return score;
}

function sortItems(items: BusinessCard[], sort: SortOption, q?: string): BusinessCard[] {
  const byRelevance = (a: BusinessCard, b: BusinessCard) =>
    relevanceScore(b, q ?? "") - relevanceScore(a, q ?? "");

  const comparators: Record<SortOption, (a: BusinessCard, b: BusinessCard) => number> = {
    relevance: q
      ? byRelevance
      // בלי מונח חיפוש "רלוונטיות" חסרת משמעות — נופלים לדירוג,
      // שהוא מה שהמשתמש למעשה מתכוון אליו
      : (a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount,
    rating:   (a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount,
    reviews:  (a, b) => b.reviewCount - a.reviewCount,
    newest:   (a, b) => b.id.localeCompare(a.id),
    name:     (a, b) => a.name.localeCompare(b.name, "he"),
    distance: (a, b) => a.name.localeCompare(b.name, "he"), // דורש מיקום — ממומש עם המפה
  };

  const sorted = [...items].sort(comparators[sort] ?? comparators.relevance);

  // ממומנים עולים לראש, אבל רק בתוך התוצאות הרלוונטיות
  return [
    ...sorted.filter((b) => b.isSponsored),
    ...sorted.filter((b) => !b.isSponsored),
  ];
}

function categorySlugsOf(b: BusinessCard): string[] {
  const slugs = (b.categories ?? []).map((c) => c.slug);
  if (b.primaryCategory && !slugs.includes(b.primaryCategory.slug)) slugs.push(b.primaryCategory.slug);
  return slugs;
}

function applyFilters(items: BusinessCard[], f: SearchFilters): BusinessCard[] {
  return items.filter((b) => {
    if (f.q) {
      const hay = [b.name, b.tagline, b.primaryCategory?.name, b.city?.name]
        .filter(Boolean).map((s) => norm(s as string)).join(" ");
      if (!hay.includes(norm(f.q))) return false;
    }

    if (f.city && b.city?.slug !== f.city) return false;

    if (f.category) {
      // התאמה גם לקטגוריית-על: חיפוש ב"אירועים והפקות" חייב להחזיר
      // גם עסקים שמסווגים תחת "אולמות" בלבד
      const parent = seedCategories.find((c) => c.slug === f.category);
      const childSlugs = parent?.children?.map((c) => c.slug) ?? [];
      const slugs = [f.category, ...childSlugs];
      // כל הקטגוריות של החברה ולא רק הראשית — חברה בכמה תחומים
      // מופיעה בכל אחד מהם
      const own = categorySlugsOf(b);
      if (!own.some((s) => slugs.includes(s))) return false;
    }

    if (f.tags?.length) {
      const own = b.tags?.map((t) => t.slug) ?? [];
      // AND ולא OR: המשתמש שסימן "כשר" וגם "חניה" רוצה את שניהם
      if (!f.tags.every((t) => own.includes(t))) return false;
    }

    if (f.minRating && b.ratingAvg < f.minRating) return false;
    if (f.verifiedOnly && !b.isVerified) return false;
    if (f.priceRange?.length && (!b.priceRange || !f.priceRange.includes(b.priceRange))) return false;

    return true;
  });
}

/** מוני התוצאות ליד כל ערך מסנן. */
function buildFacets(items: BusinessCard[]) {
  const count = <T extends string>(get: (b: BusinessCard) => T[] | T | undefined) => {
    const map = new Map<string, number>();
    for (const b of items) {
      const v = get(b);
      const list = Array.isArray(v) ? v : v ? [v] : [];
      for (const key of list) map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  };

  // חברה נספרת פעם אחת בכל קטגוריה שלה, ופעם אחת באב — גם אם היא
  // משויכת לשני ילדים של אותו אב
  const catCounts = count((b) => {
    const own = categorySlugsOf(b);
    const parents = seedCategories
      .filter((p) => p.children?.some((c) => own.includes(c.slug)))
      .map((p) => p.slug);
    return [...new Set([...own, ...parents])];
  });
  const cityCounts = count((b) => b.city?.slug);
  const tagCounts = count((b) => b.tags?.map((t) => t.slug) ?? []);

  const allCats = seedCategories.flatMap((c) => [c, ...(c.children ?? [])]);

  return {
    categories: [...catCounts.entries()]
      .map(([slug, c]) => ({
        slug, count: c,
        name: allCats.find((x) => x.slug === slug)?.name ?? slug,
      }))
      .sort((a, b) => b.count - a.count),
    cities: [...cityCounts.entries()]
      .map(([slug, c]) => ({
        slug, count: c,
        name: seedCities.find((x) => x.slug === slug)?.name ?? slug,
      }))
      .sort((a, b) => b.count - a.count),
    tags: [...tagCounts.entries()]
      .map(([slug, c]) => ({
        slug, count: c,
        name: seedTags.find((x) => x.slug === slug)?.name ?? slug,
      }))
      .sort((a, b) => b.count - a.count),
  };
}

const CARD_SELECT = `
  id, slug, name, tagline, logo_url, cover_url,
  rating_avg, review_count, is_verified, is_featured, is_sponsored,
  tier, price_range, phone, whatsapp, website, social,
  address, latitude, longitude,
  city:cities(name, slug),
  business_categories(is_primary, categories(name, slug)),
  business_tags(tags(name, slug))
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

function mapCard(row: Row): BusinessCard {
  const primaryLink: Row =
    row.business_categories?.find((c: Row) => c.is_primary) ?? row.business_categories?.[0];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    ratingAvg: Number(row.rating_avg ?? 0),
    reviewCount: row.review_count ?? 0,
    isVerified: row.is_verified,
    isFeatured: row.is_featured,
    isSponsored: row.is_sponsored,
    tier: row.tier,
    priceRange: row.price_range,
    phone: row.phone,
    whatsapp: row.whatsapp,
    website: row.website,
    social: row.social ?? {},
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    city: row.city ? { name: row.city.name, slug: row.city.slug } : null,
    primaryCategory: primaryLink
      ? { name: primaryLink.categories.name, slug: primaryLink.categories.slug }
      : null,
    categories: (row.business_categories ?? [])
      .filter((c: Row) => c.categories)
      .map((c: Row) => ({ name: c.categories.name, slug: c.categories.slug })),
    tags: (row.business_tags ?? []).map((t: Row) => ({ name: t.tags.name, slug: t.tags.slug })),
  };
}

const EMPTY_FACETS = { categories: [], cities: [], tags: [] };

/**
 * חיפוש מול Supabase.
 *
 * הספירה והעמוד מגיעים מאותה פונקציה במסד (search_businesses, מיגרציה
 * 0021) ולכן מאותם תנאים בדיוק. בגרסה הקודמת הסינון נבנה כאן ומיון
 * העמוד היה is_sponsored → rating_avg → review_count בלבד; כשרוב
 * החברות בדירוג 0, Postgres לא מתחייב לסדר זהה בין range(0,11)
 * ל-range(12,23), כלומר עמוד 2 יכול היה לחזור על חברות מעמוד 1
 * ולהשמיט אחרות. הפונקציה מסיימת את המיון ב-id, כך שהסדר יציב.
 *
 * הפונקציה מחזירה מזהים בלבד; את הכרטיסים שולפים לפי המזהים ומסדרים
 * מחדש בסדר שהמסד החזיר (in() לא שומר סדר).
 */
async function searchBusinessesSupabase(filters: SearchFilters): Promise<SearchResult> {
  const page = Math.max(1, filters.page ?? 1);
  // חיפוש חופשי לא נשמר: אינסוף ערכים שכמעט לא חוזרים, וטקסט שהגולש הקליד.
  const supabase = createSupabasePublicClient({ cached: !filters.q });
  if (!supabase) {
    return { items: [], total: 0, page, pageSize: PAGE_SIZE, facets: EMPTY_FACETS };
  }

  const [{ data: found, error }, { data: facetsData }] = await Promise.all([
    supabase.rpc("search_businesses", {
      p_query: filters.q ?? null,
      p_category: filters.category ?? null,
      p_city: filters.city ?? null,
      p_area: filters.area ?? null,
      p_tags: filters.tags?.length ? filters.tags : null,
      p_min_rating: filters.minRating ?? null,
      p_verified_only: filters.verifiedOnly ?? false,
      p_price_range: filters.priceRange?.length ? filters.priceRange : null,
      p_sort: filters.sort ?? "relevance",
      p_limit: PAGE_SIZE,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
    supabase.rpc("search_business_facets", {
      p_query: filters.q ?? null,
      p_city: filters.city ?? null,
      p_min_rating: filters.minRating ?? null,
      p_verified_only: filters.verifiedOnly ?? false,
      p_price_range: filters.priceRange?.length ? filters.priceRange : null,
      p_area: filters.area ?? null,
      p_tags: filters.tags?.length ? filters.tags : null,
    }),
  ]);

  // המסד עדיין בלי מיגרציה 0021 (הפונקציה לא קיימת) → המסלול הישן,
  // כדי שפריסה לפני המיגרציה לא תרוקן את החיפוש ואת עמודי הקטגוריות.
  if (error && isMissingFunction(error)) {
    return searchBusinessesLegacy(supabase, filters, page);
  }

  if (error) {
    console.error("[searchBusinesses] search_businesses failed:", error.message);
    return { items: [], total: 0, page, pageSize: PAGE_SIZE, facets: facetsData ?? EMPTY_FACETS };
  }

  const total = Number(found?.total ?? 0);
  const ids: string[] = found?.ids ?? [];

  let items: BusinessCard[] = [];
  if (ids.length > 0) {
    const { data } = await supabase.from("businesses").select(CARD_SELECT).in("id", ids);
    const byId = new Map((data ?? []).map((row: Row) => [row.id as string, mapCard(row)]));
    items = ids.map((id) => byId.get(id)).filter((b): b is BusinessCard => Boolean(b));
  }

  return { items, total, page, pageSize: PAGE_SIZE, facets: facetsData ?? EMPTY_FACETS };
}

/** PGRST202: PostgREST לא מצא את הפונקציה. 42883: Postgres לא מצא חתימה מתאימה. */
function isMissingFunction(error: { code?: string } | null) {
  return error?.code === "PGRST202" || error?.code === "42883";
}

const SORT_COLUMN: Record<SortOption, string | null> = {
  relevance: null,
  rating: "rating_avg",
  reviews: "review_count",
  newest: "created_at",
  name: "name",
  distance: "name",
};

/**
 * מסלול גיבוי למסד שעוד לא קיבל את מיגרציה 0021: אותה שאילתה כמו
 * בגרסה הקודמת, עם שני תיקונים שלא דורשים מיגרציה — מיון שמסתיים ב-id
 * (סדר יציב בין עמודים) וסינון לפי כל הקטגוריות של החברה. אחרי
 * המיגרציה המסלול הזה לא נקרא.
 */
async function searchBusinessesLegacy(
  supabase: NonNullable<ReturnType<typeof createSupabasePublicClient>>,
  filters: SearchFilters,
  page: number,
): Promise<SearchResult> {
  const empty = { items: [], total: 0, page, pageSize: PAGE_SIZE, facets: EMPTY_FACETS };

  let cityId: string | null = null;
  if (filters.city) {
    const { data: city } = await supabase.from("cities").select("id").eq("slug", filters.city).maybeSingle();
    cityId = city?.id ?? "00000000-0000-0000-0000-000000000000";
  }

  let matchingIds: string[] | null = null;
  if (filters.category) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", filters.category).maybeSingle();
    if (!cat) return empty;
    const { data: children } = await supabase.from("categories").select("id").eq("parent_id", cat.id);
    const categoryIds = [cat.id, ...(children ?? []).map((c) => c.id)];
    const { data: links } = await supabase.from("business_categories").select("business_id").in("category_id", categoryIds);
    matchingIds = [...new Set((links ?? []).map((l) => l.business_id as string))];
    if (matchingIds.length === 0) return empty;
  }

  let query = supabase.from("businesses").select(CARD_SELECT, { count: "exact" }).eq("status", "published");
  if (filters.q) query = query.textSearch("search_vector", filters.q, { type: "websearch", config: "simple" });
  if (cityId) query = query.eq("city_id", cityId);
  if (matchingIds) query = query.in("id", matchingIds);
  if (filters.minRating) query = query.gte("rating_avg", filters.minRating);
  if (filters.verifiedOnly) query = query.eq("is_verified", true);
  if (filters.priceRange?.length) query = query.in("price_range", filters.priceRange);

  query = query.order("is_sponsored", { ascending: false });
  const sortCol = SORT_COLUMN[filters.sort ?? "relevance"];
  if (sortCol) query = query.order(sortCol, { ascending: filters.sort === "name" });
  else query = query.order("rating_avg", { ascending: false }).order("review_count", { ascending: false });
  query = query.order("id", { ascending: true });

  const start = (page - 1) * PAGE_SIZE;
  const [{ data, count, error }, { data: facetsData }] = await Promise.all([
    query.range(start, start + PAGE_SIZE - 1),
    supabase.rpc("search_business_facets", {
      p_query: filters.q ?? null,
      p_city: filters.city ?? null,
      p_min_rating: filters.minRating ?? null,
      p_verified_only: filters.verifiedOnly ?? false,
      p_price_range: filters.priceRange?.length ? filters.priceRange : null,
    }),
  ]);

  // עמוד מעבר לטווח: PostgREST מחזיר שגיאה (PGRST103) בלי ספירה. סופרים
  // בנפרד, כדי שהעמוד יקבל את הסה"כ ויפנה לעמוד האחרון במקום "0 חברות".
  let total = count ?? 0;
  if (error?.code === "PGRST103") {
    let countQuery = supabase.from("businesses").select("id", { count: "exact", head: true }).eq("status", "published");
    if (filters.q) countQuery = countQuery.textSearch("search_vector", filters.q, { type: "websearch", config: "simple" });
    if (cityId) countQuery = countQuery.eq("city_id", cityId);
    if (matchingIds) countQuery = countQuery.in("id", matchingIds);
    if (filters.minRating) countQuery = countQuery.gte("rating_avg", filters.minRating);
    if (filters.verifiedOnly) countQuery = countQuery.eq("is_verified", true);
    if (filters.priceRange?.length) countQuery = countQuery.in("price_range", filters.priceRange);
    total = (await countQuery).count ?? 0;
  }

  return {
    items: (data ?? []).map(mapCard),
    total,
    page,
    pageSize: PAGE_SIZE,
    facets: facetsData ?? EMPTY_FACETS,
  };
}

/** כרטיסים לפי מזהים, בסדר שבו המזהים הגיעו. רק חברות מפורסמות. */
export async function getBusinessCardsByIds(ids: string[]): Promise<BusinessCard[]> {
  if (ids.length === 0) return [];
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data } = await supabase.from("businesses").select(CARD_SELECT).in("id", ids).eq("status", "published");
  const byId = new Map((data ?? []).map((row: Row) => [row.id as string, mapCard(row)]));
  return ids.map((id) => byId.get(id)).filter((b): b is BusinessCard => Boolean(b));
}

export interface BusinessSuggestion {
  slug: string;
  name: string;
  sub: string;
  logoUrl: string | null;
}

/**
 * השלמה אוטומטית לשמות חברות. ilike ולא search_vector: החיפוש המלא
 * מתאים מילים שלמות, ובהשלמה הגולש עוד באמצע המילה.
 */
export async function suggestBusinesses(q: string, limit = 5): Promise<BusinessSuggestion[]> {
  const toSuggestion = (b: BusinessCard): BusinessSuggestion => ({
    slug: b.slug,
    name: b.name,
    sub: [b.primaryCategory?.name, b.city?.name].filter(Boolean).join(" · "),
    logoUrl: b.logoUrl ?? null,
  });

  if (!isSupabaseConfigured) {
    return seedBusinesses.filter((b) => norm(b.name).includes(norm(q))).slice(0, limit).map(toSuggestion);
  }

  const supabase = createSupabasePublicClient({ cached: false });
  if (!supabase) return [];
  // % ו-_ הם תווים כלליים ב-LIKE; בלי ההברחה חיפוש של "%" מחזיר הכול
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const { data } = await supabase
    .from("businesses")
    .select(CARD_SELECT)
    .eq("status", "published")
    .ilike("name", pattern)
    .order("rating_avg", { ascending: false })
    .limit(limit);
  return (data ?? []).map((row: Row) => toSuggestion(mapCard(row)));
}

export async function searchBusinesses(filters: SearchFilters): Promise<SearchResult> {
  if (isSupabaseConfigured) {
    return searchBusinessesSupabase(filters);
  }

  const filtered = applyFilters(seedBusinesses, filters);
  const sorted = sortItems(filtered, filters.sort ?? "relevance", filters.q);

  const page = Math.max(1, filters.page ?? 1);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: sorted.slice(start, start + PAGE_SIZE),
    total: sorted.length,
    page,
    pageSize: PAGE_SIZE,
    // ה-facets נבנים מהתוצאות **לפני** הדפדוף, אחרת המונים
    // היו משתנים בכל מעבר עמוד
    facets: buildFacets(filtered),
  };
}

/** המרת פרמטרי URL למסננים. מקור אמת יחיד לפענוח. */
export function parseSearchParams(sp: Record<string, string | string[] | undefined>): SearchFilters {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const many = (k: string) => {
    const v = sp[k];
    if (!v) return undefined;
    return (Array.isArray(v) ? v : v.split(",")).filter(Boolean);
  };

  const sort = one("sort") as SortOption | undefined;
  const validSorts: SortOption[] = ["relevance", "rating", "reviews", "newest", "name", "distance"];

  return {
    q: one("q") || undefined,
    category: one("category") || undefined,
    city: one("city") || undefined,
    area: one("area") || undefined,
    tags: many("tags"),
    minRating: one("minRating") ? Number(one("minRating")) : undefined,
    priceRange: many("price")?.map(Number).filter((n) => n >= 1 && n <= 4),
    verifiedOnly: one("verified") === "1",
    openNow: one("openNow") === "1",
    sort: sort && validSorts.includes(sort) ? sort : "relevance",
    // "page=abc" או "page=0" מהכתובת לא מפילים את העמוד — נופלים לעמוד 1
    page: Math.max(1, Math.floor(Number(one("page")) || 1)),
  };
}
