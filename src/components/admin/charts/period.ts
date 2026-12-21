import type { DashboardDay } from "@/lib/admin/dashboard";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import { alignDays, trendSeries, type TrendMetric, type TrendSeries } from "@/lib/admin/dashboard-trend";
import type { Role } from "@/lib/admin/permissions";
import type { Locale } from "@/lib/i18n";

// Structurally compatible with TrendPanel's PeriodSeries. Run this adapter on
// the server before passing anything to a client, including the ruler history.
export type ChartPeriod = { dates: string[]; series: TrendSeries[] };
export function chartPeriod(rows: DashboardDay[] | null, range: Pick<OverviewRange, "start" | "days">,
  role: Role): ChartPeriod | null {
  if (range.days < 1 || !Number.isFinite(Date.parse(range.start))) return null;
  const aligned = alignDays(rows, range.start, range.days);
  if (!aligned) return null;
  const series = trendSeries(aligned, role);
  return series.length ? { dates: aligned.map(row => row.day), series } : null;
}

export type DayChartProps = {
  current: ChartPeriod | null;
  /** Omit when comparison is off. null means the comparison request failed. */
  previous?: ChartPeriod | null;
  metric: TrendMetric;
  today: string;
  locale: Locale;
  selectedDay?: string;
  onDayChange?: (day: string) => void;
  retryHref?: string;
};

export function seriesFor(period: ChartPeriod | null | undefined, metric: TrendMetric) {
  const series = period?.series.find(item => item.metric === metric);
  return series && period?.dates.length && series.values.length === period.dates.length
    && series.values.every(n => Number.isFinite(n) || (metric === "profit" && n === null))
    ? { dates: period.dates, values: series.values } : null;
}

export function pairedSeries({ current, previous, metric }: Pick<DayChartProps, "current" | "previous" | "metric">) {
  const now = seriesFor(current, metric);
  if (!now) return null;
  const before = seriesFor(previous, metric);
  // Reject a stale previous response, even if it has the same number of days.
  const prior = before && before.dates.length === now.dates.length
    && Date.parse(now.dates[0]) - Date.parse(before.dates[before.dates.length - 1]) === 86_400_000
    ? before : null;
  return { now, prior };
}

export function dayText(locale: Locale, full = false) {
  const calendar = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    day: "numeric", month: "short", year: full ? "numeric" : undefined, timeZone: "UTC",
  });
  return (day: string) => calendar.format(new Date(day));
}
