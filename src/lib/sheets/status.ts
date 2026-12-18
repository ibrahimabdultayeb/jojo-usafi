import { allRows } from "@/lib/admin/pagination";
import type { Json } from "@/lib/supabase/types";
import { currentConflictValue } from "./conflict-values";
import "server-only";

import { getServerSupabase } from "@/lib/supabase/server";
import { googleStatus } from "./google";
import { FIELD_LABELS, type CatalogueFields } from "./columns";
import { ENTITY_TABLE } from "./run";

/**
 * What the Catalogue Sync screen shows, read under the caller's own session.
 *
 * The four sync tables are readable by an Owner or a Manager and by nobody
 * else, so an Order staff account that reached this URL sees zeroes rather than
 * the shop's pricing history — the same rule the rest of the dashboard follows.
 */

export interface SyncOverview {
  readonly connected: boolean;
  /** What is still missing, when it is not connected. Never a secret value. */
  readonly waitingFor: string[];
  readonly spreadsheetHint: string | null;
  readonly lastRun: {
    readonly at: string;
    readonly status: string;
    readonly applied: number;
    readonly seen: number;
    readonly failed: number;
    readonly error: string | null;
    /** A dry run is a check, not a sync. The screen must not conflate them. */
    readonly checkOnly: boolean;
  } | null;
  readonly productCount: number;
  readonly openConflicts: number;
  readonly recentIssues: number;
}

export async function getSyncOverview(): Promise<SyncOverview> {
  const supabase = await getServerSupabase();
  const status = googleStatus();

  const results =
    await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase
        .from("sync_jobs")
        .select("finished_at, created_at, status, rows_applied, rows_seen, rows_failed, error_message, idempotency_key")
        .eq("entity_table", ENTITY_TABLE)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("sync_conflicts")
        .select("id", { count: "exact", head: true })
        .eq("entity_table", ENTITY_TABLE)
        .eq("resolution", "pending"),
      supabase
        .from("sync_events")
        .select("id", { count: "exact", head: true })
        .eq("entity_table", ENTITY_TABLE)
        .eq("status", "failed"),
    ]);

  if (results.some(result => result.error)) throw new Error("Could not load sync status. Please try again.");
  const [{ count: productCount }, { data: job }, { count: conflicts }, { count: issues }] = results;
  if (productCount === null || conflicts === null || issues === null) {
    throw new Error("Could not load sync counts. Please try again.");
  }

  return {
    connected: status.configured,
    waitingFor: status.configured ? [] : status.missing,
    // The spreadsheet ID is a location, not a credential — but only its tail is
    // shown, because a full ID pasted into a screenshot is a link to the sheet.
    spreadsheetHint: status.configured ? `…${status.config.spreadsheetId.slice(-6)}` : null,
    lastRun: job
      ? {
          at: job.finished_at ?? job.created_at,
          status: job.status,
          applied: job.rows_applied,
          seen: job.rows_seen,
          failed: job.rows_failed,
          error: job.error_message,
          // The run key carries ":dry" or ":live" — see runCatalogueSync. A
          // check that changed nothing must not read as a completed sync.
          checkOnly: String(job.idempotency_key ?? "").endsWith(":dry"),
        }
      : null,
    productCount: productCount ?? 0,
    openConflicts: conflicts ?? 0,
    recentIssues: issues ?? 0,
  };
}

export interface OpenConflict {
  readonly id: string;
  readonly sku: string;
  readonly productName: string;
  readonly field: string;
  readonly fieldLabel: string;
  readonly sheetValue: string;
  readonly dbValue: string;
  readonly expectedValue: Json;
  readonly detectedAt: string;
}

/** How a value reads on screen. Money as money, switches as Yes and No. */
function display(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "priceTzs" || field === "offerPriceTzs") {
    return `TSh ${Number(value).toLocaleString("en-TZ")}`;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

export async function getOpenConflicts(): Promise<OpenConflict[]> {
  const supabase = await getServerSupabase();

  const { data, error } = await allRows((from, to) => supabase
    .from("sync_conflicts")
    .select("id, entity_key, field, sheet_value, db_value, detected_at", { count: "exact" })
    .eq("entity_table", ENTITY_TABLE)
    .eq("resolution", "pending")
    .order("detected_at", { ascending: true }).order("id").range(from, to));

  if (error || !data) throw new Error("Could not load catalogue disagreements. Please try again.");
  if (data.length === 0) return [];

  const { data: products, error: productsError } = await allRows((from, to) => supabase
    .from("products")
    .select("sku, display_name, pack_size_label, ean, itf14, price_tzs, offer_price_tzs, storefront_visible, featured, best_seller, lifecycle, low_stock_threshold, sort_priority, slug, brands(name), categories(name), product_content(locale, description)", { count: "exact" })
.order("id").range(from, to));

  if (productsError || !products) throw new Error("Could not load disagreement products. Please try again.");
  const bySku = new Map(products.map(p => [p.sku, p]));

  return data.map((row) => ({
    id: row.id,
    sku: row.entity_key,
    productName: bySku.get(row.entity_key)?.display_name ?? row.entity_key,
    field: row.field,
    fieldLabel: FIELD_LABELS[row.field as keyof CatalogueFields] ?? row.field,
    sheetValue: display(row.field, row.sheet_value),
    dbValue: display(row.field, currentConflictValue(bySku.get(row.entity_key) ?? {}, row.field)),
    expectedValue: currentConflictValue(bySku.get(row.entity_key) ?? {}, row.field),
    detectedAt: row.detected_at,
  }));
}
