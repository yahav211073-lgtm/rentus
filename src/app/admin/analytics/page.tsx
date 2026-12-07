import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnalyticsEvent } from "@/lib/analytics/consent-shared";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "מדידה", robots: { index: false, follow: false } };

/**
 * דשבורד מדידה — נתוני site_analytics_events (מיגרציה 0023).
 *
 * כל הנתונים נאספים רק מגולשים שאישרו עוגיות מדידה, ולכן המספרים
 * כאן הם תת-קבוצה של התנועה האמיתית — זה מצוין בראש העמוד כדי שאף
 * אחד לא ישווה אותם 1:1 לנתוני שרת.
 *
 * הספירות הן count מדויק לכל אירוע; הטבלאות (מקורות, חיפושים ללא
 * תוצאות, ספקים) מקובצות מעד 20,000 האירועים האחרונים בתקופה.
 */

const LABELS: Record<AnalyticsEvent, string> = {
  page_view: "כניסות לעמודים",
  search: "חיפושים",
  search_no_results: "חיפושים ללא תוצאות",
  business_view: "צפיות בספקים",
  phone_click: "קליקים לטלפון",
  whatsapp_click: "קליקים לוואטסאפ",
  ad_click: "לחיצות על מודעות",
  signup_complete: "הרשמות שהושלמו",
};

const RANGES = [
  { days: 7, label: "7 ימים" },
  { days: 30, label: "30 ימים" },
  { days: 90, label: "90 ימים" },
];

type Row = {
  event: AnalyticsEvent; visitor_id: string; referrer_host: string | null; utm_source: string | null;
  business_id: string | null; banner_id: string | null; search_query: string | null;
};

