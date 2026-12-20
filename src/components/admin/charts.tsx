"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn, formatNumber } from "@/lib/utils";

/**
 * גרפי הניהול — SVG מותאם ללא ספריית גרפים, בסגנון הרפרנס:
 *  · AreaChart  — קו כחול מלא + מילוי גרדיאנט בהיר + קו מקווקו להשוואה,
 *                 קו-מצביע אנכי מקווקו ונקודת טבעת בריחוף (Analytics ברפרנס).
 *  · PillBars   — עמודות גלולה: פעילה בכחול/נייבי, לא-פעילה מקווקוות.
 *  · Gauge      — חצי עיגול (42% ברפרנס).
 *  · Donut      — טבעת רב-צבעית (ברפרנס: 3,553h).
 * הגרפים מוצגים LTR גם בממשק RTL — ציר זמן שמתקדם ימינה קריא יותר בעברית
 * לכל מי שמכיר דשבורדים; התוויות והטולטיפ בעברית.
 */

export type Point = { label: string; value: number; compare?: number };

const BLUE = "#1D459C";
const BLUE_MID = "#5D8DE6";
const NAVY_DEEP = "#112450";

/** עקומה רציפה (Catmull-Rom → Bézier) כדי להימנע מזוויות חדות. */
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const t = 0.16;
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

