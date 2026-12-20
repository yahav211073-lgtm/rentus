import Link from "next/link";
import {
  Activity, Building2, Clock, Eye, FileBarChart, Globe, Megaphone, MessageCircle, Phone, Plus, Search, Send, UserCheck, Wallet,
} from "lucide-react";
import type { getDashboard } from "@/lib/admin/dashboard";
import type { Range } from "@/lib/admin/range";
import { AreaChart, DONUT_COLORS, Donut, Gauge, PillBars } from "@/components/admin/charts";
import { RangeFilter } from "@/components/admin/RangeFilter";
import { Avatar, Card, Delta, EmptyState, MiniStat, PageHeader, PillLink, StatCard } from "@/components/admin/ui";
import { formatNumber, formatRelative } from "@/lib/utils";


const STATUS: Record<string, { label: string; cls: string }> = {
  published: { label: "פורסם", cls: "bg-[#DDEAFB] text-[#1D459C]" },
  pending: { label: "ממתין", cls: "bg-[#FBF0CC] text-[#7A5F12]" },
  rejected: { label: "נדחה", cls: "bg-[#FBE4E1] text-[#B4372B]" },
};

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

export function DashboardView({ d, range }: { d: DashboardData; range: Range }) {
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const { businesses: b } = d;
  const other = Math.max(0, b.total - b.published - b.pending);
  const pendingTotal = b.pending;

  return (
    <div className="space-y-4 pb-4">
      <PageHeader
        title="סקירה כללית"
        subtitle="כל הנעשה ב-Rentus, במקום אחד רגוע."
        actions={<>
          <Link href="/admin/businesses/new" className="adm-btn adm-btn-primary"><Plus className="h-4 w-4" aria-hidden="true" />הוספת חברה</Link>
          <Link href="/admin/leads" className="adm-btn adm-btn-outline"><Send className="h-4 w-4" aria-hidden="true" />פניות</Link>
        </>}
      />

      <RangeFilter active={range.key} from={range.from} to={range.to} />

      {d.meta.missingTable && (
        <p role="alert" className="adm-card border border-warning-500/40 p-4 text-sm text-warning-700">
          טבלת המדידה (site_analytics_events) לא קיימת במסד — מדדי התנועה יופיעו אחרי הרצת מיגרציה 0023.
        </p>
      )}
      {d.meta.truncated && (
        <p role="status" className="px-1 text-xs text-ink-400">הטווח גדול — נטענו האירועים הראשונים בלבד, והמספרים מוערכים כלפי מטה.</p>
      )}

      {/* ארבעת הכרטיסים הראשיים */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard primary index={0} label="מבקרים באתר" value={k.visitors.value} prev={k.visitors.prev} href="/admin/analytics" hint="אין נתוני מדידה" />
        <StatCard index={1} label="פניות לעסקים" value={k.leads.value} prev={k.leads.prev} href="/admin/leads" />
        <StatCard index={2} label="חברות פעילות" value={b.published} prev={null} href="/admin/businesses?status=published"
          hint={`${formatNumber(b.total)} רשומות בסך הכל`} />
        <StatCard index={3} label="הכנסות" prefix="₪" value={k.revenue.value} prev={k.revenue.prev} href="/admin/analytics" hint="עדיין אין תשלומים בטווח" />
      </div>

      {/* שורת מדדי המשך */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MiniStat index={0} icon={UserCheck} label="משתמשים פעילים" value={k.active.value} prev={k.active.prev} hint="אין נתוני מדידה" />
        <MiniStat index={1} icon={Eye} label="צפיות בעמודי חברות" value={k.views.value} prev={k.views.prev} hint="אין נתוני מדידה" />
        <MiniStat index={2} icon={Phone} label="הקלקות על טלפון" value={k.phone.value} prev={k.phone.prev} hint="אין נתוני מדידה" />
        <MiniStat index={3} icon={MessageCircle} label="הקלקות על WhatsApp" value={k.wa.value} prev={k.wa.prev} hint="אין נתוני מדידה" />
        <MiniStat index={4} icon={Globe} label="מעבר לאתרי החברות" value={k.web.value} prev={k.web.prev} hint="עדיין לא נמדד באתר" />
        <MiniStat index={5} icon={Search} label="חיפושים באתר" value={k.search.value} prev={k.search.prev} hint="אין נתוני מדידה" />
        <MiniStat index={6} icon={Building2} label="חברות חדשות" value={k.newBiz.value} prev={k.newBiz.prev} />
        <MiniStat index={7} icon={Megaphone} label="הקלקות על מודעות" value={k.adClicks.value} prev={k.adClicks.prev} hint={k.adClicks.hint} />
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        {/* גרף ראשי */}
        <Card title="מבקרים לאורך זמן" className="xl:col-span-2"
          action={<span className="flex items-center gap-3 text-[11px] text-ink-500"><i className="inline-block h-0.5 w-4 bg-brand-600" />תקופה נוכחית<i className="inline-block h-0 w-4 border-t-2 border-dashed border-ink-400" />קודמת</span>}>
          {d.meta.missingTable || d.series.every((s) => s.value === 0 && s.compare === 0) ? (
            <EmptyState icon={FileBarChart} title="אין עדיין נתוני תנועה בטווח">
              הנתונים נאספים רק מגולשים שאישרו עוגיות מדידה. ברגע שיהיו כניסות — הגרף יתמלא.
            </EmptyState>
          ) : (
            <AreaChart data={d.series} valueLabel="מבקרים" />
          )}
        </Card>

        {/* ממתין לטיפול — מקביל לכרטיס "Reminders" */}
        <Card title="ממתין לטיפול">
          <p className="text-[22px] font-bold leading-snug text-brand-700">
            {pendingTotal > 0 ? `${formatNumber(pendingTotal)} חברות מחכות לאישור` : "הכל מעודכן"}
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-400"><Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {pendingTotal > 0 ? "בקשות הצטרפות חדשות" : "אין בקשות פתוחות"}</p>
          <div className="mt-6 grid gap-2 text-[13px]">
            <QueueRow href="/admin/leads?status=new" label="פניות חדשות" />
            <QueueRow href="/admin/reviews" label="ביקורות עסקים" />
            <QueueRow href="/admin/testimonials" label="ביקורות על האתר" />
          </div>
          <Link href="/admin/businesses?status=pending" className="adm-btn adm-btn-primary mt-5 w-full">לאישור חברות</Link>
        </Card>

        {/* חברות חדשות — מקביל ל"Project" */}
        <Card title="חברות אחרונות" action={<PillLink href="/admin/businesses/new" icon={Plus}>חדשה</PillLink>}>
          {d.recentBiz.length === 0 ? (
            <EmptyState icon={Building2} title="עדיין אין חברות">הוסיפו את החברה הראשונה.</EmptyState>
          ) : (
            <ul className="space-y-3.5">
              {d.recentBiz.map((x, i) => {
                const st = STATUS[x.status] ?? { label: x.status, cls: "bg-ink-100 text-ink-600" };
                return (
                  <li key={x.id}>
                    <Link href={`/admin/businesses/${x.id}`} className="group flex items-center gap-3">
                      <Avatar name={x.name} i={i} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink-900 group-hover:text-brand-700">{x.name}</span>
                        <span className="block text-[11px] text-ink-400">{formatRelative(x.created_at)}</span>
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${st.cls}`}>{st.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* עמודות גלולה */}
        <Card title="פעילות לפי יום בשבוע" className="xl:col-span-2">
          {d.weekdays.every((w) => w.value === 0) ? (
            <EmptyState icon={Activity} title="אין עדיין פעילות בטווח">פניות והקלקות על טלפון/WhatsApp יופיעו כאן לפי יום בשבוע.</EmptyState>
          ) : <PillBars data={d.weekdays} />}
        </Card>

        {/* גאוג' — מקביל ל"Project Progress" */}
        <Card title="סטטוס החברות">
          <Gauge percent={b.total ? Math.round((b.published / b.total) * 100) : 0} caption="חברות מפורסמות"
            segments={[
              { label: "פורסמו", value: b.published, color: DONUT_COLORS[0] },
              { label: "ממתינות", value: b.pending, color: "#112450" },
              { label: "אחר", value: other, color: "#C9CFCF" },
            ]} />
        </Card>

        {/* כרטיס כהה — מקביל ל"Time Tracker" */}
        <Card dark title="" className="flex flex-col justify-between">
          <p className="text-sm font-medium text-white/80">הכנסות בטווח</p>
          <p className="my-3 text-[40px] font-bold leading-none tabular-nums" dir="ltr" style={{ textAlign: "start" }}>
            {k.revenue.value == null ? <span className="text-2xl font-semibold text-white/50">אין תשלומים</span> : `₪${formatNumber(k.revenue.value)}`}
          </p>
          <div className="space-y-3">
            <Delta cur={k.revenue.value} prev={k.revenue.prev} dark />
            <div className="flex items-center gap-2 text-xs text-white/60"><Wallet className="h-4 w-4" aria-hidden="true" />
              <span>{formatNumber(b.users)} משתמשים רשומים</span></div>
          </div>
        </Card>

        <Card title="חברות מובילות (צפיות)" className="xl:col-span-2">
          {d.topBusinesses.length === 0 ? (
            <EmptyState icon={Eye} title="אין עדיין צפיות בעמודי חברות" />
          ) : (
            <ol className="space-y-3">
              {d.topBusinesses.map((x, i) => (
                <li key={i} className="flex items-center gap-3">
                  <Avatar name={x.name} i={i} />
                  <span className="min-w-0 flex-1">
                    {x.slug ? <Link href={`/business/${x.slug}`} className="block truncate text-[13px] font-semibold text-ink-900 hover:text-brand-700">{x.name}</Link>
                      : <span className="block truncate text-[13px] text-ink-400">{x.name}</span>}
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(x.views / d.topBusinesses[0].views) * 100}%` }} />
                    </span>
                  </span>
                  <b className="text-sm tabular-nums text-ink-900">{formatNumber(x.views)}</b>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="קטגוריות פופולריות (חיפושים)">
          {d.categories.length === 0 ? <EmptyState icon={Search} title="אין עדיין חיפושים לפי קטגוריה" />
            : <Donut items={d.categories} centerValue={formatNumber(d.categories.reduce((s, c) => s + c.value, 0))} centerLabel="חיפושים" />}
        </Card>

        <Card title="מקורות תנועה">
          {d.sources.length === 0 ? <EmptyState icon={Globe} title="אין עדיין נתוני מקורות" />
            : <Donut items={d.sources} centerValue={formatNumber(d.sources.reduce((s, c) => s + c.value, 0))} centerLabel="כניסות" />}
        </Card>

        <Card title="חיפושים מובילים" className="xl:col-span-2">
          {d.queries.length === 0 ? <EmptyState icon={Search} title="אין עדיין חיפושים בטווח" /> : (
            <ol className="space-y-2.5 text-[13px]">
              {d.queries.map((q, i) => (
                <li key={q.label} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">{i + 1}</span>
                    <span className="truncate text-ink-700">{q.label}</span></span>
                  <b className="tabular-nums text-ink-900">{formatNumber(q.value)}</b>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="פניות אחרונות" className="xl:col-span-2" action={<PillLink href="/admin/leads">לכולן</PillLink>}>
          {d.recentLeads.length === 0 ? <EmptyState icon={MessageCircle} title="עדיין לא התקבלו פניות" /> : (
            <ul className="space-y-3">
              {d.recentLeads.map((l, i) => (
                <li key={l.id} className="flex items-center gap-3">
                  <Avatar name={l.name ?? "ל"} i={i} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink-900">{l.name ?? "ללא שם"}</span>
                    <span className="block truncate text-[11px] text-ink-400">{l.business?.name ?? "פנייה כללית"} · {formatRelative(l.created_at)}</span>
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${l.status === "new" ? "bg-[#FBF0CC] text-[#7A5F12]" : "bg-[#DDEAFB] text-[#1D459C]"}`}>{l.status === "new" ? "חדשה" : "טופלה"}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="ביצועי מודעות" className="xl:col-span-4" action={<PillLink href="/admin/ads">ניהול</PillLink>}>
          {d.ads.impressions + d.ads.clicks === 0 ? <EmptyState icon={Megaphone} title="אין עדיין חשיפות או הקלקות על מודעות בטווח" /> : (
            <div className="grid grid-cols-3 gap-3 text-center">
              <AdStat label="חשיפות" value={formatNumber(d.ads.impressions)} />
              <AdStat label="הקלקות" value={formatNumber(d.ads.clicks)} />
              <AdStat label="CTR" value={d.ads.impressions ? `${((d.ads.clicks / d.ads.impressions) * 100).toFixed(1)}%` : "—"} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function AdStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-ink-50 p-4"><p className="text-2xl font-bold tabular-nums text-ink-900" dir="ltr">{value}</p><p className="mt-1 text-xs text-ink-500">{label}</p></div>;
}
function QueueRow({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="flex min-h-9 items-center justify-between rounded-xl px-3 text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900">{label}<span aria-hidden="true">←</span></Link>;
}
