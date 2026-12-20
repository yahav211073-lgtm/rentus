import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bucketIndex, bucketLabel, weekdayIL, type Range } from "./range";

/**
 * נתוני דשבורד הניהול — הכל ספירה/צבירה אמיתית מהמסד, בלי ערכי דמו.
 * מה שאין לו מקור (למשל קליקים לאתרי החברות, שאינם נמדדים עדיין)
 * מוחזר כ-null והממשק מציג "לא נמדד" ולא 0 מומצא.
 *
 * PostgREST מחזיר עד 1,000 שורות לבקשה, ולכן אירועים נשלפים בעמודים.
 */
type Ev = {
  event: string; visitor_id: string; created_at: string; business_id: string | null;
  search_query: string | null; search_category: string | null; referrer_host: string | null; utm_source: string | null;
};

const PAGE = 1000, MAX_PAGES = 40;

async function fetchEvents(sb: SupabaseClient, from: Date, to: Date) {
  const rows: Ev[] = [];
  let missing = false, truncated = false;
  for (let p = 0; p < MAX_PAGES; p++) {
    const { data, error } = await sb.from("site_analytics_events")
      .select("event, visitor_id, created_at, business_id, search_query, search_category, referrer_host, utm_source")
      .gte("created_at", from.toISOString()).lt("created_at", to.toISOString())
      .order("created_at", { ascending: true }).range(p * PAGE, p * PAGE + PAGE - 1);
    if (error) { missing = error.code === "42P01"; break; }
    rows.push(...(data as Ev[]));
    if (!data || data.length < PAGE) break;
    if (p === MAX_PAGES - 1) truncated = true;
  }
  return { rows, missing, truncated };
}

async function fetchDated(sb: SupabaseClient, table: string, col: string, from: Date, to: Date, extra = "") {
  const rows: Record<string, unknown>[] = [];
  for (let p = 0; p < 20; p++) {
    const { data, error } = await sb.from(table).select(`${col}${extra}`)
      .gte(col, from.toISOString()).lt(col, to.toISOString()).range(p * PAGE, p * PAGE + PAGE - 1);
    if (error || !data) break;
    rows.push(...(data as unknown as Record<string, unknown>[]));
    if (data.length < PAGE) break;
  }
  return rows;
}

export type Kpi = { key: string; label: string; value: number | null; prev: number | null; hint?: string };

const countBy = (rows: Ev[], ev: string) => rows.filter((r) => r.event === ev).length;
const distinct = (rows: Ev[]) => new Set(rows.map((r) => r.visitor_id)).size;
function top<T>(rows: T[], key: (r: T) => string | null | undefined, n = 5) {
  const m = new Map<string, number>();
  for (const r of rows) { const k = key(r); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));
}

