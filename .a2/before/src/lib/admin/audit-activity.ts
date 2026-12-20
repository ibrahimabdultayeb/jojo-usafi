import "server-only";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { allRows } from "./pagination";
import { formatTsh } from "./format";

function display(field: string, value: Json | undefined) {
  if (value == null || value === "") return "Not set";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && field.endsWith("_tzs")) return formatTsh(value);
  return String(value);
}

export function auditChanges(fields: string[] | null, before: Json, after: Json) {
  if (!fields || !before || !after || typeof before !== "object" || typeof after !== "object"
    || Array.isArray(before) || Array.isArray(after)) return [];
  return fields.filter(key => Object.hasOwn(before, key) && Object.hasOwn(after, key))
    .map(key => ({
      label: key.replace(/_tzs$/, "").replaceAll("_", " ").replace(/^./, c => c.toUpperCase()),
      from: display(key, before[key]),
      to: display(key, after[key]),
    }));
}

export async function getRecentAuditActivity() {
  const auth = await authorize("products.view");
  if (!auth.ok) return [];
  const db = await getServerSupabase();
  const { data, error } = await allRows((from, to) => db.from("audit_events")
    .select("id, action, entity_table, entity_id, entity_key, actor_label, occurred_at, changed_fields, before_data, after_data", { count: "exact" })
    // The combined feed already includes the dispatch from order_events.
    .neq("action", "order.delivery_retry")
    .order("occurred_at", { ascending: false }).order("id").range(from, to), 50);
  if (error || !data) throw new Error("Could not load audit activity. Please reload.");

  // Older product saves recorded only the UUID. Resolve the whole page in one query.
  const ids = [...new Set(data.flatMap(row => row.entity_table === "products" && row.entity_id ? [row.entity_id] : []))];
  const products = new Map<string, { sku: string; display_name: string }>();
  if (ids.length) {
    const result = await db.from("products").select("id, sku, display_name").in("id", ids);
    if (result.error) throw new Error("Could not load product details. Please reload.");
    for (const product of result.data) products.set(product.id, product);
  }

  return data.map(row => {
    const product = products.get(row.entity_id ?? "");
    const key = product?.sku ?? row.entity_key;
    const subject = [product?.display_name, key].filter(Boolean).join(" · ");
    return {
      id: row.id, at: row.occurred_at,
      text: row.action.replaceAll(".", " ").replaceAll("_", " ") + (subject ? " — " + subject : ""),
      by: row.actor_label ?? "Recorded staff/system action",
      href: key && ["products", "product_media"].includes(row.entity_table)
        ? "/admin/products/" + encodeURIComponent(key) : undefined,
      changes: auditChanges(row.changed_fields, row.before_data, row.after_data),
    };
  });
}
