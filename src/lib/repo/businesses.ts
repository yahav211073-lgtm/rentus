import { cache } from "react";
import { createSupabasePublicClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { seedBusinesses, seedBusinessDetail, seedReviews } from "@/data/seed";
import type { Business, BusinessCard, Category, Review } from "@/types/domain";
import { sanitizeWebUrl } from "@/lib/uploads";

/**
 * שכבת הנתונים לעסקים בודדים ולרצועות עמוד הבית.
 *
 * אותו עיקרון כמו src/lib/repo/search.ts: כשאין Supabase, נופלים
 * לתוכן ההדגמה. כשיש, שואלים ישירות דרך supabase-js — אין צורך
 * ב-RPC כאן כי אין ניקוד/פאסטים לחשב, רק שליפה וקישורים.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

const CARD_SELECT = `
  id, slug, name, tagline, logo_url, cover_url,
  rating_avg, review_count, is_verified, is_featured, is_sponsored,
  tier, price_range, phone, whatsapp, website, social,
  address, latitude, longitude,
  city:cities(name, slug),
  business_categories(is_primary, categories(name, slug)),
  business_tags(tags(name, slug))
`;

const DETAIL_SELECT = `
  id, slug, name, tagline, description, founded_year, status, tier,
  is_verified, is_featured, is_sponsored,
  address, address_note, latitude, longitude,
  is_mobile_service, service_radius_km,
  phone, phone_secondary, whatsapp, email, website, social,
  logo_url, cover_url, video_url,
  price_range, price_note, accepts_online_booking,
  rating_avg, review_count, view_count,
  seo_title, seo_description, seo_noindex,
  published_at, created_at,
  city:cities(id, slug, name),
  area:areas!businesses_area_id_fkey(id, slug, name),
  business_categories(is_primary, categories(id, slug, name)),
  business_tags(tags(id, slug, name)),
  business_hours(day_of_week, opens_at, closes_at, is_closed, note),
  business_services(id, name, description, price, price_unit, is_featured),
  media(id, url, alt, caption, kind, width, height, sort_order, is_cover)
`;

function primaryCategoryOf(row: Row) {
  const link = row.business_categories?.find((c: Row) => c.is_primary) ?? row.business_categories?.[0];
  return link ? { name: link.categories.name, slug: link.categories.slug } : null;
}

function mapCard(row: Row): BusinessCard {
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
    website: sanitizeWebUrl(row.website),
    social: row.social ?? {},
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    city: row.city ? { name: row.city.name, slug: row.city.slug } : null,
    primaryCategory: primaryCategoryOf(row),
    categories: (row.business_categories ?? [])
      .filter((c: Row) => c.categories)
      .map((c: Row) => ({ name: c.categories.name, slug: c.categories.slug })),
    tags: (row.business_tags ?? []).map((t: Row) => ({ name: t.tags.name, slug: t.tags.slug })),
  };
}

function mapDetail(row: Row): Business {
  const primaryLink =
    row.business_categories?.find((c: Row) => c.is_primary) ?? row.business_categories?.[0];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    foundedYear: row.founded_year,
    status: row.status,
    tier: row.tier,
    isVerified: row.is_verified,
    isFeatured: row.is_featured,
    isSponsored: row.is_sponsored,
    city: row.city ? { id: row.city.id, slug: row.city.slug, name: row.city.name } : null,
    area: row.area ? { id: row.area.id, slug: row.area.slug, name: row.area.name } : null,
    address: row.address,
    addressNote: row.address_note,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    isMobileService: Boolean(row.is_mobile_service),
    serviceRadiusKm: row.service_radius_km != null ? Number(row.service_radius_km) : null,
    phone: row.phone,
    phoneSecondary: row.phone_secondary,
    whatsapp: row.whatsapp,
    email: row.email,
    website: sanitizeWebUrl(row.website),
    social: row.social ?? {},
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    videoUrl: row.video_url,
    /* גלריה. ממוינת כאן ולא ב-SQL כי היא מגיעה כ-embed, ו-order על
       טבלה משובצת חל על השאילתה החיצונית ולא עליה. */
    gallery: (row.media ?? [])
      .filter((m: Row) => m.kind === "image" && m.url)
      .sort((a: Row, b: Row) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((m: Row) => ({
        id: m.id,
        url: m.url,
        alt: m.alt ?? `תמונה מהגלריה של ${row.name}`,
        caption: m.caption,
        width: m.width,
        height: m.height,
      })),
    categories: (row.business_categories ?? []).map((c: Row) => ({
      id: c.categories.id, slug: c.categories.slug, name: c.categories.name,
    })),
    primaryCategory: primaryLink
      ? { id: primaryLink.categories.id, slug: primaryLink.categories.slug, name: primaryLink.categories.name }
      : null,
    tags: (row.business_tags ?? []).map((t: Row) => ({ id: t.tags.id, slug: t.tags.slug, name: t.tags.name })),
    priceRange: row.price_range,
    priceNote: row.price_note,
    acceptsOnlineBooking: Boolean(row.accepts_online_booking),
    ratingAvg: Number(row.rating_avg ?? 0),
    reviewCount: row.review_count ?? 0,
    viewCount: row.view_count,
    hours: (row.business_hours ?? []).map((h: Row) => ({
      dayOfWeek: h.day_of_week, opensAt: h.opens_at, closesAt: h.closes_at,
      isClosed: h.is_closed, note: h.note,
    })),
    services: (row.business_services ?? []).map((s: Row) => ({
      id: s.id, name: s.name, description: s.description,
      price: s.price != null ? Number(s.price) : null, priceUnit: s.price_unit, isFeatured: s.is_featured,
    })),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    seoNoindex: row.seo_noindex,
    publishedAt: row.published_at,
    createdAt: row.created_at,
  };
}

