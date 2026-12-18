import type { DashboardDay, DashboardSummary } from "./dashboard";
import { can, type Role } from "./permissions";

export type Metric = "revenue" | "profit" | "orders" | "average";
export type CompletionCounts = Record<string, number>;

export function metricsFor(role: Role): Metric[] {
  return can(role, "analytics.view") ? ["revenue", "profit", "orders", "average"] : ["orders"];
}

export function actionsFor(role: Role, now: DashboardSummary["now"]) {
  const actions = [
    { key: "confirm", value: now.new + now.awaiting_confirmation, stage: "new,awaiting_confirmation", tone: "warn" },
    { key: "prepare", value: now.confirmed, stage: "confirmed", tone: "warn" },
    { key: "preparing", value: now.preparing, stage: "preparing", tone: "neutral" },
    { key: "dispatched", value: now.dispatched, stage: "out_for_delivery", tone: "neutral" },
    { key: "failed", value: now.failed, stage: "delivery_failed", tone: "bad" },
  ] as const;
  if (!can(role, "analytics.view")) return actions;
  return [...actions, {
    key: "collect", value: now.to_collect_today, stage: "out_for_delivery&payment=unpaid", tone: "money",
  } as const];
}

// A zero baseline has no finite percentage. Use absolute magnitude for a loss
// so moving from -100 to -50 reads as improvement.
export function deltaPercent(current: number, previous: number) {
  if (previous === current) return 0;
  return previous === 0 ? null : 100 * (current - previous) / Math.abs(previous);
}

export function metricSeries(metric: Metric, days: DashboardDay[] | null, completed: CompletionCounts | null) {
  if (!days?.length || (metric === "average" && !completed)) return null;
  const points = days.map(day => {
    if (metric === "orders") return day.orders;
    if (metric === "revenue") return day.revenue;
    if (metric === "profit") return day.gross_profit;
    const count = completed?.[day.day] ?? 0;
    if (day.product_sales === undefined || (!count && day.product_sales !== 0)) return undefined;
    return count ? Math.round(day.product_sales / count) : 0;
  });
  // Missing cost snapshots leave gaps. Missing fields mean the series failed.
  return points.every((p): p is number | null => p === null || Number.isFinite(p)) ? points : null;
}
