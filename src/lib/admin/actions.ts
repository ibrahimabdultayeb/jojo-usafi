"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { isMoneyTzs } from "@/lib/domain/money";
import { parseStockInput } from "@/lib/domain/inventory";
import { authorize } from "./authorize";
import { adminCopy } from "./locale";
import { fill, type Dictionary } from "@/lib/i18n";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";
import type { OrderStateValue, PaymentMethodValue } from "@/lib/supabase/types";

/**
 * Every write a staff member can make, as one authorised server action each.
 *
 * The shape is the same throughout:
 *
 *   authorize(capability)          who is this, and may they?
 *     → call the tested operation  the database does the work
 *       → revalidate              the screens that now say something stale
 *
 * NOTHING HERE DOES ARITHMETIC. Reservation maths, transition legality and the
 * payment rules all live in the SQL functions Build 08 proved, so a second
 * implementation cannot drift from the first. These actions decide only WHO may
 * ask, and translate the database's refusal into a sentence.
 *
 * The order operations need the service-role key because they write across
 * orders, inventory and two ledgers in one transaction. That key never leaves
 * the server, and it is only reached after `authorize()` has already said yes.
 */

export interface ActionResult {
  readonly ok: boolean;
  readonly message: string;
  readonly updatedAt?: string;
  readonly uncertain?: boolean;
}

const failed = (message: string): ActionResult => ({ ok: false, message });
const done = (message: string): ActionResult => ({ ok: true, message });

/**
 * Database messages are already written for a person. Show them as they are
 * (they are English; the database owns that wording). The one constraint name
 * that is NOT a sentence is replaced with the admin's own words.
 */
function readable(error: { message: string }, t?: Dictionary["admin"]["messages"]): string {
  if (error.message.includes("orders_dispatch_requires_stock_reservation")) {
    return t?.writtenOff ?? "The items were written off. Cancel this order before arranging a replacement.";
  }
  return error.message.replace(/^INSUFFICIENT_STOCK:\s*/, "");
}

/** The action messages (orders, products, stock, zones) in the admin's language (ADMIN-I18N). */
async function messageCopy() {
  return (await adminCopy()).admin.messages;
}

function refreshOrder(orderId: string): void {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
  revalidateTag("catalogue");
}

/* ------------------------------------------------------------------ orders */

export async function advanceOrderAction(
  orderId: string,
  toState: OrderStateValue,
  failedAt?: string,
): Promise<ActionResult> {
  const auth = await authorize("orders.advance");
  if (!auth.ok) return failed(auth.message);

  const db = getServiceRoleSupabase();
  const { data, error } = toState === "out_for_delivery"
    ? await db.rpc("jojo_dispatch_order", {
        p_order_id: orderId, p_actor_admin_id: auth.staff.adminId, p_failed_at: failedAt,
      })
    : await db.rpc("jojo_advance_order", {
        p_order_id: orderId, p_to_state: toState, p_actor_admin_id: auth.staff.adminId,
      });

  const t = await messageCopy();
  if (error) return failed(readable(error, t));
  refreshOrder(orderId);

  const result = data as { order_number: string; already: boolean };
  return done(fill(result.already ? t.already : t.updated, { order: result.order_number }));
}

export async function completeOrderAction(
  orderId: string,
  method: PaymentMethodValue,
  reference: string,
): Promise<ActionResult> {
  const auth = await authorize("orders.recordPayment");
  if (!auth.ok) return failed(auth.message);

  // Completion and payment are ONE call, because they are one transaction in
  // the database. Recording the payment first and hoping completion follows
  // would leave a paid order that never completed if the second call failed.
  const { data, error } = await getServiceRoleSupabase().rpc("jojo_advance_order", {
    p_order_id: orderId,
    p_to_state: "completed",
    p_actor_admin_id: auth.staff.adminId,
    p_payment_method: method,
    p_payment_reference: reference.trim() || undefined,
  });

  const t = await messageCopy();
  if (error) return failed(readable(error, t));
  refreshOrder(orderId);

  const result = data as { order_number: string; sold: number };
  return done(fill(t.completed, { order: result.order_number, count: result.sold }));
}

export async function cancelOrderAction(
  orderId: string,
  reason: string,
): Promise<ActionResult> {
  const auth = await authorize("orders.cancel");
  if (!auth.ok) return failed(auth.message);

  const { data, error } = await getServiceRoleSupabase().rpc("jojo_cancel_order", {
    p_order_id: orderId,
    p_reason: reason,
    p_actor_admin_id: auth.staff.adminId,
    p_actor_label: auth.staff.name,
  });

  const t = await messageCopy();
  if (error) return failed(readable(error, t));
  refreshOrder(orderId);

  const result = data as { order_number: string; released: number; already: boolean };
  return done(result.already
    ? fill(t.alreadyCancelled, { order: result.order_number })
    : fill(t.cancelled, { order: result.order_number, count: result.released }));
}

