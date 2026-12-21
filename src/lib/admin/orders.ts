import { allRows } from "@/lib/admin/pagination";
import "server-only";
import { authorize } from "./authorize";
import { can } from "./permissions";
import { shopDayStart } from "./format";
import { STAGE_LABEL } from "./model";
import { getDictionary, type Dictionary, type Locale } from "@/lib/i18n";

import { getServerSupabase } from "@/lib/supabase/server";
import type { AdminOrder, OrderStage, TimelineEntry } from "@/lib/admin/model";

/**
 * Real orders, in the shape the approved admin screens already read.
 *
 * Read through the CALLER'S session, so Row Level Security decides what comes
 * back: staff see every order, and anybody else sees none. The service-role
 * client is deliberately not imported — a read path that could bypass RLS would
 * turn a policy mistake into a data leak instead of an empty screen.
 *
 * The shape matches `AdminOrder` in `src/lib/admin/model.ts` exactly. That is not
 * laziness: the screens were designed and approved around it, and mapping here
 * means the UI keeps its layout, its labels and its one-obvious-next-action
 * while the data underneath became real.
 */

const PREFERENCE_LABEL = {
  cash_on_delivery: "Cash on delivery",
  digital_on_delivery: "Pay digitally on delivery",
} as const;

/** The columns every list card and detail screen needs. */
const ORDER_SELECT = `
  id, order_number, channel, state, placed_at, customer_id,
  customer_name, customer_phone_e164, customer_phone_display, customer_email,
  delivery_zone_name, delivery_address, delivery_landmark, delivery_instructions,
  delivery_fee_tzs, subtotal_tzs, discount_tzs, total_tzs,
  payment_preference, payment_status, payment_method, payment_reference,
  customer_note, order_staff_notes ( note, updated_at ),
  paid_at, confirmed_at, preparing_at, dispatched_at, completed_at, cancelled_at, failed_at,
  cancellation_reason, delivery_failure_reason, reservation_released_at,
  order_items ( sku, product_name, variant_label, pack_size_label, quantity, unit_price_tzs, line_total_tzs, position )
`;

type OrderRow = {
  id: string;
  order_number: string;
  channel: string;
  state: string;
  reservation_released_at: string | null;
  placed_at: string;
  paid_at: string | null;
  completed_at: string | null;
  failed_at: string | null;
  cancelled_at: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_phone_e164: string;
  customer_phone_display: string | null;
  customer_email: string | null;
  delivery_zone_name: string;
  delivery_address: string;
  delivery_fee_tzs: number;
  subtotal_tzs: number;
  discount_tzs: number;
  total_tzs: number;
  payment_preference: string;
  payment_status: string;
  payment_method: string | null;
  payment_reference: string | null;
  customer_note: string | null;
  order_staff_notes: { note: string; updated_at: string } | null;
  delivery_landmark: string | null;
  delivery_instructions: string | null;
  cancellation_reason: string | null;
  delivery_failure_reason: string | null;
  order_items: {
    sku: string;
    product_name: string;
    variant_label: string | null;
    pack_size_label: string | null;
    quantity: number;
    unit_price_tzs: number;
    position: number;
  }[];
};

function toAdminOrder(row: OrderRow): AdminOrder {
  return {
    id: row.id,
    number: row.order_number,
    channel: row.channel,
    stage: row.state as OrderStage,
    stockReservationReleased: row.reservation_released_at !== null,
    placed: row.placed_at,
    paidAt: row.paid_at,
    completedAt: row.completed_at,
    failedAt: row.failed_at,
    cancelledAt: row.cancelled_at,
    paymentStatus: row.payment_status,
    customer: {
      id: row.customer_id ?? "",
      name: row.customer_name,
      phone: row.customer_phone_display ?? row.customer_phone_e164,
    },
    delivery: {
      zone: row.delivery_zone_name,
      address: row.delivery_address,
      landmark: row.delivery_landmark ?? undefined,
      instructions: row.delivery_instructions ?? undefined,
      fee: row.delivery_fee_tzs,
      freeDelivery: row.delivery_fee_tzs === 0,
    },
    lines: [...(row.order_items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        sku: item.sku,
        name: item.product_name,
        size: item.pack_size_label ?? item.variant_label ?? "",
        quantity: item.quantity,
        unitPrice: item.unit_price_tzs,
      })),
    payment: {
      preference:
        PREFERENCE_LABEL[row.payment_preference as keyof typeof PREFERENCE_LABEL] ??
        "Cash on delivery",
      received:
        row.payment_status === "paid" && row.payment_method
          ? {
              method: row.payment_method === "digital" ? "Mobile money" : "Cash",
              reference: row.payment_reference ?? undefined,
              amount: row.total_tzs,
            }
          : null,
    },
    totals: { subtotal: row.subtotal_tzs, discount: row.discount_tzs, total: row.total_tzs },
    exceptionReason: row.cancellation_reason ?? row.delivery_failure_reason ?? undefined,
    staffNote: row.order_staff_notes?.note,
    staffNoteUpdatedAt: row.order_staff_notes?.updated_at,
    note: row.customer_note ?? undefined,
  };
}

