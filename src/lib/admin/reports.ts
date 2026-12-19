import { allRows } from "@/lib/admin/pagination";
import "server-only";
import { parseOverviewRange, shopDate } from "./dashboard-range";
import { getDashboardSummary } from "./dashboard";
import { getAnalyticsOverview } from "./analytics";

import { getServerSupabase } from "@/lib/supabase/server";

/** Use the same two staff-only aggregates as Overview. Never derive sales
 * or an average from receipts, which include fees and prepayments. */
export interface MoneyWindow {
  readonly orders: number;
  readonly completed: number;
  readonly revenueTzs: number;
  readonly productSalesTzs: number;
  readonly averageTzs: number | null;
}

export interface TopProduct {
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
  readonly salesTzs: number;
}

export interface StockWarning {
  readonly sku: string;
  readonly name: string;
  readonly available: number;
}

export interface Reports {
  readonly today: MoneyWindow | null;
  readonly week: MoneyWindow | null;
  readonly month: MoneyWindow | null;
  readonly ninetyDays: MoneyWindow | null;
  /** Every order ever placed, by how it ended. */
  readonly endings: {
    readonly completed: number;
    readonly cancelled: number;
    readonly deliveryFailed: number;
    readonly open: number;
  };
  /** All-time completed order counts by payment method. */
  readonly payment: { readonly cash: number; readonly digital: number; readonly unrecorded: number };
  readonly topProducts: readonly TopProduct[];
  readonly outOfStock: readonly StockWarning[];
  readonly lowStock: readonly StockWarning[];
  /** True when the shop has never completed an order, so the screen can say so. */
  readonly neverSoldAnything: boolean;
}

export async function reportWindow(now: Date, days: 1 | 7 | 30 | 90): Promise<MoneyWindow | null> {
  const to = shopDate(now);
  const from = shopDate(new Date(now.getTime() - (days - 1) * 86_400_000));
  const { query } = parseOverviewRange({ from, to }, now);
  const [dashboard, journey] = await Promise.all([
    getDashboardSummary(query), getAnalyticsOverview(query),
  ]);
  const counts = dashboard?.current;
  const sales = journey?.current;
  if (!counts || !sales || counts.revenue_collected == null || counts.product_sales == null ||
      counts.orders == null || sales.aov_tzs === undefined) return null;
  return {
    orders: counts.orders,
    completed: sales.completed_orders,
    revenueTzs: counts.revenue_collected,
    productSalesTzs: counts.product_sales,
    averageTzs: sales.aov_tzs,
  };
}