export async function failDeliveryAction(
  orderId: string,
  itemsReturned: boolean,
  reason: string,
): Promise<ActionResult> {
  const auth = await authorize("orders.cancel");
  if (!auth.ok) return failed(auth.message);

  const { data, error } = await getServiceRoleSupabase().rpc("jojo_fail_delivery", {
    p_order_id: orderId,
    p_items_returned: itemsReturned,
    p_reason: reason,
    p_actor_admin_id: auth.staff.adminId,
  });

  const t = await messageCopy();
  if (error) return failed(readable(error, t));
  refreshOrder(orderId);

  const result = data as { order_number: string; lost: number; already: boolean };
  if (result.already) return done(fill(t.alreadyFailed, { order: result.order_number }));
  return done(itemsReturned
    ? fill(t.failedHeld, { order: result.order_number })
    : fill(t.failedLost, { order: result.order_number, count: result.lost }));
}

/* -------------------------------------------------------------- amendment */

export interface AmendLine {
  readonly sku: string;
  readonly quantity: number;
}

/**
 * Change what is in an order, before it leaves.
 *
 * The whole final list goes to the database, not a diff: the caller says what
 * the order should now contain and `jojo_amend_order` works out what that means
 * for stock. No arithmetic happens here — not the totals, not the reservation
 * delta, not whether there is enough. A second implementation of any of those
 * is a second answer waiting to disagree with the first.
 */
export async function amendOrderAction(
  orderId: string,
  lines: readonly AmendLine[],
  reason: string,
): Promise<ActionResult> {
  const auth = await authorize("orders.advance");
  if (!auth.ok) return failed(auth.message);
  const t = await messageCopy();

  if (reason.trim().length === 0) {
    return failed(t.amendReason);
  }
  if (lines.length === 0) {
    return failed(t.amendEmpty);
  }
  if (lines.some((line) => !Number.isInteger(line.quantity) || line.quantity < 1)) {
    return failed(t.amendWhole);
  }

  const { data, error } = await getServiceRoleSupabase().rpc("jojo_amend_order", {
    p_order_id: orderId,
    p_items: lines.map((line) => ({ sku: line.sku, quantity: line.quantity })),
    p_reason: reason.trim(),
    p_actor_admin_id: auth.staff.adminId,
  });

  if (error) return failed(readable(error, t));
  refreshOrder(orderId);

  const result = data as {
    order_number: string;
    added: number;
    changed: number;
    removed: number;
    total_tzs: number;
  };

  const parts: string[] = [];
  if (result.added) parts.push(fill(t.partAdded, { count: result.added }));
  if (result.changed) parts.push(fill(t.partChanged, { count: result.changed }));
  if (result.removed) parts.push(fill(t.partRemoved, { count: result.removed }));

  return done(fill(t.amended, {
    order: result.order_number,
    parts: parts.length ? ` — ${parts.join(", ")}` : "",
    total: result.total_tzs.toLocaleString("en-TZ"),
  }));
}

/* ---------------------------------------------------------------- products */

export interface ProductPatch {
  priceTzs: number;
  offerPriceTzs: number | null;
  storefrontVisible: boolean;
  featured: boolean;
  bestSeller: boolean;
  lifecycle: "active" | "hidden" | "archived";
}

export async function saveProductAction(
  productId: string,
  patch: ProductPatch,
  expectedUpdatedAt?: string,
): Promise<ActionResult> {
  const auth = await authorize("products.editPricing");
  if (!auth.ok) return failed(auth.message);
  const t = await messageCopy();

  if (!isMoneyTzs(patch.priceTzs)) {
    return failed(t.wholePrice);
  }
  if (patch.offerPriceTzs !== null && (!isMoneyTzs(patch.offerPriceTzs) || patch.offerPriceTzs >= patch.priceTzs)) {
    return failed(t.offerLower);
  }

  // Written through the CALLER'S session, not the service role: the product
  // policies already say Owner and Manager only, so this is RLS enforcing the
  // rule rather than the application asserting it a second time.
  if (!expectedUpdatedAt) return failed(t.reloadProduct);
  const supabase = await getServerSupabase();
  const { data: rows, error } = await supabase
    .from("products")
    .update({
      price_tzs: patch.priceTzs,
      offer_price_tzs: patch.offerPriceTzs,
      storefront_visible: patch.storefrontVisible,
      featured: patch.featured,
      best_seller: patch.bestSeller,
      lifecycle: patch.lifecycle,
    })
    .eq("id", productId)
    .eq("updated_at", expectedUpdatedAt)
    .select("id, updated_at");

  if (error) return failed(readable(error, t));
  if (!rows?.length) return failed(t.conflict);

  // The database writes the changed fields atomically with this update.

  // The shelf is cached for five minutes; a price change must not wait.
  revalidateTag("catalogue");
  revalidatePath("/admin/products");

  revalidatePath("/admin", "layout");
  return { ok: true, message: t.saved, updatedAt: rows[0].updated_at };
}