/**
 * עטוף ב-cache() של React בכוונה: generateMetadata ורכיב העמוד שניהם
 * קוראים לפונקציה הזו עם אותו slug באותה בקשה. בלי דה-דופליקציה זו
 * שאילתת Supabase רצה פעמיים ברצף — ותרומה ישירה ל-TTFB (ר' מדידת
 * Lighthouse שהובילה לתיקון הזה).
 */
export const getBusinessBySlug = cache(async (slug: string): Promise<Business | null> => {
  if (!isSupabaseConfigured) {
    return slug === seedBusinessDetail.slug ? seedBusinessDetail : null;
  }

  const read = (client: NonNullable<ReturnType<typeof createSupabasePublicClient>>) =>
    client.from("businesses").select(DETAIL_SELECT).eq("slug", slug).maybeSingle();

  const publicClient = createSupabasePublicClient();
  if (!publicClient) return null;
  let { data, error } = await read(publicClient);

  // עסק שעוד לא פורסם גלוי רק לבעליו ולצוות, ולכן נשאל שוב עם הסשן שלהם.
  if (!data && !error) {
    const session = await createSupabaseServerClient();
    if (session) ({ data, error } = await read(session));
  }

  if (error) {
    // בלי הלוג הזה כשל בשאילתה נראה כמו "העמוד לא קיים" — ככה נראתה תקלת
    // אזורי השירות (קשר כפול businesses↔areas) ולא היה אפשר לדעת למה.
    console.error("[getBusinessBySlug] query failed:", error.code, error.message);
    return null;
  }
  if (!data) return null;

  const business = mapDetail(data);
  business.serviceAreas = await getServiceAreas(data.id);
  return business;
});

/**
 * אזורי השירות נשלפים בשאילתה נפרדת ולא כ-embed בתוך DETAIL_SELECT.
 *
 * ב-PostgREST, embed שנכשל מפיל את **כל** השאילתה — כלומר טבלה
 * חסרה (מיגרציה שעוד לא הורצה בסביבה מסוימת) הייתה מוחקת את עמוד
 * העסק כולו, לא רק את שורת אזורי השירות. זה מידע משני, והוא לא
 * אמור להיות מסוגל להפיל את העמוד.
 */
async function getServiceAreas(businessId: string) {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("business_service_areas")
    .select("areas(id, slug, name)")
    .eq("business_id", businessId);

  if (error || !data) return [];
  return data
    .map((r: Row) => r.areas)
    .filter(Boolean)
    .map((a: Row) => ({ id: a.id, slug: a.slug, name: a.name }));
}

export async function getRelatedBusinesses(business: Business, limit = 4): Promise<BusinessCard[]> {
  if (!isSupabaseConfigured) {
    return seedBusinesses
      .filter((x) => x.slug !== business.slug && x.primaryCategory?.slug === business.primaryCategory?.slug)
      .slice(0, limit);
  }
  if (!business.primaryCategory) return [];

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  /* ‎!inner‎ הוא לא קישוט. בלעדיו התנאי על business_categories מסנן רק
     את השורות המשובצות ולא את העסקים עצמם — כלומר "חברות דומות" החזיר
     את כל העסקים המפורסמים באתר, מכל קטגוריה שהיא. */
  const { data } = await supabase
    .from("businesses")
    .select(CARD_SELECT.replace("business_categories(", "business_categories!inner("))
    .eq("status", "published")
    .neq("slug", business.slug)
    .eq("business_categories.category_id", business.primaryCategory.id)
    .order("rating_avg", { ascending: false })
    .order("review_count", { ascending: false })
    .limit(limit);

  return (data ?? []).map(mapCard);
}

