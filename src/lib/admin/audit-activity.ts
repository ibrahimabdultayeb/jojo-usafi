import "server-only";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { allRows } from "./pagination";
import { formatTsh } from "./format";
import { getDictionary, type Locale } from "@/lib/i18n";

function display(field: string, value: Json | undefined, locale: Locale = "en") {
  const t = getDictionary(locale).admin.activity;
  if (value == null || value === "") return t.notSet;
  if (typeof value === "boolean") return value ? t.yes : t.no;
  if (typeof value === "number" && field.endsWith("_tzs")) return formatTsh(value);
  if (field === "opening_hours" && Array.isArray(value)) {
    const weekday = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", { weekday: "short", timeZone: "UTC" });
    const closed = getDictionary(locale).adminSpeed.closed;
    return value.map((slot, i) => weekday.format(Date.UTC(2026, 0, 5 + i)) + " " +
      (Array.isArray(slot) ? slot.join("–") : closed)).join(", ");
  }
  return String(value);
}

/** Records keep the database's own words. English shows them as it always has; Kiswahili names the known ones. */
function fieldLabel(key: string, locale: Locale) {
  const recorded = key.replace(/_tzs$/, "").replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
  if (locale === "en") return recorded;
  const t = getDictionary(locale).admin;
  return (t.activity.fields as Record<string, string>)[key === "target_tzs" ? "target" : key] ?? (t.website.columns as Record<string, string>)[key] ?? recorded;
}

export function actionLabel(action: string, locale: Locale) {
  const recorded = action.replaceAll(".", " ").replaceAll("_", " ");
  if (locale === "en") return recorded;
  const key = action.replace(/[._]([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return (getDictionary(locale).admin.activity.actions as Record<string, string>)[key] ?? recorded;
}

export const SUBJECT_KEY: Record<string, "shopSettings" | "logo" | "website"> ={ "Shop settings": "shopSettings", logo: "logo", website: "website" };
export function subjectLabel(table: string, key: string | null, locale: Locale) {
  if (table === "progress_goals" && key) {
    const [metric, period] = key.split("/");
    const t = getDictionary(locale);
    const name = (t.adminProgress.metrics as Record<string, string>)[metric];
    if (name && (period === "week" || period === "month")) return name + " · " + t.adminGoals[period];
  }
  const known = table === "shop_settings" && key ? SUBJECT_KEY[key] : undefined;
  return known && locale !== "en" ? getDictionary(locale).admin.activity.subjects[known] : key;
}

export function auditChanges(fields: string[] | null, before: Json, after: Json, locale: Locale = "en") {
  if (!fields || !before || !after || typeof before !== "object" || typeof after !== "object"
    || Array.isArray(before) || Array.isArray(after)) return [];
  return fields.filter(key => Object.hasOwn(before, key) && Object.hasOwn(after, key))
    .map(key => ({
      label: fieldLabel(key, locale),
      from: display(key, before[key], locale),
      to: display(key, after[key], locale),
    }));
}

export async function getRecentAuditActivity(locale: Locale = "en") {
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
    const subject = [product?.display_name, subjectLabel(row.entity_table, key, locale)].filter(Boolean).join(" · ");
    return {
      id: row.id, at: row.occurred_at,
      text: actionLabel(row.action, locale) + (subject ? " — " + subject : ""),
      by: row.actor_label ?? getDictionary(locale).admin.activity.systemActor,
      href: key && ["products", "product_media"].includes(row.entity_table)
        ? "/admin/products/" + encodeURIComponent(key) : undefined,
      changes: auditChanges(row.changed_fields, row.before_data, row.after_data, locale),
    };
  });
}