/* ------------------------------------------------------------------- stock */

export async function addStockAction(
  productId: string,
  quantity: number,
  reference: string,
  attemptKey: string,
): Promise<ActionResult> {
  const auth = await authorize("products.editStock");
  if (!auth.ok) return failed(auth.message);

  // Never let a missing key fall through to the legacy unkeyed RPC.
  if (!attemptKey) return failed((await adminCopy()).adminProduct.saveFailed);
  const parsed = parseStockInput(String(quantity), "add");
  if (!parsed.ok) return failed(parsed.reason);

  const supabase = await getServerSupabase();
  const { data, error, status } = await supabase.rpc("jojo_add_stock", {
    p_attempt_key: attemptKey,
    p_product_id: productId,
    p_quantity: quantity,
    p_reference: reference.trim(),
  });

  // A transport failure can arrive after the database already committed.
  if (status === 0 || status === 408 || status >= 500 || (!error && !data)) {
    return { ok: false, uncertain: true, message: (await adminCopy()).adminProduct.receiptUncertain };
  }
  if (error) return failed(readable(error));
  revalidateTag("catalogue");
  revalidatePath("/admin/products");

  revalidatePath("/admin", "layout");
  const result = data as { available: number };
  return done(fill((await messageCopy()).stockAdded, { count: result.available }));
}

export async function countStockAction(
  productId: string,
  counted: number,
  reason: string,
): Promise<ActionResult> {
  const auth = await authorize("products.editStock");
  if (!auth.ok) return failed(auth.message);

  const parsed = parseStockInput(String(counted), "count");
  if (!parsed.ok) return failed(parsed.reason);
  const t = await messageCopy();
  if (!reason.trim()) return failed(t.countReason);

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_count_stock", {
    p_product_id: productId,
    p_counted: counted,
    p_reason: reason,
  });

  if (error) return failed(readable(error));
  revalidateTag("catalogue");
  revalidatePath("/admin/products");

  revalidatePath("/admin", "layout");
  const result = data as { available: number; delta: number; changed: boolean };
  return done(result.changed
    ? fill(t.counted, { delta: `${result.delta > 0 ? "+" : ""}${result.delta}`, count: result.available })
    : t.countMatched);
}

/* ---------------------------------------------------------- delivery zones */

export interface ZonePatch {
  name: string;
  feeTzs: number;
  freeDelivery: boolean;
  active: boolean;
  sortPriority: number;
}

function zoneSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function saveZoneAction(
  zoneId: string | null,
  patch: ZonePatch,
  expectedUpdatedAt?: string,
  activate = false,
): Promise<ActionResult> {
  const auth = await authorize("delivery.manage");
  if (!auth.ok) return failed(auth.message);

  const t = await messageCopy();
  if (zoneId && !expectedUpdatedAt) return failed(t.reloadZone);
  const name = patch.name.trim();
  if (name.length < 2) return failed(t.zoneName);
  if (name.length > 60) return failed(t.zoneNameLong);

  // A free area charges nothing. The database has the same CHECK, but saying it
  // here means the operator sees a sentence rather than a constraint name.
  const fee = patch.freeDelivery ? 0 : patch.feeTzs;
  if (!isMoneyTzs(fee)) return failed(t.zoneFee);
  if (!Number.isInteger(patch.sortPriority) || patch.sortPriority < 0 || patch.sortPriority > 2_147_483_647) {
    return failed(t.zonePosition);
  }

  const supabase = await getServerSupabase();
  const row = {
    name,
    fee_tzs: fee,
    free_delivery: patch.freeDelivery,
    active: zoneId ? patch.active : false,
    sort_priority: patch.sortPriority,
  };

  // The ordinary edit path can switch a zone off but cannot activate one.
  const { active, ...details } = row;
  const update = activate ? { active: true } : active ? details : row;
  const { data: rows, error } = zoneId
    ? await supabase.from("delivery_zones").update(update).eq("id", zoneId).eq("updated_at", expectedUpdatedAt!).select("id, updated_at")
    : await supabase.from("delivery_zones").insert({ ...row, slug: zoneSlug(name) }).select("id");

  if (error) return failed(readable(error, t));

  if (!rows?.length) return failed(t.conflict);

  revalidatePath("/admin/more/delivery-zones");
  revalidatePath("/checkout");
  revalidatePath("/sw/checkout");
  revalidatePath("/contact");
  revalidatePath("/sw/contact");

  return done(zoneId ? t.saved : fill(t.zoneAdded, { name }));
}
