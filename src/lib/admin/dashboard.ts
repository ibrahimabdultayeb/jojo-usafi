import "server-only";
import { allRows } from "./pagination";
import { shopDate } from "./dashboard-range";
import { getServerSupabase } from "@/lib/supabase/server";

export type DashboardRange = { from: string; to: string };
export type Ranking = "units" | "revenue" | "profit";
type Stage = "new" | "confirmed" | "preparing" | "dispatched";
export type DashboardPeriod = {
  orders: number;
  completed_orders: number;
  units_sold: number;
  cancelled: number;
  failed: number;
  median_stage_seconds: Record<Stage, number | null>;
  revenue_collected?: number;
  delivery_fees?: number;
  product_sales?: number;
  avg_order?: number;
  cogs?: number | null;
  gross_profit?: number | null;
  margin_pct?: number | null;
  cost_coverage_pct?: number;
};
export type DashboardSummary = {
  current: DashboardPeriod;
  previous: DashboardPeriod;
  now: Record<Stage | "failed" | "awaiting_confirmation", number> & { to_collect_today?: number };
};
export type DashboardDay = {
  day: string;
  orders: number;
  revenue?: number;
  product_sales?: number;
  gross_profit?: number | null;
};
export type DashboardSeller = {
  product_id: string | null;
  sku: string;
  name: string;
  units: number;
  revenue?: number;
  profit?: number | null;
  share_pct: number | null;
  available: number;
  days_of_cover: number | null;
};

// Keep failures distinct from successful empty lists. Use the caller's session.
async function read<T>(query: (db: Awaited<ReturnType<typeof getServerSupabase>>) =>
  PromiseLike<{ data: unknown; error: unknown }>): Promise<T | null> {
  try {
    const { data, error } = await query(await getServerSupabase());
    return error || data == null ? null : data as T;
  } catch {
    return null;
  }
}

export function getDashboardSummary({ from, to }: DashboardRange) {
  return read<DashboardSummary>(db => db.rpc("jojo_dashboard_summary", { p_from: from, p_to: to }));
}

export function getDashboardTimeseries({ from, to }: DashboardRange) {
  return read<DashboardDay[]>(db => db.rpc("jojo_dashboard_timeseries", { p_from: from, p_to: to }));
}

export function getDashboardBestSellers({ from, to }: DashboardRange, by: Ranking = "units", limit = 10) {
  return read<DashboardSeller[]>(db => db.rpc("jojo_dashboard_best_sellers", {
    p_from: from, p_to: to, p_by: by, p_limit: limit,
  }));
}

// D1 reports daily placements and sales, but only a period total for completions.
// Fetch just timestamps with the caller's session for the average-order ribbon.
export async function getDashboardCompletions({ from, to }: DashboardRange) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await allRows((first, last) => db.from("orders")
      .select("completed_at", { count: "exact" }).eq("state", "completed")
      .gte("completed_at", from).lt("completed_at", to)
      .order("completed_at").order("id").range(first, last));
    if (error || !data) return null;
    const counts: Record<string, number> = {};
    for (const row of data) {
      if (!row.completed_at) return null;
      const key = shopDate(new Date(row.completed_at));
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  } catch {
    return null;
  }
}
