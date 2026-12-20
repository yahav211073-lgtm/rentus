import Link from "next/link";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

/** אבני הבניין של הניהול — לפי כרטיסי הרפרנס. */

export function Card({ title, action, children, className, as: As = "section", dark }: {
  title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; as?: "section" | "div"; dark?: boolean;
}) {
  return (
    <As className={cn(dark ? "adm-card-night" : "adm-card", "p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </As>
  );
}

export function PillLink({ href, children, icon: Icon }: { href: string; children: React.ReactNode; icon?: LucideIcon }) {
  return (
    <Link href={href} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border-[1.5px] border-ink-800 px-3.5 text-xs font-semibold text-ink-900 transition-colors hover:bg-white">
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}{children}
    </Link>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1">
      <div className="min-w-0">
        <h1 className="text-[28px] font-bold leading-tight text-ink-900 sm:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-ink-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function pct(cur: number | null, prev: number | null): number | null {
  if (cur == null || prev == null) return null;
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / prev) * 100);
}

export function Delta({ cur, prev, inverse, dark }: { cur: number | null; prev: number | null; inverse?: boolean; dark?: boolean }) {
  const d = pct(cur, prev);
  if (d == null) {
    return <span className={cn("text-[11px]", dark ? "text-white/60" : "text-ink-400")}>{cur == null ? "אין נתונים" : "חדש בתקופה זו"}</span>;
  }
  const up = d > 0, flat = d === 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const bad = inverse ? up : !up && !flat;
  return (
    <span className="flex items-center gap-1.5 text-[11px]">
      <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-bold tabular-nums",
        dark ? "bg-white/15 text-white" : bad ? "bg-[#FBE4E1] text-[#B4372B]" : "bg-brand-50 text-brand-700")} dir="ltr">
        <Icon className="h-3 w-3" aria-hidden="true" />{flat ? "0%" : `${Math.abs(d)}%`}
      </span>
      <span className={dark ? "text-white/60" : "text-ink-400"}>מהתקופה הקודמת</span>
    </span>
  );
}

/** כרטיס מדד — הראשון בנייבי עם עיגול חץ לבן, כמו "Total Projects". */
export function StatCard({ label, value, prev, href, primary, hint, suffix, prefix, inverse, index = 0 }: {
  label: string; value: number | null; prev: number | null; href?: string; primary?: boolean; hint?: string;
  suffix?: string; prefix?: string; inverse?: boolean; index?: number;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-[13px] font-medium", primary ? "text-white/85" : "text-ink-600")}>{label}</p>
        <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform group-hover:-translate-y-0.5 group-hover:-translate-x-0.5",
          primary ? "bg-white text-brand-900" : "border-[1.5px] border-ink-700 text-ink-800")}>
          <ArrowUpRight className="h-4 w-4 -scale-x-100" aria-hidden="true" />
        </span>
      </div>
      <p className={cn("mt-3 text-[30px] font-bold leading-none tabular-nums sm:text-[40px]", primary ? "text-white" : "text-ink-900")} dir="ltr" style={{ textAlign: "start" }}>
        {value == null ? <span className={cn("text-2xl font-semibold", primary ? "text-white/60" : "text-ink-300")}>—</span> : <>{prefix}{formatNumber(value)}{suffix}</>}
      </p>
      <div className="mt-3 min-h-5">
        {hint && value == null ? <span className={cn("text-[11px]", primary ? "text-white/60" : "text-ink-400")}>{hint}</span> : <Delta cur={value} prev={prev} inverse={inverse} dark={primary} />}
      </div>
    </>
  );
  const cls = cn("group block p-4 transition sm:p-5-all duration-300 hover:-translate-y-0.5 adm-enter", primary ? "adm-card-navy" : "adm-card hover:shadow-md");
  const style = { animationDelay: `${index * 60}ms` };
  return href ? <Link href={href} className={cls} style={style}>{body}</Link> : <div className={cls} style={style}>{body}</div>;
}

export function MiniStat({ label, value, prev, hint, icon: Icon, index = 0 }: {
  label: string; value: number | null; prev: number | null; hint?: string; icon: LucideIcon; index?: number;
}) {
  return (
    <div className="adm-card adm-enter flex flex-col items-start gap-2.5 p-4 sm:flex-row sm:items-center sm:gap-3.5" style={{ animationDelay: `${index * 40}ms` }}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="truncate text-[12px] text-ink-500">{label}</p>
        <p className="text-[22px] font-bold leading-tight tabular-nums text-ink-900" dir="ltr" style={{ textAlign: "start" }}>
          {value == null ? <span className="text-lg text-ink-300">—</span> : formatNumber(value)}
        </p>
        {value == null ? (hint && <p className="text-[10.5px] text-ink-400">{hint}</p>) : <Delta cur={value} prev={prev} />}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-dashed border-ink-300 text-ink-400"><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <p className="text-sm font-semibold text-ink-700">{title}</p>
      {children && <p className="max-w-xs text-xs leading-relaxed text-ink-400">{children}</p>}
      {action}
    </div>
  );
}

export const AVATAR_TINTS = [["#F7DAD3", "#8A4B3A"], ["#D6EEDD", "#2E6B45"], ["#DAD9F5", "#4A4A9A"], ["#F5E6BC", "#7A5F12"]];
export function Avatar({ name, i = 0 }: { name: string; i?: number }) {
  const [bg, fg] = AVATAR_TINTS[i % AVATAR_TINTS.length];
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[11px] font-bold" style={{ background: bg, color: fg }}>{name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("")}</span>;
}