export async function getReports(): Promise<Reports> {
  const supabase = await getServerSupabase();
  const now = new Date();
  const [today, week, month, ninetyDays, all, items, shelf] = await Promise.all([
    reportWindow(now, 1), reportWindow(now, 7), reportWindow(now, 30), reportWindow(now, 90),
    allRows((from, to) => supabase.from("orders").select("state, payment_method", { count: "exact" }).order("id").range(from, to)),
    allRows((from, to) => supabase
      .from("order_items")
      .select("sku, product_name, quantity, line_total_tzs, orders!inner ( state, payment_status )", { count: "exact" })
      .eq("orders.state", "completed").eq("orders.payment_status", "paid").order("id").range(from, to)),
    allRows((from, to) => supabase
      .from("product_shelf")
      .select("sku, display_name, available, low_stock, in_stock", { count: "exact" })
      .order("available").order("sku").range(from, to)),
  ]);

  for (const result of [all, items, shelf]) {
    if (result.error || !result.data) throw new Error("Could not load reports. Please try again.");
  }

  const allOrders = all.data ?? [];

  /* --------------------------------------------------------- what sold */

  const bySku = new Map<string, TopProduct>();
  for (const line of items.data ?? []) {
    const found = bySku.get(line.sku) ?? {
      sku: line.sku,
      name: line.product_name,
      quantity: 0,
      salesTzs: 0,
    };
    bySku.set(line.sku, {
      ...found,
      quantity: found.quantity + line.quantity,
      salesTzs: found.salesTzs + line.line_total_tzs,
    });
  }

  const topProducts = [...bySku.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 8);

  /* ------------------------------------------------------ what is short */

  const shelfRows = shelf.data ?? [];
  const warning = (row: (typeof shelfRows)[number]): StockWarning => ({
    sku: row.sku ?? "",
    name: row.display_name ?? "",
    available: row.available ?? 0,
  });

  return {
    today, week, month, ninetyDays,
    endings: {
      completed: allOrders.filter((row) => row.state === "completed").length,
      cancelled: allOrders.filter((row) => row.state === "cancelled").length,
      deliveryFailed: allOrders.filter((row) => row.state === "delivery_failed").length,
      open: allOrders.filter(
        (row) => !["completed", "cancelled", "delivery_failed"].includes(row.state),
      ).length,
    },
    payment: {
      cash: allOrders.filter((row) => row.state === "completed" && row.payment_method === "cash").length,
      digital: allOrders.filter((row) => row.state === "completed" && row.payment_method === "digital").length,
      // A completed order with no method recorded should be impossible — the
      // database refuses it — so this is here to show a zero, and to be loud if
      // it ever is not.
      unrecorded: allOrders.filter(
        (row) => row.state === "completed" && row.payment_method === null,
      ).length,
    },
    topProducts,
    outOfStock: shelfRows.filter((row) => row.in_stock === false).slice(0, 10).map(warning),
    lowStock: shelfRows.filter((row) => row.low_stock === true).slice(0, 10).map(warning),
    neverSoldAnything: allOrders.every((row) => row.state !== "completed"),
  };
}


/* -------------------------------------------------------------- media */

export interface MediaReport {
  /** Products with no approved photograph — the largest launch gap there is. */
  readonly missingPhoto: readonly { sku: string; name: string; lifecycle: string }[];
  readonly missingPhotoCount: number;
  /** Files in Storage that no product points at. Never attached automatically. */
  readonly orphans: readonly { path: string; filename: string | null; when: string }[];
}

/**
 * What the catalogue's photography is missing, and what is left over.
 *
 * NOTHING HERE IS ACTED ON AUTOMATICALLY. An orphaned file is listed, never
 * attached: matching a file to a product by its name would be a guess, and a
 * guess that puts the wrong photograph on a product is worse than a product
 * with none. `EP23-A02` is the standing example — an approved photograph whose
 * product row does not exist, and which stays an orphan until somebody decides
 * to create that row.
 */
export async function getMediaReport(): Promise<MediaReport> {
  const supabase = await getServerSupabase();

  const [products, assets] = await Promise.all([
    allRows((from, to) => supabase
      .from("products")
      .select("sku, display_name, lifecycle, product_media ( role )", { count: "exact" })
      .order("sku").order("id").range(from, to)),
    allRows((from, to) => supabase
      .from("media_assets")
      .select("id, storage_path, source_filename, created_at, product_media ( id )", { count: "exact" })
      .eq("storage_bucket", "product-media")
      .order("created_at", { ascending: false }).order("id").range(from, to)),
  ]);

  if (products.error || assets.error || !products.data || !assets.data) {
    throw new Error("Could not load the photography report. Please try again.");
  }

  const missingPhoto = (products.data ?? [])
    .filter((row) => !(row.product_media ?? []).some((link) => link.role === "primary"))
    .map((row) => ({ sku: row.sku, name: row.display_name, lifecycle: row.lifecycle }));

  const orphans = (assets.data ?? [])
    .filter((row) => (row.product_media ?? []).length === 0)
    .map((row) => ({
      path: row.storage_path,
      filename: row.source_filename,
      when: row.created_at,
    }));

  return {
    missingPhoto: missingPhoto.slice(0, 200),
    missingPhotoCount: missingPhoto.length,
    orphans,
  };
}
