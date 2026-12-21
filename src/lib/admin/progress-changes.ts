import "server-only";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import type { ActivityRecord, Category, SaleLine, StockHistory } from "@/components/admin/progress/changes-model";
import { allRows } from "./pagination";
import { midnight, toInstant, type ShopDate } from "./progress/index";

/**
 * The raw material for "What changed" (analytics slice S10), read from tables
 * the shop already has. No migration: every query runs as the signed-in staff
 * member, so Row Level Security still decides what comes back.
 *
 * - Sales lines: completed, PAID, non-demo orders only, the same rule as S2's
 *   scorecard. Money columns are not even requested for roles without money.
 * - Activity Log: only for roles the Activity Log reader serves (products.view).
 * - Stock: the top 20 sellers, rebuilt exactly as S2 rebuilds its stock-out
 *   row, with any demo order's effect on stock removed.
 * A failed or inconsistent read returns null: never an empty "nothing changed".
 */

const DAY = 86_400_000;
const ACTIONS = ["website.publish", "product.updated", "delivery_zone.updated", "settings.updated"];
const iso = (ms: number) => new Date(ms).toISOString();
const id = z.string().min(1);
const count = z.number().int().nonnegative();

const item = z.object({ id, position: z.number().int(), product_id: id.nullable(), product_name: z.string(), quantity: count, line_total_tzs: count.optional() });
const order = z.object({
  id, completed_at: z.string(), subtotal_tzs: count.optional(), discount_tzs: count.optional(), order_items: z.array(item),
});
const move = z.object({
  product_id: id, occurred_at: z.string(), created_at: z.string(), id,
  on_hand_after: z.number().nullable(), reserved_after: z.number().nullable(),
  on_hand_delta: z.number(), reserved_delta: z.number(), order: z.object({ channel: z.string() }).nullable(),
});
const event = z.object({
  occurred_at: z.string(), action: z.string(), entity_table: z.string(), entity_key: z.string().nullable(),
  entity_id: z.string().nullable(), changed_fields: z.array(z.string()).nullable(), after_data: z.unknown(),
});

/** S2's whole-shilling discount allocation: each line gets the change in the rounded running discount. */
function allocate(o: z.infer<typeof order>): Map<string, number> {
  const out = new Map<string, number>();
  const rate = o.subtotal_tzs ? (o.discount_tzs ?? 0) / o.subtotal_tzs : null;
  let running = 0;
  for (const i of [...o.order_items].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))) {
    const amount = i.line_total_tzs ?? 0;
    running += amount;
    out.set(i.id, amount - (rate === null ? 0 : Math.round(rate * running) - Math.round(rate * (running - amount))));
  }
  return out;
}

async function chunks<T>(ids: string[], read: (part: string[]) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await read(ids.slice(i, i + 100));
    if (error || !data) throw new Error("Could not load progress details");
    out.push(...data);
  }
  return out;
}

export type ChangesData = { lines: SaleLine[]; categories: Category[]; activity: ActivityRecord[] | null; stock: StockHistory[] };