export async function getAdminOrders(limit = Infinity): Promise<AdminOrder[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await allRows((from, to) => supabase.from("orders")
    .select(ORDER_SELECT, { count: "exact" }).order("placed_at", { ascending: false }).order("id")
    .range(from, to), limit);
  if (error || !data) throw new Error("Could not read the orders. Please reload.");
  return (data as unknown as OrderRow[]).map(toAdminOrder);
}

export async function getNewOrderCount(): Promise<number> {
  const supabase = await getServerSupabase();
  const { count, error } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("state", "new");
  if (error) throw new Error(`Could not count new orders: ${error.message}`);
  return count ?? 0;
}

export async function getAdminOrder(id: string): Promise<AdminOrder | null> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();

  if (error) throw new Error(`Could not read that order: ${error.message}`);
  return data ? toAdminOrder(data as unknown as OrderRow) : null;
}

/**
 * The order's real history, in words.
 *
 * `order_events` is a ledger, and it is written for the ledger's benefit: the
 * `kind` is a machine vocabulary (`state_changed`, `stock_reserved`) and the
 * `summary` a state transition spelled the way the database spells it
 * (`preparing → out_for_delivery`). An operator must never be shown either —
 * see `docs/ADMIN_UX.md`, "no database jargon".
 *
 * So the sentence is composed here, from `to_state` and `kind`, and the stored
 * summary is used only for the events whose summary is genuinely a person's
 * sentence: a cancellation reason, a failed delivery, a note.
 */
export const EVENT_LABEL: Record<string, string> = {
  order_created: "Order placed on the website",
  state_changed: "Order moved on",
  confirmed: "Order confirmed",
  cancelled: "Order cancelled",
  delivery_failed: "Delivery did not succeed",
  payment_recorded: "Payment recorded",
  stock_reserved: "Stock set aside for this order",
  stock_released: "Stock returned to the shelf",
  order_amended: "Order changed",
  note_added: "Note added",
  whatsapp_opened: "WhatsApp opened",
  staff_action: "Staff action",
};

/** What ARRIVING at a state means, said the way a shopkeeper would say it. */
const ARRIVED_AT: Record<string, string> = {
  new: "Order received",
  awaiting_confirmation: "Waiting for the customer to confirm",
  confirmed: "Order confirmed",
  preparing: "Being prepared",
  out_for_delivery: "Sent out for delivery",
  completed: "Delivered and paid",
  cancelled: "Order cancelled",
  delivery_failed: "Delivery did not succeed",
};

/**
 * The kinds whose stored summary is written for a person and worth showing —
 * a cancellation reason, what went wrong with a delivery, a staff note.
 */
export const SUMMARY_IS_HUMAN = new Set([
  "cancelled",
  "delivery_failed",
  "payment_recorded",
  "note_added",
  "stock_released",
  "order_amended",
]);

export interface EventRow {
  from_state: string | null;
  kind: string;
  summary: string | null;
  to_state: string | null;
  actor_label: string | null;
  actor_type: string | null;
  occurred_at: string;
}

/**
 * ADMIN-I18N: the sentences above, in the admin's language. The English tables
 * stay the record of what each event means; the dictionary holds what is shown.
 * Stored summaries (a cancellation reason, a note) are a person's words and are
 * shown as written.
 */
