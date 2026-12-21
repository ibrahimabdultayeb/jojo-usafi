import type { DashboardPeriod } from "@/lib/admin/dashboard";
import type { coverage, Traffic } from "@/lib/admin/journey";
import { compareSamples, toJudgement, type Sample, type Verdict } from "@/lib/admin/progress/index";

export type Measure = "revenue" | "completed" | "average" | "units";
export type Reading = Sample | "untracked" | "expired" | undefined;

export function salesReading(metric: Measure, period?: DashboardPeriod): Reading {
  if (!period) return;
  const n = period.completed_orders;
  if (metric === "units" || metric === "completed") {
    const value = metric === "units" ? period.units_sold : n;
    if (Number.isFinite(value)) return { kind: "count", value };
    return;
  }
  if (!Number.isFinite(n)) return;
  if (metric === "revenue" && period.revenue_collected != null && Number.isFinite(period.revenue_collected)) {
    return { kind: "moneyTotal", tzs: period.revenue_collected, n };
  }
  if (metric === "average") {
    const tzs = n === 0 ? null : period.avg_order;
    if (tzs === null || (tzs != null && Number.isFinite(tzs))) return { kind: "averageMoney", tzs, n };
  }
}

export function webReading(key: "sessions" | "conversion", period: Traffic["current"] | undefined,
  cell: ReturnType<typeof coverage> | null): Reading {
  if (!period || !cell) return;
  if (!cell.observed) return cell.state === "expired" ? "expired" : "untracked";
  return key === "sessions" ? { kind: "count", value: period.sessions }
    : { kind: "rate", hits: period.sessions_with_order, total: period.sessions };
}

// KPI cards compare just the two selected ranges. The calendar-week median
// and four-week fallback belong to the independent weekly card.
export function kpiVerdict(current: Reading, prior: Reading, incomplete = false): Verdict | null {
  if (!current || typeof current === "string" || !prior) return null;
  if (incomplete || typeof prior === "string") return "tooEarly";
  return toJudgement({ kind: current.kind, better: "higher" }, compareSamples(current, prior), "previous").verdict;
}