/** מחוץ לרכיב: חישוב זמן הוא פעולה לא-טהורה, והעמוד דינמי ממילא. */
function sinceIso(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function topBy<T>(rows: T[], key: (r: T) => string | null | undefined, limit = 10) {
  const m = new Map<string, number>();
  for (const r of rows) { const k = key(r); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

export default async function AdminAnalyticsPage({
  searchParams,
}: { searchParams: Promise<{ days?: string }> }) {
  const { days: rawDays } = await searchParams;
  const days = RANGES.some((r) => String(r.days) === rawDays) ? Number(rawDays) : 30;
  const since = sinceIso(days);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const events = Object.keys(LABELS) as AnalyticsEvent[];
  const [counts, rowsRes] = await Promise.all([
    Promise.all(events.map((e) =>
      supabase.from("site_analytics_events").select("id", { count: "exact", head: true })
        .eq("event", e).gte("created_at", since),
    )),
    supabase.from("site_analytics_events")
      .select("event, visitor_id, referrer_host, utm_source, business_id, banner_id, search_query")
      .gte("created_at", since).order("created_at", { ascending: false }).limit(20000),
  ]);

  const missingTable = counts.some((c) => c.error?.code === "42P01") || rowsRes.error?.code === "42P01";
  const rows = (rowsRes.data ?? []) as Row[];
  const visitors = new Set(rows.map((r) => r.visitor_id)).size;

  const sources = topBy(rows.filter((r) => r.event === "page_view"), (r) => r.utm_source ?? r.referrer_host ?? null);
  const zeroQueries = topBy(rows.filter((r) => r.event === "search_no_results"), (r) => r.search_query);
  const topQueries = topBy(rows.filter((r) => r.event === "search"), (r) => r.search_query);

  const bizIds = [...new Set(rows.map((r) => r.business_id).filter(Boolean))] as string[];
  const { data: bizRows } = bizIds.length
    ? await supabase.from("businesses").select("id, name, slug").in("id", bizIds.slice(0, 500))
    : { data: [] as { id: string; name: string; slug: string }[] };
  const bizName = new Map((bizRows ?? []).map((b) => [b.id, b]));
  const bizStats = new Map<string, { views: number; phone: number; wa: number }>();
  for (const r of rows) {
    if (!r.business_id) continue;
    const s = bizStats.get(r.business_id) ?? { views: 0, phone: 0, wa: 0 };
    if (r.event === "business_view") s.views++;
    if (r.event === "phone_click") s.phone++;
    if (r.event === "whatsapp_click") s.wa++;
    bizStats.set(r.business_id, s);
  }
  const topBiz = [...bizStats.entries()].sort((a, b) => (b[1].views + b[1].phone + b[1].wa) - (a[1].views + a[1].phone + a[1].wa)).slice(0, 15);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl text-ink-900">
            <BarChart3 className="h-6 w-6 text-brand-600" aria-hidden="true" /> מדידה
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            נאסף רק מגולשים שאישרו עוגיות מדידה, ללא פרטים אישיים. המספרים הם תת-קבוצה של התנועה בפועל.
          </p>
        </div>
        <nav aria-label="טווח זמן" className="flex gap-1.5">
          {RANGES.map((r) => (
            <Link
              key={r.days}
              href={`/admin/analytics?days=${r.days}`}
              aria-current={r.days === days ? "page" : undefined}
              className={r.days === days
                ? "rounded-full bg-brand-800 px-4 py-2 text-sm font-bold text-white"
                : "rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-600 hover:border-brand-300"}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </div>

      {missingTable && (
        <p role="alert" className="rounded-lg border border-warning-500/40 bg-warning-50 p-4 text-sm text-warning-700">
          טבלת המדידה עדיין לא קיימת במסד. יש להריץ את המיגרציה supabase/migrations/0023_site_analytics_events.sql מול הפרויקט.
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="מבקרים ייחודיים (מדגם)" value={visitors} />
        {events.map((e, i) => <Stat key={e} label={LABELS[e]} value={counts[i].count ?? 0} />)}
      </ul>

      <div className="grid gap-4 lg:grid-cols-3">
        <Table title="מקורות תנועה" empty="אין עדיין נתונים" rows={sources.map(([k, v]) => [k, v])} />
        <Table title="חיפושים ללא תוצאות" empty="אין חיפושים ריקים 🎉" rows={zeroQueries.map(([k, v]) => [k, v])} />
        <Table title="חיפושים מובילים" empty="אין עדיין חיפושים" rows={topQueries.map(([k, v]) => [k, v])} />
      </div>

      <section className="rounded-lg border border-ink-200/70 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-ink-900">ספקים — צפיות ופניות</h2>
        {topBiz.length === 0 ? (
          <p className="text-sm text-ink-500">אין עדיין נתונים לתקופה.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-start text-xs text-ink-500">
                <tr><th className="py-2 text-start">ספק</th><th>צפיות</th><th>טלפון</th><th>וואטסאפ</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {topBiz.map(([id, s]) => {
                  const b = bizName.get(id);
                  return (
                    <tr key={id}>
                      <td className="py-2 font-semibold text-ink-800">
                        {b ? <Link href={`/business/${b.slug}`} className="hover:text-brand-600">{b.name}</Link> : <span className="text-ink-400">ספק שנמחק</span>}
                      </td>
                      <td className="text-center tabular-nums">{formatNumber(s.views)}</td>
                      <td className="text-center tabular-nums">{formatNumber(s.phone)}</td>
                      <td className="text-center tabular-nums">{formatNumber(s.wa)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <li className="rounded-lg border border-ink-200/70 bg-white p-4">
      <p className="text-xs font-semibold text-ink-500">{label}</p>
      <p className="mt-1 font-display text-2xl text-ink-900 tabular-nums">{formatNumber(value)}</p>
    </li>
  );
}

function Table({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  return (
    <section className="rounded-lg border border-ink-200/70 bg-white p-5">
      <h2 className="mb-3 text-base font-bold text-ink-900">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-ink-500">{empty}</p> : (
        <ol className="space-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-3">
              <span className="truncate text-ink-700">{k}</span>
              <span className="shrink-0 font-bold tabular-nums text-ink-900">{formatNumber(v)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