export const ARRIVED_KEY: Record<string, keyof Dictionary["admin"]["history"]> = {
  new: "arrivedNew", awaiting_confirmation: "arrivedAwaiting", confirmed: "arrivedConfirmed",
  preparing: "arrivedPreparing", out_for_delivery: "arrivedOut", completed: "arrivedCompleted",
  cancelled: "arrivedCancelled", delivery_failed: "arrivedFailed",
};

export function sentenceFor(event: EventRow, locale: Locale = "en"): string {
  const t = getDictionary(locale).admin.history;
  if (event.from_state === "delivery_failed" && event.to_state === "out_for_delivery") {
    return t.sentAgain;
  }
  if (SUMMARY_IS_HUMAN.has(event.kind) && event.summary?.trim()) return event.summary.trim();
  if (event.to_state && ARRIVED_AT[event.to_state]) return t[ARRIVED_KEY[event.to_state]];
  return EVENT_LABEL[event.kind] ? t[event.kind as keyof typeof t] : t.updated;
}

/** Who did it. `system` and `checkout` are actor codes, not names. */
export function actorFor(event: EventRow, locale: Locale = "en"): string {
  const label = event.actor_label?.trim();
  if (label && label !== "system" && label !== "checkout") return label;
  if (event.actor_type === "customer" || label === "checkout") return getDictionary(locale).admin.history.website;
  return "Jojo Usafi";
}

const EVENT_SELECT = "kind, summary, from_state, to_state, actor_label, actor_type, occurred_at";

export async function getOrderTimeline(orderId: string, locale: Locale = "en"): Promise<TimelineEntry[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await allRows((from, to) => supabase
    .from("order_events")
    .select(EVENT_SELECT, { count: "exact" })
    .eq("order_id", orderId)
    .order("occurred_at", { ascending: true }).order("id").range(from, to));

  if (error) throw new Error(`Could not read the order history: ${error.message}`);

  return (data as unknown as EventRow[] | null ?? []).map((event) => ({
    label: sentenceFor(event, locale),
    at: event.occurred_at,
    by: actorFor(event, locale),
    done: true,
    ...(event.to_state && event.to_state in ARRIVED_KEY ? { stage: event.to_state as TimelineEntry["stage"] } : {}),
  }));
}

/* ------------------------------------------------------------------- home */

// Independent dashboard reads. Null always means unavailable, never an empty queue.
export async function readTile<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch {
    return null;
  }
}

async function getStageCounts() {
  const supabase = await getServerSupabase();
  const stages = Object.keys(STAGE_LABEL) as OrderStage[];
  const counts = await Promise.all(stages.map(async stage => {
    const result = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("state", stage);
    if (result.error || result.count === null) throw new Error("Could not count orders");
    return [stage, result.count] as const;
  }));
  return Object.fromEntries(counts) as Record<OrderStage, number>;
}

async function getTodayOrders(start: string, end: string) {
  const supabase = await getServerSupabase();
  const today = await supabase.from("orders").select("id", { count: "exact", head: true }).gte("placed_at", start).lt("placed_at", end);
  if (today.error || today.count === null) throw new Error("Could not count today's orders");
  return today.count;
}

async function getTodaySales(start: string, end: string) {
  const supabase = await getServerSupabase();
  let cashTzs = 0, digitalTzs = 0;
  const { data: collected, error: collectionError } = await allRows((from, to) => supabase.from("orders")
    .select("id, total_tzs, payment_method", { count: "exact" })
    .eq("state", "completed").eq("payment_status", "paid").gte("paid_at", start).lt("paid_at", end)
    .order("id").range(from, to));
  if (collectionError || !collected) throw new Error("Could not read collected payments. Please reload.");
  for (const row of collected) {
    if (row.payment_method === "cash") cashTzs += row.total_tzs;
    if (row.payment_method === "digital") digitalTzs += row.total_tzs;
  }
  return { todaySalesTzs: cashTzs + digitalTzs, cashTzs, digitalTzs };
}

export async function getAdminSnapshot(includeSales: boolean) {
  const start = shopDayStart();
  const end = new Date(Date.parse(start) + 86_400_000).toISOString();
  const [recent, counts, todayOrders, sales] = await Promise.all([
    readTile(() => getAdminOrders(5)),
    readTile(getStageCounts),
    readTile(() => getTodayOrders(start, end)),
    includeSales ? readTile(() => getTodaySales(start, end)) : null,
  ]);
  return { recent, counts, todayOrders, sales };
}
export type AdminSnapshot = Awaited<ReturnType<typeof getAdminSnapshot>>;