export async function getWeekChanges(
  week: { start: ShopDate; end: ShopDate; now: string; tradingSince: string | null },
  access: { finance: boolean; activity: boolean },
): Promise<ChangesData | null> {
  try {
    const db = await getServerSupabase();
    const lo = midnight(week.start), asOf = toInstant(week.now), hi = Math.min(midnight(week.end), asOf);
    const from = Math.min(lo - 7 * DAY, hi - 28 * DAY);

    // 1. Sales lines: this week, the week before and the 28 days that pick the top sellers.
    const columns = access.finance
      ? "id, completed_at, subtotal_tzs, discount_tzs, order_items(id, position, product_id, product_name, quantity, line_total_tzs)"
      : "id, completed_at, order_items(id, position, product_id, product_name, quantity)";
    const sold = await allRows((a, b) => db.from("orders").select(columns, { count: "exact" })
      .neq("channel", "demo").eq("state", "completed").eq("payment_status", "paid")
      .gte("completed_at", iso(from)).lt("completed_at", iso(hi))
      .order("completed_at").order("id").range(a, b));
    if (sold.error || !sold.data) return null;
    const orders = z.array(order).parse(sold.data);

    const productIds = [...new Set(orders.flatMap(o => o.order_items.flatMap(i => i.product_id ? [i.product_id] : [])))];
    const products = await chunks(productIds, part => db.from("products").select("id, category_id").in("id", part));
    const categoryOf = new Map(products.map(p => [p.id, p.category_id]));
    const lines: SaleLine[] = orders.flatMap(o => {
      const sales = access.finance ? allocate(o) : null;
      return o.order_items.map(i => ({
        orderId: o.id, completedAt: o.completed_at, productId: i.product_id, name: i.product_name,
        categoryId: i.product_id ? categoryOf.get(i.product_id) ?? null : null,
        quantity: i.quantity, sales: sales ? sales.get(i.id) ?? 0 : null,
      }));
    });
    const cats = await db.from("categories").select("id, slug, name");
    if (cats.error || !cats.data) return null;

    // 2. Activity Log for the week, for the roles its own reader serves.
    let activity: ActivityRecord[] | null = null;
    if (access.activity) {
      const read = await allRows((a, b) => db.from("audit_events")
        .select("occurred_at, action, entity_table, entity_key, entity_id, changed_fields, after_data", { count: "exact" })
        .in("action", ACTIONS).gte("occurred_at", iso(lo)).lt("occurred_at", iso(midnight(week.end)))
        .order("occurred_at").order("id").range(a, b));
      if (read.error || !read.data) return null;
      const events = z.array(event).parse(read.data);
      const keys = (table: string) => [...new Set(events.flatMap(e => e.entity_table === table && e.entity_key ? [e.entity_key] : []))];
      const named = await chunks(keys("products"), part => db.from("products").select("sku, display_name").in("sku", part));
      const byId = await chunks([...new Set(events.flatMap(e => e.entity_table === "products" && !e.entity_key && e.entity_id ? [e.entity_id] : []))],
        part => db.from("products").select("id, display_name").in("id", part));
      const zones = await chunks(keys("delivery_zones"), part => db.from("delivery_zones").select("slug, name").in("slug", part));
      const productName = new Map([...named.map(p => [p.sku, p.display_name] as const), ...byId.map(p => [p.id, p.display_name] as const)]);
      const zoneName = new Map(zones.map(z => [z.slug, z.name]));
      activity = events.map(e => ({
        at: e.occurred_at, action: e.action, fields: e.changed_fields ?? [],
        after: e.after_data && typeof e.after_data === "object" && !Array.isArray(e.after_data) ? e.after_data as Record<string, unknown> : {},
        subject: e.entity_table === "products" ? productName.get(e.entity_key ?? e.entity_id ?? "") ?? e.entity_key
          : e.entity_table === "delivery_zones" ? zoneName.get(e.entity_key ?? "") ?? e.entity_key : null,
      }));
    }

    // 3. Stock histories of the top 20 sellers of the 28 days to the week's end (S2's "leaders").
    const stock: StockHistory[] = [];
    const saleLo = week.tradingSince ? Math.max(lo, toInstant(week.tradingSince)) : null;
    if (saleLo !== null && saleLo < hi) {
      const units = new Map<string, number>(), name = new Map<string, string>();
      for (const l of lines) {
        const at = Date.parse(l.completedAt);
        if (!l.productId || at < hi - 28 * DAY || at >= hi) continue;
        units.set(l.productId, (units.get(l.productId) ?? 0) + l.quantity);
        name.set(l.productId, l.name);
      }
      const leaders = [...units].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 20).map(([p]) => p);
      if (leaders.length) {
        const fields = "product_id, occurred_at, created_at, id, on_hand_after, reserved_after, on_hand_delta, reserved_delta, order:orders!inventory_movements_order_fk(channel)";
        const inWeek = await allRows((a, b) => db.from("inventory_movements").select(fields, { count: "exact" })
          .in("product_id", leaders).eq("location_code", "main").gte("occurred_at", iso(saleLo)).lt("occurred_at", iso(hi))
          .order("occurred_at").order("created_at").order("id").range(a, b));
        const demoBefore = await allRows((a, b) => db.from("inventory_movements")
          .select("product_id, on_hand_delta, reserved_delta, order:orders!inventory_movements_order_fk!inner(channel)", { count: "exact" })
          .in("product_id", leaders).eq("location_code", "main").lt("occurred_at", iso(saleLo)).eq("order.channel", "demo")
          .order("id").range(a, b));
        if (inWeek.error || !inWeek.data || demoBefore.error || !demoBefore.data) return null;
        const weekMoves = z.array(move).parse(inWeek.data);
        const demo = new Map<string, number>();
        for (const m of z.array(move.pick({ product_id: true, on_hand_delta: true, reserved_delta: true })).parse(demoBefore.data)) {
          demo.set(m.product_id, (demo.get(m.product_id) ?? 0) + m.on_hand_delta - m.reserved_delta);
        }
        for (const product of leaders) {
          const last = await db.from("inventory_movements").select(fields)
            .eq("product_id", product).eq("location_code", "main").lt("occurred_at", iso(saleLo))
            .order("occurred_at", { ascending: false }).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1);
          if (last.error || !last.data) return null;
          let demoSum = demo.get(product) ?? 0;
          // A balance S2 cannot compute (null) never counts as a stock-out.
          const available = (m: z.infer<typeof move>) =>
            m.on_hand_after === null || m.reserved_after === null ? Infinity : m.on_hand_after - m.reserved_after - demoSum;
          const moves = z.array(move).parse(last.data).map(m => ({ at: m.occurred_at, available: available(m) }));
          for (const m of weekMoves.filter(m => m.product_id === product)) {
            if (m.order?.channel === "demo") demoSum += m.on_hand_delta - m.reserved_delta;
            moves.push({ at: m.occurred_at, available: available(m) });
          }
          stock.push({ productId: product, name: name.get(product) ?? product, moves });
        }
      }
    }
    return { lines, categories: cats.data, activity, stock };
  } catch {
    return null;
  }
}
