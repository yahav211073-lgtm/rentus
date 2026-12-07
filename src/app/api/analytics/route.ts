import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { ANALYTICS_EVENTS, CONSENT_COOKIE, parseConsent } from "@/lib/analytics/consent-shared";

/**
 * קליטת אירועי מדידה של האתר.
 *
 * · כותב רק כשעוגיית ההסכמה היא "granted". בלי הסכמה — 204 בלי כתיבה.
 * · מאמת מבנה עם zod ומנקה מידע אישי לפני הכתיבה: מונח חיפוש נחתך
 *   ל-80 תווים, ורצפים של 6+ ספרות (טלפון, ת"ז) מוחלפים ב-#.
 * · כפילויות: dedupe_key ייחודי במסד + upsert עם ignoreDuplicates.
 * · תמיד 204: מדידה לא מחזירה שגיאות לדפדפן.
 */

const opt = (max: number) => z.string().trim().max(max).optional();

const Schema = z.object({
  event: z.enum(ANALYTICS_EVENTS),
  visitorId: z.string().min(8).max(64),
  sessionId: opt(64),
  path: opt(512),
  dedupeKey: z.string().min(1).max(200),
  referrerHost: opt(255),
  utmSource: opt(100),
  utmMedium: opt(100),
  utmCampaign: opt(150),
  businessId: z.string().uuid().optional(),
  bannerId: z.string().uuid().optional(),
  query: z.string().optional(),
  category: opt(120),
  city: opt(120),
  resultCount: z.number().int().min(0).max(1_000_000).optional(),
});

function scrubQuery(q: string | undefined) {
  if (!q) return null;
  const clean = q
    .replace(/\S+@\S+\.\S+/g, "@")      // כתובות מייל
    .replace(/\d[\d\s-]{5,}\d/g, "#")   // טלפונים ומספרי זהות
    .trim()
    .slice(0, 80);
  return clean || null;
}

export async function POST(request: Request) {
  try {
    const store = await cookies();
    if (parseConsent(store.get(CONSENT_COOKIE)?.value) !== "granted") {
      return new NextResponse(null, { status: 204 });
    }

    const parsed = Schema.safeParse(await request.json());
    if (!parsed.success) return new NextResponse(null, { status: 204 });
    const d = parsed.data;

    const supabase = createSupabaseAdminClient();
    if (!supabase) return new NextResponse(null, { status: 204 });

    const ua = request.headers.get("user-agent") ?? "";
    if (/bot|crawler|spider|preview|lighthouse/i.test(ua)) {
      return new NextResponse(null, { status: 204 });
    }
    const device = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobile|Android|iPhone/i.test(ua) ? "mobile" : "desktop";

    const { error } = await supabase.from("site_analytics_events").upsert({
      event: d.event,
      visitor_id: d.visitorId,
      session_id: d.sessionId ?? null,
      path: d.path ?? null,
      referrer_host: d.referrerHost ?? null,
      utm_source: d.utmSource ?? null,
      utm_medium: d.utmMedium ?? null,
      utm_campaign: d.utmCampaign ?? null,
      business_id: d.businessId ?? null,
      banner_id: d.bannerId ?? null,
      search_query: scrubQuery(d.query),
      search_category: d.category ?? null,
      search_city: d.city ?? null,
      result_count: d.resultCount ?? null,
      device,
      dedupe_key: d.dedupeKey,
    }, { onConflict: "dedupe_key", ignoreDuplicates: true });

    if (error) console.error("[analytics] insert failed:", error.message);
  } catch (err) {
    console.error("[analytics] unexpected:", err);
  }
  return new NextResponse(null, { status: 204 });
}