export interface StockActivityEntry { id: string; at: string; sku: string; name: string; delta: number; reservedDelta: number; reason: string; by: string }
export async function getRecentStockActivity(limit = 4): Promise<StockActivityEntry[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.from("inventory_movements")
    .select("id, occurred_at, on_hand_delta, reserved_delta, kind, reason, actor_label, products!inventory_movements_product_id_fkey(sku, display_name)")
    .order("occurred_at", { ascending: false }).limit(limit);
  if (error || !data) throw new Error("Could not read stock activity.");
  return (data ?? []).map(row => ({ id: row.id, at: row.occurred_at, sku: row.products?.sku ?? "", name: row.products?.display_name ?? "Product", delta: row.on_hand_delta, reservedDelta: row.reserved_delta, reason: row.reason ?? row.kind.replaceAll("_", " "), by: row.actor_label ?? "Jojo Usafi" }));
}

/* --------------------------------------------------------------- activity */

export interface ActivityEntry {
  at: string;
  text: string;
  by: string;
  href?: string;
}

/**
 * What has happened in the shop lately, in words.
 *
 * Read from `order_events`, the append-only ledger every order operation
 * already writes to — not from a separate activity table that could disagree
 * with it. `audit_events` is deliberately not read here: Order staff cannot see
 * it, and a feed that silently empties itself for one role is worse than a feed
 * that shows the same thing to everybody.
 */
export async function getRecentActivity(limit = 8, locale: Locale = "en"): Promise<ActivityEntry[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from("order_events")
    .select(`${EVENT_SELECT}, order_id, orders ( order_number )`)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  // Failed reads must reach the recovery state, never masquerade as no activity.
  if (error || !data || data.some(event => !Number.isFinite(Date.parse(event.occurred_at)))) {
    throw new Error("Could not load recent activity.");
  }

  type ActivityRow = EventRow & {
    order_id: string | null;
    orders: { order_number: string } | { order_number: string }[] | null;
  };

  return ((data as unknown as ActivityRow[] | null) ?? []).map((event) => {
    const order = Array.isArray(event.orders) ? event.orders[0] : event.orders;
    const sentence = sentenceFor(event, locale);
    return {
      at: event.occurred_at,
      text: order ? `${order.order_number} — ${sentence}` : sentence,
      by: actorFor(event, locale),
      href: event.order_id ? `/admin/orders/${event.order_id}` : undefined,
    };
  });
}

/* -------------------------------------------------------------- customers */

export interface AdminCustomerRow {
  isDemo: boolean;
  id: string;
  name: string;
  phone: string;
  email: string | null;
  orders: number;
  /** Absent for roles without monetary analytics, including on detail pages. */
  spendTzs?: number;
  lastOrder: string | null;
}

type CustomerOrder = Pick<OrderRow, "customer_id"> & (
  | Pick<OrderRow, "state" | "total_tzs">
  | { state?: never; total_tzs?: never }
);

export async function getAdminCustomers(): Promise<AdminCustomerRow[]> {
  const auth = await authorize("customers.view");
  if (!auth.ok) throw new Error(auth.message);
  const showSpend = can(auth.staff.role, "analytics.view");
  const supabase = await getServerSupabase();

  const [{ data: customers, error }, { data: orders, error: ordersError }] = await Promise.all([
    allRows((from, to) => supabase
      .from("customers")
      .select("id, full_name, phone_e164, phone_display, email, last_ordered_at", { count: "exact" })
      .order("last_ordered_at", { ascending: false, nullsFirst: false }).order("id").range(from, to)),
    // Order staff need counts only. Never fetch all customers' prices for this role.
    showSpend
      ? allRows<CustomerOrder>((from, to) => supabase.from("orders").select("customer_id, total_tzs, state", { count: "exact" }).order("id").range(from, to))
      : allRows<CustomerOrder>((from, to) => supabase.from("orders").select("customer_id", { count: "exact" }).order("id").range(from, to)),
  ]);

  if (error) throw new Error(`Could not read the customers: ${error.message}`);

  if (ordersError) throw new Error("Could not load customer order totals.");

  const byCustomer = new Map<string, { orders: number; spend: number }>();
  for (const order of orders ?? []) {
    if (!order.customer_id) continue;
    const entry = byCustomer.get(order.customer_id) ?? { orders: 0, spend: 0 };
    entry.orders += 1;
    // Spend counts what was actually collected, not what was hoped for.
    if (showSpend && order.state === "completed") entry.spend += order.total_tzs;
    byCustomer.set(order.customer_id, entry);
  }

  return (customers ?? []).map((customer) => ({
    id: customer.id,
    name: customer.full_name,
    isDemo: customer.full_name.startsWith("DEMO · ") && /^\+2557000000[0-9]{2}$/.test(customer.phone_e164),
    phone: customer.phone_display ?? customer.phone_e164,
    email: customer.email,
    orders: byCustomer.get(customer.id)?.orders ?? 0,
    ...(showSpend && { spendTzs: byCustomer.get(customer.id)?.spend ?? 0 }),
    lastOrder: customer.last_ordered_at,
  }));
}

