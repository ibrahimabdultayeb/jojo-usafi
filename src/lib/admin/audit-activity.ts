import "server-only";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { allRows } from "./pagination";
import type { ActivityEntry } from "./orders";

/** Existing audit records only; this does not imply every save is audited. */
export async function getRecentAuditActivity(): Promise<(ActivityEntry & { id: string })[]> {
  const auth = await authorize("products.view");
  if (!auth.ok) return [];
  const db = await getServerSupabase();
  const { data, error } = await allRows((from, to) => db.from("audit_events")
    .select("id, action, entity_table, entity_key, actor_label, occurred_at", { count: "exact" })
    .order("occurred_at", { ascending: false }).order("id").range(from, to), 50);
  if (error || !data) throw new Error("Could not load audit activity. Please reload.");
  return data.map(row => ({
    id: row.id, at: row.occurred_at,
    text: row.action.replaceAll(".", " ").replaceAll("_", " ") + (row.entity_key ? ` — ${row.entity_key}` : ""),
    by: row.actor_label ?? "Recorded staff/system action",
    href: row.entity_key && ["products", "product_media"].includes(row.entity_table)
      ? `/admin/products/${encodeURIComponent(row.entity_key)}` : undefined,
  }));
}