export async function getApprovedReviews(businessId: string): Promise<Review[]> {
  if (!isSupabaseConfigured) {
    return seedReviews.filter((r) => r.businessId === businessId);
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("reviews")
    .select(`
      id, business_id, author_name, rating,
      rating_quality, rating_service, rating_value,
      title, body, owner_reply, owner_replied_at,
      helpful_count, created_at
    `)
    .eq("business_id", businessId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  return (data ?? []).map((r: Row) => ({
    id: r.id,
    businessId: r.business_id,
    authorName: r.author_name,
    rating: r.rating,
    ratingQuality: r.rating_quality,
    ratingService: r.rating_service,
    ratingValue: r.rating_value,
    title: r.title,
    body: r.body,
    ownerReply: r.owner_reply,
    ownerRepliedAt: r.owner_replied_at,
    helpfulCount: r.helpful_count ?? 0,
    createdAt: r.created_at,
  }));
}

export interface HomeBusinessSlices {
  topRated: BusinessCard[];
  featured: BusinessCard[];
  popular: BusinessCard[];
  sponsored: BusinessCard[];
  latest: BusinessCard[];
}

export async function getHomeBusinessSlices(): Promise<HomeBusinessSlices> {
  if (!isSupabaseConfigured) {
    return {
      topRated: [...seedBusinesses].sort((a, b) => b.ratingAvg - a.ratingAvg).slice(0, 8),
      featured: seedBusinesses.filter((b) => b.isFeatured),
      sponsored: seedBusinesses.filter((b) => b.isSponsored),
      popular: [...seedBusinesses].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 8),
      latest: [...seedBusinesses].reverse().slice(0, 8),
    };
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) return { topRated: [], featured: [], popular: [], sponsored: [], latest: [] };

  const base = () => supabase.from("businesses").select(CARD_SELECT).eq("status", "published");

  const [topRated, featured, sponsored, popular, latest] = await Promise.all([
    // דירוג גבוה = לפחות ביקורת אחת אמיתית, לא ברירת המחדל 0 של עסק חדש
    base().gt("review_count", 0).order("rating_avg", { ascending: false }).order("review_count", { ascending: false }).limit(8),
    base().eq("is_featured", true).order("boost_score", { ascending: false }).limit(8),
    base().eq("is_sponsored", true).order("boost_score", { ascending: false }).limit(8),
    // "הכי מבוקשים" חייב להישען על ביקורות אמיתיות. בלי התנאי הזה
    // עסק חדש עם 0 ביקורות מדורג שם באותה מידה, והרשימה חסרת משמעות.
    base().gt("review_count", 0).order("review_count", { ascending: false }).limit(8),
    base().order("published_at", { ascending: false, nullsFirst: false }).limit(8),
  ]);

  return {
    topRated: (topRated.data ?? []).map(mapCard),
    featured: (featured.data ?? []).map(mapCard),
    sponsored: (sponsored.data ?? []).map(mapCard),
    popular: (popular.data ?? []).map(mapCard),
    latest: (latest.data ?? []).map(mapCard),
  };
}

export interface CategorySection {
  category: Pick<Category, "id" | "slug" | "name">;
  businesses: BusinessCard[];
}

/**
 * סקשני הקטגוריות של עמוד הבית: רק קטגוריות-על עם שתי חברות פעילות
 * לפחות, מהגדולה לקטנה. קרוסלה עם כרטיס יחיד נראית כתקלה, ולקטגוריה
 * כזו יש ממילא מקום בסרגל הקטגוריות וב"כל החברות".
 *
 * לא דרך searchBusinesses: שם כל קריאה מחשבת גם פאסטים, וכאן יש כמה
 * קטגוריות במקביל ואין צורך בספירות.
 */
export async function getCategorySections(
  categories: Category[], maxSections = 6, perSection = 10,
): Promise<CategorySection[]> {
  const active = categories
    .filter((c) => (c.businessCount ?? 0) >= 2)
    .sort((a, b) => (b.businessCount ?? 0) - (a.businessCount ?? 0))
    .slice(0, maxSections);

  if (!isSupabaseConfigured) {
    return active
      .map((category) => {
        const slugs = [category.slug, ...(category.children ?? []).map((c) => c.slug)];
        return {
          category,
          businesses: seedBusinesses
            .filter((b) => b.primaryCategory && slugs.includes(b.primaryCategory.slug))
            .slice(0, perSection),
        };
      })
      .filter((s) => s.businesses.length >= 2);
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  const sections = await Promise.all(active.map(async (category) => {
    const ids = [category.id, ...(category.children ?? []).map((c) => c.id)];
    const { data } = await supabase
      .from("businesses")
      .select(CARD_SELECT.replace("business_categories(", "business_categories!inner("))
      .eq("status", "published")
      .in("business_categories.category_id", ids)
      .order("is_sponsored", { ascending: false })
      .order("rating_avg", { ascending: false })
      .order("review_count", { ascending: false })
      .order("id", { ascending: true })
      .limit(perSection);
    return { category, businesses: (data ?? []).map(mapCard) };
  }));
  return sections.filter((s) => s.businesses.length >= 2);
}
