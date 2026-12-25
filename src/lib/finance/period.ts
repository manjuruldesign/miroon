// Reporting periods in Bangladesh time. Dates are plain YYYY-MM-DD strings.

export type PeriodKey =
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "this_year"
  | "fiscal_year"
  | "last_30"
  | "custom";

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this_week", label: "This week" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Previous month" },
  { value: "last_30", label: "Last 30 days" },
  { value: "this_quarter", label: "This quarter" },
  { value: "this_year", label: "This year" },
  { value: "fiscal_year", label: "This fiscal year" },
  { value: "custom", label: "Custom range" },
];

export interface Period {
  key: PeriodKey;
  from: string;
  to: string;
  label: string;
  prevFrom: string;
  prevTo: string;
  prevLabel: string;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, day: number) => new Date(Date.UTC(y, m, day));
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000);

/** Today's date in Dhaka. */
export function dhakaToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
}

const isYmd = (v: string | undefined | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function fmtDate(s: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

function rangeLabel(from: string, to: string) {
  return from === to ? fmtDate(from) : `${fmtDate(from, { day: "numeric", month: "short" })} – ${fmtDate(to)}`;
}

export function resolvePeriod(
  params: { period?: string; from?: string; to?: string },
  fiscalStartMonth = 7,
  fallback: PeriodKey = "this_month"
): Period {
  const today = dhakaToday();
  const [y, m, d] = today.split("-").map(Number);
  let key = (PERIOD_OPTIONS.some((o) => o.value === params.period) ? params.period : fallback) as PeriodKey;
  let from = today;
  let to = today;
  let prevFrom: string;
  let prevTo: string;

  switch (key) {
    case "yesterday":
      from = to = addDays(today, -1);
      break;
    case "this_week": {
      // Week starts Saturday in Bangladesh.
      const dow = utc(y, m - 1, d).getUTCDay();
      from = addDays(today, -((dow + 1) % 7));
      break;
    }
    case "this_month":
      from = ymd(utc(y, m - 1, 1));
      break;
    case "last_month":
      from = ymd(utc(y, m - 2, 1));
      to = ymd(utc(y, m - 1, 0));
      break;
    case "last_30":
      from = addDays(today, -29);
      break;
    case "this_quarter":
      from = ymd(utc(y, Math.floor((m - 1) / 3) * 3, 1));
      break;
    case "this_year":
      from = ymd(utc(y, 0, 1));
      break;
    case "fiscal_year": {
      const startYear = m >= fiscalStartMonth ? y : y - 1;
      from = ymd(utc(startYear, fiscalStartMonth - 1, 1));
      break;
    }
    case "custom":
      if (isYmd(params.from) && isYmd(params.to) && params.from <= params.to) {
        from = params.from;
        to = params.to;
      } else {
        key = fallback;
        from = ymd(utc(y, m - 1, 1));
      }
      break;
    default:
      break;
  }

  // Previous comparable period: same calendar unit for months, otherwise the same number of days just before.
  if (key === "this_month" || key === "last_month") {
    const f = new Date(`${from}T00:00:00Z`);
    prevFrom = ymd(utc(f.getUTCFullYear(), f.getUTCMonth() - 1, 1));
    const span = daysBetween(from, to);
    const prevMonthEnd = ymd(utc(f.getUTCFullYear(), f.getUTCMonth(), 0));
    prevTo = key === "last_month" ? prevMonthEnd : [addDays(prevFrom, span), prevMonthEnd].sort()[0];
  } else {
    const span = daysBetween(from, to);
    prevTo = addDays(from, -1);
    prevFrom = addDays(prevTo, -span);
  }

  const label = PERIOD_OPTIONS.find((o) => o.value === key)?.label ?? "";
  return {
    key,
    from,
    to,
    label: key === "custom" ? rangeLabel(from, to) : `${label} · ${rangeLabel(from, to)}`,
    prevFrom,
    prevTo,
    prevLabel: rangeLabel(prevFrom, prevTo),
  };
}

export type Granularity = "day" | "week" | "month" | "year";

export function defaultGranularity(from: string, to: string): Granularity {
  const span = daysBetween(from, to);
  if (span <= 31) return "day";
  if (span <= 120) return "week";
  if (span <= 800) return "month";
  return "year";
}

/** Bucket key and label for a date at the given granularity. */
export function bucketOf(date: string, g: Granularity): { key: string; label: string } {
  if (g === "day") return { key: date, label: fmtDate(date, { day: "numeric", month: "short" }) };
  if (g === "month") return { key: date.slice(0, 7), label: fmtDate(`${date.slice(0, 7)}-01`, { month: "short", year: "2-digit" }) };
  if (g === "year") return { key: date.slice(0, 4), label: date.slice(0, 4) };
  const dt = new Date(`${date}T00:00:00Z`);
  const start = addDays(date, -((dt.getUTCDay() + 1) % 7));
  return { key: start, label: `Wk ${fmtDate(start, { day: "numeric", month: "short" })}` };
}

/** All bucket keys between two dates, in order. */
export function bucketsBetween(from: string, to: string, g: Granularity) {
  const out: { key: string; label: string }[] = [];
  const seen = new Set<string>();
  for (let cur = from; cur <= to; cur = addDays(cur, 1)) {
    const b = bucketOf(cur, g);
    if (!seen.has(b.key)) {
      seen.add(b.key);
      out.push(b);
    }
  }
  return out;
}

export { addDays };