export async function getDashboard(sb: SupabaseClient, r: Range) {
  const [cur, prev, bizAll, bizPub, bizPending, bizNew, bizNewPrev, leadsCur, leadsPrev, users, payCur, payPrev, adCur, adPrev, recentBiz, recentLeads] = await Promise.all([
    fetchEvents(sb, r.start, r.end),
    fetchEvents(sb, r.prevStart, r.prevEnd),
    sb.from("businesses").select("id", { count: "exact", head: true }),
    sb.from("businesses").select("id", { count: "exact", head: true }).eq("status", "published"),
    sb.from("businesses").select("id", { count: "exact", head: true }).eq("status", "pending"),
    sb.from("businesses").select("id", { count: "exact", head: true }).gte("created_at", r.start.toISOString()).lt("created_at", r.end.toISOString()),
    sb.from("businesses").select("id", { count: "exact", head: true }).gte("created_at", r.prevStart.toISOString()).lt("created_at", r.prevEnd.toISOString()),
    fetchDated(sb, "leads", "created_at", r.start, r.end),
    fetchDated(sb, "leads", "created_at", r.prevStart, r.prevEnd),
    sb.from("profiles").select("id", { count: "exact", head: true }),
    fetchDated(sb, "payments", "paid_at", r.start, r.end, ",amount_cents"),
    fetchDated(sb, "payments", "paid_at", r.prevStart, r.prevEnd, ",amount_cents"),
    fetchDated(sb, "ad_events", "created_at", r.start, r.end, ",event_type,banner_id,popup_id"),
    fetchDated(sb, "ad_events", "created_at", r.prevStart, r.prevEnd, ",event_type"),
    sb.from("businesses").select("id, name, slug, status, created_at").order("created_at", { ascending: false }).limit(5),
    sb.from("leads").select("id, name, created_at, status, business:businesses(name)").order("created_at", { ascending: false }).limit(4),
  ]);

  const e = cur.rows, p = prev.rows;
  const engaged = (rows: Ev[]) => distinct(rows.filter((x) => x.event !== "page_view"));
  const paySum = (rows: Record<string, unknown>[], status = true) => rows.reduce((s, x) => s + Number(x.amount_cents ?? 0), 0) / 100 * (status ? 1 : 0);
  const adClicks = (rows: Record<string, unknown>[]) => rows.filter((x) => x.event_type === "click").length;
  const adImps = (rows: Record<string, unknown>[]) => rows.filter((x) => x.event_type === "impression").length;
  const noEvents = cur.missing;

  const kpis: Kpi[] = [
    { key: "visitors", label: "מבקרים באתר", value: noEvents ? null : distinct(e), prev: distinct(p), hint: "מבקרים ייחודיים שאישרו מדידה" },
    { key: "active", label: "משתמשים פעילים", value: noEvents ? null : engaged(e), prev: engaged(p), hint: "ביצעו חיפוש, צפייה או פנייה" },
    { key: "views", label: "צפיות בעמודי חברות", value: noEvents ? null : countBy(e, "business_view"), prev: countBy(p, "business_view") },
    { key: "leads", label: "פניות לעסקים", value: leadsCur.length, prev: leadsPrev.length },
    { key: "phone", label: "הקלקות על טלפון", value: noEvents ? null : countBy(e, "phone_click"), prev: countBy(p, "phone_click") },
    { key: "wa", label: "הקלקות על WhatsApp", value: noEvents ? null : countBy(e, "whatsapp_click"), prev: countBy(p, "whatsapp_click") },
    { key: "web", label: "מעבר לאתרי החברות", value: null, prev: null, hint: "האירוע עדיין לא נמדד באתר" },
    { key: "search", label: "חיפושים באתר", value: noEvents ? null : countBy(e, "search"), prev: countBy(p, "search") },
    { key: "newBiz", label: "חברות חדשות", value: bizNew.count ?? 0, prev: bizNewPrev.count ?? 0 },
    { key: "adClicks", label: "הקלקות על מודעות", value: adClicks(adCur), prev: adClicks(adPrev), hint: `${adImps(adCur)} חשיפות` },
    { key: "revenue", label: "הכנסות", value: payCur.length ? paySum(payCur) : null, prev: payPrev.length ? paySum(payPrev) : null, hint: "תשלומים ששולמו בטווח" },
  ];

  // סדרת זמן: מבקרים ייחודיים לדלי, מול התקופה הקודמת באותו אינדקס
  const bucketVisitors = (rows: Ev[], start: Date, end: Date, gran: Range["gran"]) => {
    const sets: Set<string>[] = Array.from({ length: r.buckets }, () => new Set());
    for (const x of rows) {
      const i = bucketIndex({ start, end, gran }, new Date(x.created_at).getTime());
      if (i >= 0 && i < sets.length) sets[i].add(x.visitor_id);
    }
    return sets.map((s) => s.size);
  };
  const curS = bucketVisitors(e, r.start, r.end, r.gran);
  const prevS = bucketVisitors(p, r.prevStart, r.prevEnd, r.gran);
  const series = curS.map((value, i) => ({ label: bucketLabel(r, i), value, compare: prevS[i] ?? 0 }));

  // פעילות לפי יום בשבוע: פניות + הקלקות טלפון/ווטסאפ
  const wd = Array(7).fill(0) as number[];
  for (const x of e) if (["phone_click", "whatsapp_click"].includes(x.event)) wd[weekdayIL(new Date(x.created_at).getTime())]++;
  for (const x of leadsCur) wd[weekdayIL(new Date(String(x.created_at)).getTime())]++;
  const weekdays = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"].map((label, i) => ({ label, value: wd[i] }));

  // טופ חברות לפי צפיות
  const bizViews = top(e.filter((x) => x.event === "business_view"), (x) => x.business_id, 5);
  const ids = bizViews.map((b) => b.label);
  const { data: names } = ids.length ? await sb.from("businesses").select("id, name, slug").in("id", ids) : { data: [] };
  const nameMap = new Map((names ?? []).map((n: { id: string; name: string; slug: string }) => [n.id, n]));
  const topBusinesses = bizViews.map((b) => ({ ...(nameMap.get(b.label) ?? { name: "חברה שנמחקה", slug: "" }), views: b.value }));

  const tot = bizAll.count ?? 0;
  return {
    kpis, series, weekdays, topBusinesses,
    categories: top(e.filter((x) => x.event === "search" || x.event === "search_no_results"), (x) => x.search_category, 5),
    queries: top(e.filter((x) => x.event === "search"), (x) => x.search_query, 5),
    sources: top(e.filter((x) => x.event === "page_view"), (x) => x.utm_source ?? x.referrer_host ?? "ישיר", 5),
    ads: { impressions: adImps(adCur), clicks: adClicks(adCur) },
    businesses: { total: tot, published: bizPub.count ?? 0, pending: bizPending.count ?? 0, users: users.count ?? 0 },
    revenue: { value: payCur.length ? paySum(payCur) : null },
    recentBiz: (recentBiz.data ?? []) as { id: string; name: string; slug: string; status: string; created_at: string }[],
    recentLeads: (recentLeads.data ?? []) as unknown as { id: string; name: string | null; created_at: string; status: string; business: { name: string } | null }[],
    meta: { missingTable: noEvents, truncated: cur.truncated || prev.truncated, sampleEvents: e.length },
  };
}