export function AreaChart({
  data, valueLabel = "ערך", compareLabel = "תקופה קודמת", height = 260, className,
}: { data: Point[]; valueLabel?: string; compareLabel?: string; height?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const H = height, PL = 34, PR = 12, PT = 16, PB = 28;
  const max = niceMax(Math.max(1, ...data.flatMap((d) => [d.value, d.compare ?? 0])));
  const x = (i: number) => PL + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - PL - PR));
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);

  const main = useMemo(() => data.map((d, i) => [x(i), y(d.value)] as [number, number]), [data, max, H]); // eslint-disable-line react-hooks/exhaustive-deps
  const cmp = useMemo(
    () => (data.some((d) => d.compare != null) ? data.map((d, i) => [x(i), y(d.compare ?? 0)] as [number, number]) : null),
    [data, max, H], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const line = smoothPath(main);
  const area = main.length > 1 ? `${line} L${main[main.length - 1][0]},${H - PB} L${main[0][0]},${H - PB} Z` : "";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));
  const nTicks = W < 420 ? 3 : 5;
  const xTickIdx = data.length <= nTicks ? data.map((_, i) => i)
    : Array.from({ length: nTicks }, (_, k) => Math.round((k / (nTicks - 1)) * (data.length - 1)));

  function onMove(e: React.PointerEvent) {
    const r = wrap.current?.getBoundingClientRect();
    if (!r || data.length === 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PL) / (W - PL - PR)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  }

  const h = hover != null ? data[hover] : null;
  const hx = hover != null ? x(hover) : 0;

  return (
    <div ref={wrap} dir="ltr" className={cn("relative select-none", className)} style={{ touchAction: "pan-y" }}
      onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img"
        aria-label={`גרף ${valueLabel} לאורך זמן`}>
        <defs>
          <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BLUE_MID} stopOpacity=".45" />
            <stop offset="100%" stopColor={BLUE_MID} stopOpacity=".02" />
          </linearGradient>
          <clipPath id={`c${uid}`}>
            <rect x="0" y="0" height={H} width={W} className="adm-reveal" />
          </clipPath>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#E0E4E4" strokeWidth="1" />
            <text x={PL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#8A9393">{formatNumber(t)}</text>
          </g>
        ))}
        {xTickIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
            fontSize="11" fill="#8A9393">{data[i]?.label}</text>
        ))}
        <g clipPath={`url(#c${uid})`}>
          {area && <path d={area} fill={`url(#g${uid})`} />}
          {cmp && <path d={smoothPath(cmp)} fill="none" stroke="#8A9393" strokeWidth="1.5" strokeDasharray="4 4" strokeLinecap="round" />}
          <path d={line} fill="none" stroke={BLUE} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
        </g>
        {h && (
          <g>
            <line x1={hx} x2={hx} y1={PT} y2={H - PB} stroke="#333C3C" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={hx} cy={y(h.value)} r="5" fill="#fff" stroke={BLUE} strokeWidth="2.25" />
          </g>
        )}
        {data.length === 1 && <circle cx={x(0)} cy={y(data[0].value)} r="4" fill={BLUE} />}
      </svg>
      {h && (
        <div role="status"
          className="pointer-events-none absolute top-2 z-10 min-w-32 rounded-2xl bg-white px-3.5 py-2.5 text-xs shadow-[0_12px_32px_-8px_rgb(16_24_40/.25)]"
          style={{ left: `${(hx / W) * 100}%`, transform: `translateX(${hx / W > 0.6 ? "-108%" : "8%"})` }} dir="rtl">
          <p className="mb-1 font-semibold text-ink-900">{h.label}</p>
          <p className="flex items-center gap-1.5 text-ink-600">
            <span className="h-2 w-2 rounded-full" style={{ background: BLUE }} />
            {valueLabel}: <b className="text-ink-900">{formatNumber(h.value)}</b>
          </p>
          {h.compare != null && (
            <p className="mt-0.5 flex items-center gap-1.5 text-ink-600">
              <span className="h-2 w-2 rounded-full bg-ink-400" />
              {compareLabel}: <b className="text-ink-900">{formatNumber(h.compare)}</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** עמודות גלולה — הפעילה בחוזק (כחול/בינוני/נייבי), השאר מקווקוות. */
export function PillBars({
  data, unit = "", height = 170,
}: { data: { label: string; value: number }[]; unit?: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  const palette = [BLUE, BLUE_MID, NAVY_DEEP];
  const rank = [...data.keys()].sort((a, b) => data[b].value - data[a].value);

  return (
    <div dir="ltr" className="flex items-end justify-between gap-2 sm:gap-3" style={{ height: height + 28 }}>
      {data.map((d, i) => {
        const active = d.value > 0 && rank.indexOf(i) < 3;
        const hPx = Math.max(36, (d.value / max) * height);
        const color = active ? palette[Math.min(rank.indexOf(i), 2)] : undefined;
        const showTip = hover === i || (hover == null && i === top && d.value > 0);
        return (
          <div key={d.label + i} className="flex min-w-0 flex-1 flex-col items-center gap-2"
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <div className="relative flex w-full items-end justify-center" style={{ height }}>
              {showTip && (
                <span className="absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-800 shadow-md" dir="rtl"
                  style={{ bottom: hPx + 6, top: "auto", transform: "none" }}>
                  {formatNumber(d.value)}{unit}
                </span>
              )}
              <div
                className={cn("adm-pillbar w-full max-w-[56px] rounded-full transition-[height,transform,filter] duration-500 ease-out", !active && "adm-hatch",
                  hover === i && "scale-[1.03] brightness-110")}
                style={{ height: hPx, background: color, transitionDelay: `${i * 40}ms` }}
              />
            </div>
            <span className="text-[11px] font-medium text-ink-400">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/** גאוג' חצי עיגול (Project Progress ברפרנס). */
export function Gauge({
  percent, caption, segments,
}: { percent: number; caption: string; segments?: { label: string; value: number; color: string }[] }) {
  const R = 78, C = Math.PI * R;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="flex flex-col items-center" dir="ltr">
      <div className="relative">
        <svg viewBox="0 0 200 110" className="w-full max-w-[250px]" role="img" aria-label={`${p}% ${caption}`}>
          <path d="M22,100 A78,78 0 0 1 178,100" fill="none" stroke="url(#hatchg)" strokeWidth="26" strokeLinecap="round" />
          <defs>
            <pattern id="hatchg" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="5" height="5" fill="#E4E7E7" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#8A9393" strokeWidth="1.3" />
            </pattern>
          </defs>
          {segments ? (() => {
            const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
            let off = 0;
            return segments.filter((s) => s.value > 0).map((s) => {
              const len = (s.value / total) * C;
              const el = <path key={s.label} d="M22,100 A78,78 0 0 1 178,100" fill="none" stroke={s.color} strokeWidth="26"
                strokeDasharray={`${Math.max(0, len - 3)} ${C}`} strokeDashoffset={-off} strokeLinecap="butt" className="adm-dash" />;
              off += len;
              return el;
            });
          })() : (
            <path d="M22,100 A78,78 0 0 1 178,100" fill="none" stroke={BLUE} strokeWidth="26" strokeLinecap="round"
              strokeDasharray={`${(p / 100) * C} ${C}`} className="adm-dash" />
          )}
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="font-display text-4xl font-bold leading-none text-ink-900">{p}%</p>
          <p className="mt-1 text-[11px] text-ink-400">{caption}</p>
        </div>
      </div>
      {segments && (
        <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-ink-500" dir="rtl">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const DONUT_COLORS = [BLUE, "#E0B341", BLUE_MID, NAVY_DEEP, "#8A9393"];

/** טבעת רב-צבעית עם סך במרכז (Throughput project ברפרנס). */
export function Donut({
  items, centerValue, centerLabel,
}: { items: { label: string; value: number }[]; centerValue: string; centerLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = Math.max(1, items.reduce((s, i) => s + i.value, 0));
  const R = 56, C = 2 * Math.PI * R;
  const offsets = items.map((_, i) => items.slice(0, i).reduce((s, x) => s + (x.value / total) * C, 0));
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-40 w-40 shrink-0" dir="ltr">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={R} fill="none" stroke="#E4E7E7" strokeWidth="18" />
          {items.map((it, i) => {
            const len = (it.value / total) * C;
            const el = (
              <circle key={it.label} cx="70" cy="70" r={R} fill="none" stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth={hover === i ? 21 : 18} strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-offsets[i]}
                className="adm-dash cursor-pointer transition-[stroke-width] duration-200"
                onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} />
            );
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-xl font-bold leading-tight text-ink-900">
              {hover != null ? formatNumber(items[hover].value) : centerValue}
            </p>
            <p className="max-w-[80px] truncate text-[10px] text-ink-400">{hover != null ? items[hover].label : centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2 text-sm">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center justify-between gap-3"
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <span className="flex min-w-0 items-center gap-2 text-ink-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className="truncate">{it.label}</span>
            </span>
            <b className="tabular-nums text-ink-900">{formatNumber(it.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
