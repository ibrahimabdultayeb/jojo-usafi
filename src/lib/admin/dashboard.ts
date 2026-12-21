import "server-only";
import { byTime, groupSales, preferredTime, stockWatch } from "./dashboard-operations";
import { can, type Role } from "./permissions";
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

export async function getDemoOrderCount(role: Role) {
  if (!can(role, "analytics.view")) return null;
  try {
    const db = await getServerSupabase();
    const { count, error } = await db.from("orders")
      .select("id", { count: "exact", head: true }).eq("channel", "demo");
    return error ? null : count;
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

// The watch list uses the same rolling window as D1's velocity denominator.
// Page through the whole ranking so a slow-selling SKU can still surface.
export async function getDashboardStock(now: Date) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await allRows((first, last) => db.rpc("jojo_dashboard_best_sellers", {
      p_from: new Date(now.getTime() - 30 * 86400000).toISOString(), p_to: now.toISOString(),
      p_by: "units", p_limit: 2147483647,
    }, { count: "exact" }).range(first, last));
    return error || !data ? null : stockWatch(data as DashboardSeller[]);
  } catch {
    return null;
  }
}

export async function getDashboardDeliveries(role: Role) {
  try {
    const db = await getServerSupabase();
    const finance = can(role, "analytics.view");
    const columns = "id, order_number, customer_id, placed_at, confirmed_at, preparing_at, dispatched_at, failed_at, customer_name, delivery_zone_name, delivery_instructions, state, order_items(quantity)";
    const { data, error } = await allRows((first, last) => (finance
      ? db.from("orders").select(`${columns}, payment_status, total_tzs`, { count: "exact" })
      : db.from("orders").select(columns, { count: "exact" }))
      .in("state", ["new", "awaiting_confirmation", "delivery_failed", "confirmed", "preparing", "out_for_delivery"])
      .order("placed_at").order("id").range(first, last));
    if (error || !data) return null;
    // Share the queue snapshot with Right now. Only delivery rows reach the table.
    const waiting = data.find(r => r.state === "new" || r.state === "awaiting_confirmation");
    function oldest(state: string, field: "failed_at" | "confirmed_at" | "preparing_at" | "dispatched_at") {
      return data?.reduce<string | null>((first, row) => {
        const at = row[field];
        return row.state === state && at && (!first || Date.parse(at) < Date.parse(first)) ? at : first;
      }, null);
    }
    const context = {
      confirm: waiting?.placed_at, number: waiting?.order_number,
      failed: oldest("delivery_failed", "failed_at"), prepare: oldest("confirmed", "confirmed_at"),
      preparing: oldest("preparing", "preparing_at"), dispatched: oldest("out_for_delivery", "dispatched_at"),
      collect: finance ? data.filter(r => r.state === "out_for_delivery" &&
        "payment_status" in r && r.payment_status === "unpaid").length : undefined,
    };
    const rows = data.filter(row => ["confirmed", "preparing", "out_for_delivery"].includes(row.state)).map(row => ({
      id: row.id, number: row.order_number, customerId: row.customer_id, customer: row.customer_name, zone: row.delivery_zone_name,
      stage: row.state === "out_for_delivery" ? "dispatched" as const
        : row.state === "preparing" ? "preparing" as const : "confirmed" as const,
      time: preferredTime(row.delivery_instructions),
      items: row.order_items.reduce((sum, line) => sum + line.quantity, 0),
      ...(finance && "payment_status" in row && "total_tzs" in row && typeof row.total_tzs === "number" ? { due: row.payment_status === "paid" ? 0 : row.total_tzs } : {}),
    })).sort(byTime);
    return { rows, context };
  } catch {
    return null;
  }
}

export async function getDashboardSales({ from, to }: DashboardRange, role: Role) {
  try {
    const db = await getServerSupabase();
    const finance = can(role, "analytics.view");
    const columns = "delivery_zone_name, completed_at, order_items(sku, quantity)";
    const { data, error } = await allRows((first, last) => (finance
      ? db.from("orders").select(`${columns}, subtotal_tzs, discount_tzs`, { count: "exact" })
      : db.from("orders").select(columns, { count: "exact" }))
      .eq("state", "completed").gte("completed_at", from).lt("completed_at", to)
      .order("completed_at").order("id").range(first, last));
    return error || !data ? null : groupSales(data, finance);
  } catch {
    return null;
  }
}

// Match the revenue KPI's paid-at basis, including delivery fees.
export async function getDashboardPayments({ from, to }: DashboardRange, role: Role) {
  if (!can(role, "analytics.view")) return null;
  try {
    const db = await getServerSupabase();
    const { data, error } = await allRows((first, last) => db.from("orders")
      .select("payment_method, total_tzs", { count: "exact" })
      .neq("state", "cancelled").gte("paid_at", from).lt("paid_at", to)
      .order("paid_at").order("id").range(first, last));
    if (error || !data) return null;
    const totals = { cash: 0, digital: 0 };
    for (const order of data) {
      if (!order.payment_method) return null;
      totals[order.payment_method] += order.total_tzs;
    }
    return totals;
  } catch {
    return null;
  }
}

export async function getCatalogueImages() {
  try {
    const db = await getServerSupabase();
    const { data, error } = await allRows((first, last) => db.from("products")
      .select("id, product_media(role, media_assets(id))", { count: "exact" })
      .order("id").range(first, last));
    if (error || !data) return null;
    const missing = data.filter(p => !p.product_media.some(m => m.role === "primary" && m.media_assets)).length;
    return { missing, total: data.length };
  } catch {
    return null;
  }
}

// The Products filter and Health must agree, including scheduled and zero costs.
// Anti-join against effective rows only. Never fetch any cost amounts.
export async function getMissingCosts(role: Role) {
  if (!can(role, "analytics.view")) return null;
  try {
    const db = await getServerSupabase();
    const now = new Date().toISOString();
    const { data, error } = await allRows((first, last) => db.from("products")
      .select("id, product_costs(id)", { count: "exact" })
      .lte("product_costs.effective_from", now).is("product_costs", null)
      .order("id").range(first, last));
    return error || !data ? null : new Set(data.map(p => p.id));
  } catch {
    return null;
  }
}
