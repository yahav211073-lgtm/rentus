/**
 * טווחי זמן לדשבורד הניהול. חישוב גבולות היום לפי אזור הזמן של ישראל —
 * חיתוך לפי UTC מזיז פעילות של 00:00–03:00 ליום הקודם.
 * טהור (בלי גישה למסד), ולכן בטוח גם לקליינט.
 */
export type RangeKey = "day" | "week" | "month" | "year" | "custom";
export const RANGE_LABEL: Record<RangeKey, string> = {
  day: "היום", week: "השבוע", month: "החודש", year: "השנה", custom: "טווח מותאם",
};
export type Granularity = "hour" | "day" | "month";
export type Range = {
  key: RangeKey; start: Date; end: Date; prevStart: Date; prevEnd: Date;
  gran: Granularity; buckets: number; from: string; to: string;
};

const TZ = "Asia/Jerusalem";
const DAY = 86_400_000;

function parts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => Number(f.find((p) => p.type === t)!.value);
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour"), mi: g("minute"), s: g("second") };
}
/** חצות בישראל של התאריך y-m-d, כ-Date אמיתי. */
export function jerusalemMidnight(y: number, m: number, d: number): Date {
  const guess = Date.UTC(y, m - 1, d);
  const p = parts(new Date(guess));
  const asLocal = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
  return new Date(guess - (asLocal - guess));
}
export function startOfDayIL(d: Date) { const p = parts(d); return jerusalemMidnight(p.y, p.m, p.d); }
export function ymd(d: Date) { const p = parts(d); return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`; }

function parseYmd(s: string | undefined) {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? jerusalemMidnight(+m[1], +m[2], +m[3]) : null;
}

export function resolveRange(key: string | undefined, from?: string, to?: string, now = new Date()): Range {
  const k: RangeKey = (["day", "week", "month", "year", "custom"] as const).find((x) => x === key) ?? "month";
  const today = startOfDayIL(now);
  const tomorrow = new Date(startOfDayIL(new Date(today.getTime() + DAY * 1.5)));
  let start = today, end = tomorrow, gran: Granularity = "day";

  if (k === "day") { gran = "hour"; }
  else if (k === "week") { start = startOfDayIL(new Date(today.getTime() - 6.5 * DAY)); }
  else if (k === "month") { start = startOfDayIL(new Date(today.getTime() - 29.5 * DAY)); }
  else if (k === "year") {
    const p = parts(now);
    const m0 = p.m - 11;
    const sy = p.y + Math.floor((m0 - 1) / 12), sm = (((m0 - 1) % 12) + 12) % 12 + 1;
    start = jerusalemMidnight(sy, sm, 1);
    end = p.m === 12 ? jerusalemMidnight(p.y + 1, 1, 1) : jerusalemMidnight(p.y, p.m + 1, 1);
    gran = "month";
  } else {
    const f = parseYmd(from), t = parseYmd(to);
    if (f && t && t >= f) {
      start = f; end = startOfDayIL(new Date(t.getTime() + DAY * 1.5));
      if ((end.getTime() - start.getTime()) / DAY > 400) start = startOfDayIL(new Date(end.getTime() - 400.5 * DAY));
      gran = (end.getTime() - start.getTime()) / DAY > 120 ? "month" : "day";
    }
  }

  const buckets = gran === "hour" ? 24 : gran === "day" ? Math.round((end.getTime() - start.getTime()) / DAY) : bucketIndex({ start, end, gran }, end.getTime() - 1) + 1;
  const len = end.getTime() - start.getTime();
  let prevStart = new Date(start.getTime() - len), prevEnd = start;
  if (gran === "month") { // השוואה לשנה/תקופה קודמת — אותו מספר חודשים אחורה
    const p = parts(start);
    const pm = p.m - buckets; const py = p.y + Math.floor((pm - 1) / 12);
    prevStart = jerusalemMidnight(py, ((((pm - 1) % 12) + 12) % 12) + 1, 1); prevEnd = start;
  }
  return { key: k, start, end, prevStart, prevEnd, gran, buckets, from: ymd(start), to: ymd(new Date(end.getTime() - DAY / 2)) };
}

/** אינדקס הדלי של זמן t בתוך טווח (או -1 אם מחוץ לו). */
export function bucketIndex(r: { start: Date; end: Date; gran: Granularity }, t: number): number {
  if (t < r.start.getTime() || t >= r.end.getTime()) return -1;
  if (r.gran === "hour") return Math.floor((t - r.start.getTime()) / 3_600_000);
  if (r.gran === "day") return Math.floor((t - r.start.getTime()) / DAY);
  const a = parts(r.start), b = parts(new Date(t));
  return (b.y - a.y) * 12 + (b.m - a.m);
}

const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
export function bucketLabel(r: { start: Date; gran: Granularity }, i: number): string {
  if (r.gran === "hour") return `${String(i).padStart(2, "0")}:00`;
  if (r.gran === "day") { const p = parts(new Date(r.start.getTime() + (i + 0.5) * DAY)); return `${p.d} ${MONTHS[p.m - 1]}`; }
  const a = parts(r.start); const m0 = a.m - 1 + i;
  return `${MONTHS[((m0 % 12) + 12) % 12]} ${String((a.y + Math.floor(m0 / 12)) % 100).padStart(2, "0")}`;
}
export function weekdayIL(t: number) { // 0=ראשון
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(new Date(t));
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd);
}
