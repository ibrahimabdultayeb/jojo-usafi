/**
 * BE-02: authored for the QA-01-approved serialized development run only.
 * No network fixture/credential is needed by npm test; this file is DB-only.
 * Each scenario owns a fresh run-token SKU. No inventory snapshot restore.
 */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { canonicalCheckoutIntent, type CheckoutIntent } from "@/lib/commerce/attempt";
import { placeAttemptRpc, placedOrderSchema, type PlacedOrder } from "@/lib/commerce/attempt-rpc";
import { serviceClient, anonClient, signIn, errorOf, PG } from "./support";
import { EMAIL, ID, NAMES, TEST_PHONE, ensureOwnerProfile } from "./fixtures";

const db = serviceClient();
let manager: SupabaseClient<Database>;
let nextProduct = 0;
const zoneSlug = NAMES.slug("be02-zone");

beforeAll(async () => {
  await ensureOwnerProfile();
  manager = await signIn(EMAIL.manager);
  expect((await db.from("delivery_zones").insert({
    slug: zoneSlug, name: `ZZ${NAMES.token} BE-02 fixture zone`, fee_tzs: 4000,
    notes: "BE-02 run-owned test fixture, not business data", active: true,
  })).error).toBeNull();
}, 120_000);

async function fixture(stock = 5) {
  const suffix = `BE02-${++nextProduct}`;
  const sku = NAMES.sku(suffix);
  const product = await db.from("products").insert({
    sku, slug: NAMES.slug(suffix.toLowerCase()), display_name: "BE-02 isolated fixture",
    family_id: ID.family, brand_id: ID.brand, category_id: ID.category,
    price_tzs: 10000, lifecycle: "active", storefront_visible: true,
  }).select("id").single();
  expect(product.error).toBeNull();
  const productId = product.data!.id;
  expect((await db.from("product_media").insert({
    product_id: productId, media_id: ID.mediaP1, role: "primary",
  })).error).toBeNull();
  expect((await manager.rpc("jojo_add_stock", {
    p_product_id: productId, p_quantity: stock, p_reference: "BE-02 fixture opening receipt",
  })).error).toBeNull();
  const intent = canonicalCheckoutIntent([{ sku, quantity: 2 }], {
    fullName: "BE-02 fixture shopper", phone: TEST_PHONE, zoneSlug,
    address: "BE-02 fixture address", paymentPreference: "cash_on_delivery", locale: "en",
  });
  return { sku, productId, intent, key: randomUUID(), stock };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;

async function place(key: string, intent: CheckoutIntent): Promise<PlacedOrder> {
  const result = await placeAttemptRpc(db, key, intent);
  expect(result.error).toBeNull();
  return placedOrderSchema.parse(result.data);
}
async function orderIds(f: Fixture) {
  const result = await db.from("order_items").select("order_id").eq("product_id", f.productId);
  expect(result.error).toBeNull();
  return [...new Set(result.data!.map(row => row.order_id))].sort();
}
async function reconcile(f: Fixture) {
  const balance = await db.from("inventory").select("on_hand, reserved, available")
    .eq("product_id", f.productId).eq("location_code", "main").single();
  const ledger = await db.from("inventory_movements").select("*").eq("product_id", f.productId);
  expect(balance.error).toBeNull();
  expect(ledger.error).toBeNull();
  expect(balance.data!.on_hand).toBe(ledger.data!.reduce((sum, row) => sum + row.on_hand_delta, 0));
  expect(balance.data!.reserved).toBe(ledger.data!.reduce((sum, row) => sum + row.reserved_delta, 0));
  expect(balance.data!.available).toBe(balance.data!.on_hand - balance.data!.reserved);
  return balance.data!;
}
async function assertOne(f: Fixture, placed: PlacedOrder) {
  expect(await orderIds(f)).toEqual([placed.order_id]);
  const order = await db.from("orders").select("id, total_tzs, subtotal_tzs").eq("id", placed.order_id).single();
  expect(order.error).toBeNull();
  expect(order.data).toMatchObject({ total_tzs: placed.total_tzs, subtotal_tzs: placed.subtotal_tzs });
  const movements = await db.from("inventory_movements").select("*").eq("order_id", placed.order_id);
  expect(movements.error).toBeNull();
  expect(movements.data).toHaveLength(1);
  expect(movements.data![0]).toMatchObject({
    product_id: f.productId, kind: "reservation", on_hand_delta: 0, reserved_delta: 2,
  });
  const events = await db.from("order_events").select("kind").eq("order_id", placed.order_id);
  expect(events.error).toBeNull();
  expect(events.data).toEqual([{ kind: "created" }]);
  expect(await reconcile(f)).toMatchObject({ reserved: 2 });
}
function saved(order: PlacedOrder) {
  return { ...order, replayed: false };
}

describe("checkout attempt replay", () => {
  it("serializes concurrent identical submissions into one order/reservation/event", async () => {
    const f = await fixture(2); // Only enough stock for one order; replay must not recheck it.
    const results = await Promise.all(Array.from({ length: 6 }, () =>
      placeAttemptRpc(serviceClient(), f.key, f.intent)));
    const orders = results.map(result => {
      expect(result.error).toBeNull();
      return placedOrderSchema.parse(result.data);
    });
    expect(orders.filter(row => !row.replayed)).toHaveLength(1);
    expect(orders.filter(row => row.replayed)).toHaveLength(5);
    for (const row of orders) expect(saved(row)).toEqual(saved(orders[0]));
    await assertOne(f, orders[0]);
  }, 60_000);

  it("replays a sequential retry and a canonically equivalent basket", async () => {
    const f = await fixture();
    const first = await place(f.key, f.intent);
    const retry = await place(f.key, { ...f.intent,
      items: [{ sku: f.sku.toLowerCase(), quantity: 1 }, { sku: f.sku, quantity: 1 }],
      note: " ", customerName: ` ${f.intent.customerName} `,
    });
    expect(first.replayed).toBe(false);
    expect(retry.replayed).toBe(true);
    expect(saved(retry)).toEqual(saved(first));
    await assertOne(f, retry);
  });

  it("recovers after a committed response is deliberately discarded", async () => {
    const f = await fixture();
    const discarded = await placeAttemptRpc(db, f.key, f.intent);
    expect(discarded.error).toBeNull();
    // The client does not consume the response body; read the DB for evidence only.
    const idsAfterCommit = await orderIds(f);
    expect(idsAfterCommit).toHaveLength(1);
    const recovered = await place(f.key, f.intent);
    expect(recovered.replayed).toBe(true);
    expect(recovered.order_id).toBe(idsAfterCommit[0]);
    await assertOne(f, recovered);
  });

  it("rejects changed intent with JC001 and does not leak or mutate the saved order", async () => {
    const f = await fixture();
    const first = await place(f.key, f.intent);
    for (const intent of [
      { ...f.intent, address: "Different fixture address" },
      { ...f.intent, items: [{ sku: f.sku, quantity: 1 }] },
      { ...f.intent, instructions: "Different fixture delivery instructions" },
      { ...f.intent, locale: "sw" as const },
    ]) {
      const result = await placeAttemptRpc(db, f.key, intent);
      expect(errorOf(result).code).toBe("JC001");
      expect(result.data).toBeNull();
    }
    expect(saved(await place(f.key, f.intent))).toEqual(saved(first));
    await assertOne(f, first);
  });

  it("resolves concurrent different payloads for one key as one success and one conflict", async () => {
    const f = await fixture();
    const results = await Promise.all([
      placeAttemptRpc(serviceClient(), f.key, f.intent),
      placeAttemptRpc(serviceClient(), f.key, { ...f.intent, note: "Different fixture note" }),
    ]);
    expect(results.filter(result => !result.error)).toHaveLength(1);
    expect(results.filter(result => result.error?.code === "JC001")).toHaveLength(1);
    const winner = placedOrderSchema.parse(results.find(result => !result.error)!.data);
    await assertOne(f, winner);
  }, 60_000);

  it("rolls back a failed placement and can retry the same key after stock arrives", async () => {
    const f = await fixture(1);
    const failed = await placeAttemptRpc(db, f.key, f.intent);
    expect(errorOf(failed).code).toBe(PG.checkViolation);
    expect(await orderIds(f)).toEqual([]);
    expect(await reconcile(f)).toMatchObject({ on_hand: 1, reserved: 0 });
    expect((await manager.rpc("jojo_add_stock", {
      p_product_id: f.productId, p_quantity: 2, p_reference: "BE-02 fixture replenishment",
    })).error).toBeNull();
    const placed = await place(f.key, f.intent);
    expect(placed.replayed).toBe(false); // Failed attempt left no completed binding.
    await assertOne(f, placed);
  });

  it("treats a different key as an intentional new order", async () => {
    const f = await fixture();
    const first = await place(f.key, f.intent);
    const nextKey = randomUUID();
    const second = await place(nextKey, f.intent);
    expect(second.order_id).not.toBe(first.order_id);
    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(false);
    expect(await orderIds(f)).toEqual([first.order_id, second.order_id].sort());
    for (const row of [first, second]) {
      const movements = await db.from("inventory_movements").select("kind, reserved_delta").eq("order_id", row.order_id);
      const events = await db.from("order_events").select("kind").eq("order_id", row.order_id);
      expect(movements.error).toBeNull();
      expect(events.error).toBeNull();
      expect(movements.data).toEqual([{ kind: "reservation", reserved_delta: 2 }]);
      expect(events.data).toEqual([{ kind: "created" }]);
    }
    expect(saved(await place(f.key, f.intent))).toEqual(saved(first));
    expect(saved(await place(nextKey, f.intent))).toEqual(saved(second));
    expect(await reconcile(f)).toMatchObject({ reserved: 4 });
  });

  it("returns the original price/name snapshot after catalogue and stock changes", async () => {
    const f = await fixture();
    const first = await place(f.key, f.intent);
    expect((await manager.from("products").update({
      price_tzs: 12000, display_name: "BE-02 changed fixture name",
    }).eq("id", f.productId)).error).toBeNull();
    expect((await manager.rpc("jojo_count_stock", {
      p_product_id: f.productId, p_counted: 2, p_reason: "BE-02 isolated fixture count",
    })).error).toBeNull();
    expect(await reconcile(f)).toMatchObject({ available: 0, reserved: 2 });
    const replay = await place(f.key, f.intent);
    expect(replay.replayed).toBe(true);
    expect(saved(replay)).toEqual(saved(first));
    await assertOne(f, replay);
    // This is not a blanket stock bypass: a NEW attempt still fails.
    expect(errorOf(await placeAttemptRpc(db, randomUUID(), f.intent)).code).toBe(PG.checkViolation);
    await assertOne(f, replay);
  });

  it("rejects anonymous and all authenticated callers even with a known key/payload", async () => {
    const f = await fixture();
    const first = await place(f.key, f.intent);
    const clients = [anonClient()];
    for (const email of [EMAIL.owner, EMAIL.manager, EMAIL.staff, EMAIL.nobody]) clients.push(await signIn(email));
    for (const client of clients) {
      const result = await placeAttemptRpc(client, f.key, f.intent);
      expect(errorOf(result).code).toBe(PG.insufficientPrivilege);
      expect(result.data).toBeNull();
    }
    await assertOne(f, first);
  }, 60_000);

  // Scenario 10: enable only with promotion/application of
  // supabase/deferred/checkout_attempt_cutover.sql and refreshed schema cache.
  // Preserve these assertions: skipped coverage is BLOCKED, never a pass.
  it.skip("BLOCKED: legacy keyless entry point removal awaits deferred cutover promotion", async () => {
    const f = await fixture();
    const result = await db.rpc("jojo_place_order", {
      p_items: f.intent.items, p_customer_name: f.intent.customerName,
      p_customer_phone_e164: f.intent.phoneE164, p_zone_slug: zoneSlug,
      p_delivery_address: f.intent.address, p_payment_preference: f.intent.paymentPreference,
    });
    expect(errorOf(result).code).toBe("PGRST202");
    expect(await orderIds(f)).toEqual([]);
    expect(await reconcile(f)).toMatchObject({ reserved: 0 });
  });
});
