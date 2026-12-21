import type { ForecastRow } from "./stock-forecast";
import type { DashboardSeller } from "./dashboard";
import { shopDate, type OverviewRange } from "./dashboard-range";

// Checkout stores a clock time in free text, without a delivery date.
export function preferredTime(instructions: string | null) {
  return instructions?.match(/\bPreferred delivery time:\s*([01]\d|2[0-3]):([0-5]\d)\b/i)
    ?.slice(1).join(":") ?? null;
}

export function byTime(a: { time: string | null }, b: { time: string | null }) {
  return (a.time ?? "24:00").localeCompare(b.time ?? "24:00");
}

export function stockWatch(rows: readonly ForecastRow[]) {
  return rows.filter((row): row is ForecastRow & { available: number } =>
    row.lifecycle === "active" && row.available !== null && row.units > 0 &&
    (row.available === 0 || (row.daysLeft !== null && row.daysLeft < 7)))
    .sort((a, b) => Number(a.available === 0) - Number(b.available === 0)
      || (a.daysLeft ?? 0) - (b.daysLeft ?? 0) || b.units - a.units || a.sku.localeCompare(b.sku));
}

// Whitelist fields crossing the client boundary independently of the RPC's RLS.
export function sellerForRole(row: DashboardSeller, finance: boolean) {
  const { sku, name, units, product_id, share_pct, available, days_of_cover } = row;
  return {
    sku, name, units, product_id, share_pct, available, days_of_cover,
    ...(finance ? { revenue: row.revenue, profit: row.profit } : {}),
  };
}

export type CompletedSale = {
  delivery_zone_name: string;
  completed_at: string | null;
  subtotal_tzs?: number;
  discount_tzs?: number;
  order_items: { sku: string; quantity: number }[];
};

export function groupSales(rows: CompletedSale[], finance: boolean) {
  const completions = new Map<string, number>();
  const zones = new Map<string, number>();
  const units = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const zone = row.delivery_zone_name;
    if (!row.completed_at || !Array.isArray(row.order_items)) return null;
    const day = shopDate(new Date(row.completed_at));
    completions.set(day, (completions.get(day) ?? 0) + 1);
    const value = finance ? Number(row.subtotal_tzs) - Number(row.discount_tzs) : 1;
    if (!Number.isFinite(value)) return null;
    zones.set(zone, (zones.get(zone) ?? 0) + value);
    for (const item of row.order_items) {
      const series = units.get(item.sku) ?? new Map<string, number>();
      series.set(day, (series.get(day) ?? 0) + item.quantity);
      units.set(item.sku, series);
    }
  }
  return { completions, zones: [...zones].sort((a, b) => b[1] - a[1]), units };
}

export function completedHref(range: OverviewRange, scope: { sku: string } | { zone: string }) {
  return "/admin/orders?" + new URLSearchParams({
    by: "completed", from: range.start, to: range.end, ...scope,
  });
}
