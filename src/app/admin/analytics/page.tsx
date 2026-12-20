import Link from "next/link";
import { BarChart3, FileBarChart, Search } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDashboard } from "@/lib/admin/dashboard";
import { resolveRange } from "@/lib/admin/range";
import { AreaChart, Donut, PillBars } from "@/components/admin/charts";
import { RangeFilter } from "@/components/admin/RangeFilter";
import { Card, EmptyState, MiniStat, PageHeader } from "@/components/admin/ui";
import { Eye, Globe, MessageCircle, Phone, UserCheck } from "lucide-react";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "אנליטיקה", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * אנליטיקה — נתוני site_analytics_events (מיגרציה 0023), רק מגולשים
 * שאישרו עוגיות מדידה: תת-קבוצה של התנועה האמיתית, וכך מצוין בעמוד.
 */
export default async function AdminAnalyticsPage({
  searchParams,
}: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const range = resolveRange(sp.range, sp.from, sp.to);
  const sb = await createSupabaseServerClient();
  if (!sb) return null;
  const d = await getDashboard(sb, range);
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const empty = d.series.every((s) => s.value === 0 && s.compare === 0);

  return (
    <div className="space-y-4 pb-4">
      <PageHeader title="אנליטיקה" subtitle="נאסף רק מגולשים שאישרו עוגיות מדידה, ללא פרטים אישיים. המספרים הם תת-קבוצה של התנועה בפועל." />
      <RangeFilter active={range.key} from={range.from} to={range.to} />
      {d.meta.missingTable && (
        <p role="alert" className="adm-card border border-warning-500/40 p-4 text-sm text-warning-700">
          טבלת המדידה עדיין לא קיימת במסד. יש להריץ את supabase/migrations/0023_site_analytics_events.sql.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <MiniStat icon={UserCheck} label="מבקרים" value={k.visitors.value} prev={k.visitors.prev} hint="אין נתונים" />
        <MiniStat icon={Eye} label="צפיות בחברות" value={k.views.value} prev={k.views.prev} hint="אין נתונים" />
        <MiniStat icon={Phone} label="הקלקות טלפון" value={k.phone.value} prev={k.phone.prev} hint="אין נתונים" />
        <MiniStat icon={MessageCircle} label="הקלקות WhatsApp" value={k.wa.value} prev={k.wa.prev} hint="אין נתונים" />
        <MiniStat icon={Globe} label="חיפושים" value={k.search.value} prev={k.search.prev} hint="אין נתונים" />
      </div>
      <Card title="מבקרים לאורך זמן">
        {empty ? <EmptyState icon={FileBarChart} title="אין עדיין נתוני תנועה בטווח" /> : <AreaChart data={d.series} valueLabel="מבקרים" height={300} />}
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="מקורות תנועה">
          {d.sources.length ? <Donut items={d.sources} centerValue={formatNumber(d.sources.reduce((s, c) => s + c.value, 0))} centerLabel="כניסות" /> : <EmptyState icon={Globe} title="אין נתונים" />}
        </Card>
        <Card title="קטגוריות פופולריות">
          {d.categories.length ? <Donut items={d.categories} centerValue={formatNumber(d.categories.reduce((s, c) => s + c.value, 0))} centerLabel="חיפושים" /> : <EmptyState icon={Search} title="אין נתונים" />}
        </Card>
        <Card title="פעילות לפי יום">
          {d.weekdays.every((w) => w.value === 0) ? <EmptyState icon={BarChart3} title="אין נתונים" /> : <PillBars data={d.weekdays} height={130} />}
        </Card>
      </div>
      <Card title="חברות — צפיות">
        {d.topBusinesses.length === 0 ? <EmptyState icon={Eye} title="אין עדיין צפיות בטווח" /> : (
          <ul className="divide-y divide-ink-100 text-sm">
            {d.topBusinesses.map((b, i) => (
              <li key={i} className="flex items-center justify-between py-2.5">
                {b.slug ? <Link href={`/business/${b.slug}`} className="font-semibold hover:text-brand-700">{b.name}</Link> : <span className="text-ink-400">{b.name}</span>}
                <b className="tabular-nums">{formatNumber(b.views)}</b>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
