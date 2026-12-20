import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { allRows } from "./pagination";
import { authorize } from "./authorize";
import type { CostHistory } from "./cost-prices";

// Limit the embedded history per product, including products without a cost.
// Postgres resolves "now" on the database clock, as in jojo_capture_item_cost.
export async function costCatalogue() {
  const access = await authorize("products.editPricing");
  if (!access.ok) return null;
  const db = await getServerSupabase();
  const order = { referencedTable: "product_costs", ascending: false };
  const rows = await allRows((from, to) => db.from("products")
    .select("id, sku, product_costs(unit_cost_tzs)", { count: "exact" })
    .lte("product_costs.effective_from", "now")
    .order("effective_from", order).order("created_at", order).order("id", order)
    .limit(1, { referencedTable: "product_costs" })
    .order("sku").order("id").range(from, to));
  if (rows.error || !rows.data) throw new Error("Cost catalogue unavailable");
  return rows.data.map(row => ({
    id: row.id, sku: row.sku, current: row.product_costs[0]?.unit_cost_tzs ?? null,
  }));
}

export async function costHistory(productId: string): Promise<CostHistory[] | null> {
  const access = await authorize("products.editPricing");
  if (!access.ok) return null;
  const db = await getServerSupabase();
  const { data, error } = await db.from("product_costs")
    .select("effective_from,unit_cost_tzs,set_by,note")
    .eq("product_id", productId).lte("effective_from", "now")
    .order("effective_from", { ascending: false }).order("created_at", { ascending: false })
    .order("id", { ascending: false }).limit(5);
  if (error || !data) throw new Error("Cost history unavailable");
  const ids = data.flatMap(row => row.set_by ? [row.set_by] : []);
  const profiles = ids.length ? await db.from("admin_profiles")
    .select("auth_user_id,full_name").in("auth_user_id", ids) : null;
  if (profiles?.error) throw new Error("Cost authors unavailable");
  const names = new Map(profiles?.data?.map(profile => [profile.auth_user_id, profile.full_name]));
  return data.map(row => ({
    at: row.effective_from, cost: row.unit_cost_tzs, note: row.note,
    who: row.set_by ? names.get(row.set_by) ?? row.set_by : null,
  }));
}
