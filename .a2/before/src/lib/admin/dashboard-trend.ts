import type { DashboardDay, DashboardRange } from "./dashboard";
import type { OverviewRange } from "./dashboard-range";
import { metricSeries } from "./dashboard-metrics";
import { can, type Role } from "./permissions";

export type TrendMetric = "revenue" | "profit" | "orders";
export type TrendSeries = {
  metric: TrendMetric;
  values: (number | null)[];
  total: number | null;
  best: number | null;
};

export function previousQuery(range: OverviewRange): DashboardRange {
  return { from: range.previousStart + "T00:00:00+03:00", to: range.query.from };
}

// D1 emits a row for every EAT day, even for a zero. Match by calendar date
// before overlaying by index so a missing or duplicate day cannot shift a line.
export function alignDays(rows: DashboardDay[] | null, start: string, days: number) {
  if (!rows || rows.length !== days) return null;
  const byDay = new Map(rows.map(row => [row.day, row]));
  const first = Date.parse(start);
  const result: DashboardDay[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(first + i * 86_400_000).toISOString().slice(0, 10);
    const row = byDay.get(day);
    if (!row) return null;
    result.push(row);
  }
  return result;
}

// Only send the series the signed-in role may inspect to the interactive chart.
export function trendSeries(rows: DashboardDay[], role: Role): TrendSeries[] {
  const metrics: TrendMetric[] = can(role, "analytics.view") ? ["revenue", "profit", "orders"] : ["orders"];
  return metrics.flatMap(metric => {
    const values = metricSeries(metric, rows, null);
    if (!values) return [];
    let total = 0;
    let peak = -Infinity;
    let best: number | null = null;
    let missingCost = false;
    for (const [index, value] of values.entries()) {
      if (value == null) {
        missingCost = true;
        continue;
      }
      total += value;
      // A quiet day should never win over an actual day of trading at a loss.
      if (value === 0 && (metric !== "profit" || !rows[index].product_sales)) continue;
      if (value > peak) {
        peak = value;
        best = index;
      }
    }
    return [{ metric, values, total: missingCost && best === null ? null : total, best }];
  });
}

export function formatStageTime(seconds: number | null, units: { minutes: string; hours: string }) {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return `<1 ${units.minutes}`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `~${minutes} ${units.minutes}` : `~${Math.round(seconds / 360) / 10} ${units.hours}`;
}