export async function getAdminCustomer(
  id: string,
): Promise<{ customer: AdminCustomerRow; orders: AdminOrder[] } | null> {
  const all = await getAdminCustomers();
  const customer = all.find((row) => row.id === id);
  if (!customer) return null;

  const supabase = await getServerSupabase();
  const { data, error } = await allRows((from, to) => supabase
    .from("orders")
    .select(ORDER_SELECT, { count: "exact" })
    .eq("customer_id", id)
    .order("placed_at", { ascending: false }).order("id").range(from, to));

  if (error || !data) throw new Error("Could not load customer order history. Please try again.");
  return { customer, orders: (data as unknown as OrderRow[]).map(toAdminOrder) };
}

/* ---------------------------------------------------------- delivery zones */

export interface AdminZoneRow {
  id: string;
  updatedAt?: string;
  slug: string;
  name: string;
  feeTzs: number;
  freeDelivery: boolean;
  active: boolean;
  sortPriority: number;
  /** Development placeholders carry a note saying so — surfaced, not hidden. */
  isDevelopmentFixture: boolean;
}

export async function getAdminZones(): Promise<AdminZoneRow[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await allRows((from, to) => supabase
    .from("delivery_zones")
    .select("id, updated_at, slug, name, fee_tzs, free_delivery, active, sort_priority, notes", { count: "exact" })
    .order("sort_priority")
    .order("name").order("id").range(from, to));

  if (error || !data) throw new Error("Could not read the delivery areas.");

  return (data ?? []).map((zone) => ({
    id: zone.id,
    updatedAt: zone.updated_at,
    slug: zone.slug,
    name: zone.name,
    feeTzs: zone.fee_tzs,
    freeDelivery: zone.free_delivery,
    active: zone.active,
    sortPriority: zone.sort_priority,
    isDevelopmentFixture: (zone.notes ?? "").startsWith("DEVELOPMENT FIXTURE"),
  }));
}

/* ------------------------------------------------------- amendable products */

/**
 * What may be ADDED to an existing order.
 *
 * Deliberately `product_shelf` and nothing else. That view is what
 * `jojo_resolve_lines` calls `orderable`, so a product offered here is a
 * product the amendment function will accept — the picker cannot suggest
 * something the database then refuses.
 *
 * The price is the effective one (offer price when there is one), for the same
 * reason: it is the figure the database will charge. The screen still labels
 * its own arithmetic an estimate, because availability may move between the
 * search and the save.
 */
export interface AmendableProductRow {
  sku: string;
  name: string;
  packSize: string;
  priceTzs: number;
  available: number;
}

export async function getAmendableProducts(): Promise<AmendableProductRow[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await allRows((from, to) => supabase
    .from("product_shelf")
    .select("sku, display_name, pack_size_label, effective_price_tzs, available", { count: "exact" })
    .order("display_name").order("sku").range(from, to));

  if (error) throw new Error(`Could not read what can be added: ${error.message}`);

  // A view's columns are all nullable to the generated types, whatever the
  // underlying NOT NULL says. A row without a SKU could not be ordered anyway,
  // so it is dropped rather than asserted away.
  return (data ?? []).flatMap((row) =>
    row.sku && row.display_name
      ? [{
          sku: row.sku,
          name: row.display_name,
          packSize: row.pack_size_label ?? "",
          priceTzs: row.effective_price_tzs ?? 0,
          available: row.available ?? 0,
        }]
      : [],
  );
}
