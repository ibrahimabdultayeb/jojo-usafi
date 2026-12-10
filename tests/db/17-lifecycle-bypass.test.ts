import { placeScenarioOrder } from "./order-placement";
/**
 * BE-01. Authenticated runtime tests, NOT executed during implementation.
 * Run only after QA-01 and the forward migration, under the shared DB lease.
 * Uses a run-owned SKU with zero opening balance; never resets shared stock.
 * Order RPC parity uses the service caller + staff actor, matching server actions.
 * It is not a browser/server-action authentication test.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, TablesUpdate } from "@/lib/supabase/types";
import { serviceClient, signIn, errorOf, PG } from "./support";
import { EMAIL, ID, NAMES, TEST_PHONE, ensureOwnerProfile } from "./fixtures";

type Client = SupabaseClient<Database>;
const db = serviceClient();
const roles = ["owner", "manager", "staff"] as const;
type Role = typeof roles[number];
const clients = {} as Record<Role, Client>;
const actors = {} as Record<Role, string>;
const sku = NAMES.sku("BE01");
let productId: string;
let annotationOrderId: string;

async function stock() {
  const result = await db.from("inventory").select("*")
    .eq("product_id", productId).eq("location_code", "main").single();
  expect(result.error).toBeNull();
  expect(result.data).not.toBeNull();
  return result.data!;
}

async function order(id: string) {
  const result = await db.from("orders").select("*").eq("id", id).single();
  expect(result.error).toBeNull();
  expect(result.data).not.toBeNull();
  return result.data!;
}

async function movements(orderId?: string) {
  let query = db.from("inventory_movements").select("*").eq("product_id", productId).order("id");
  if (orderId) query = query.eq("order_id", orderId);
  const result = await query;
  expect(result.error).toBeNull();
  return result.data!;
}

async function events(orderId: string) {
  const result = await db.from("order_events").select("*").eq("order_id", orderId).order("id");
  expect(result.error).toBeNull();
  return result.data!;
}

async function place(quantity = 1) {
  const result = await placeScenarioOrder(db, {
    p_items: [{ sku, quantity }],
    p_customer_name: "BE-01 isolated fixture",
    p_customer_phone_e164: TEST_PHONE,
    p_zone_slug: NAMES.slug("zone"),
    p_delivery_address: "BE-01 fixture only",
    p_payment_preference: "cash_on_delivery",
  });
  expect(result.error).toBeNull();
  const id = (result.data as { order_id: string }).order_id;
  expect(id).toBeTruthy();
  return id;
}

async function reconcile() {
  const balance = await stock();
  const rows = await movements();
  expect(rows.reduce((n, row) => n + row.on_hand_delta, 0)).toBe(balance.on_hand);
  expect(rows.reduce((n, row) => n + row.reserved_delta, 0)).toBe(balance.reserved);
  expect(balance.available).toBe(balance.on_hand - balance.reserved);
}

beforeAll(async () => {
  await ensureOwnerProfile();
  for (const role of roles) {
    clients[role] = await signIn(EMAIL[role]);
    const actor = await clients[role].rpc("jojo_admin_id");
    expect(actor.error).toBeNull();
    expect(actor.data).toBeTruthy();
    actors[role] = actor.data!;
  }
  // Dedicated product, linked only to this run's existing fixture catalogue.
  const created = await db.from("products").insert({
    sku, slug: NAMES.slug("be01"), display_name: "BE-01 fixture",
    family_id: ID.family, brand_id: ID.brand, category_id: ID.category,
    price_tzs: 10000, lifecycle: "active", storefront_visible: true,
  }).select("id").single();
  expect(created.error).toBeNull();
  productId = created.data!.id;
  expect((await db.from("product_media").insert({
    product_id: productId, media_id: ID.mediaP1, role: "primary",
  })).error).toBeNull();
  // Also proves the definer RPC can INSERT a missing inventory row.
  expect((await clients.manager.rpc("jojo_add_stock", {
    p_product_id: productId, p_quantity: 30, p_reference: "BE-01 fixture receipt",
  })).error).toBeNull();
  annotationOrderId = await place();
  await reconcile();
}, 120_000);

describe.each(roles)("%s direct lifecycle boundary", (role) => {
  it("refuses each protected order column and leaves order/history/stock unchanged", async () => {
    const before = await order(annotationOrderId);
    const stockBefore = await stock();
    const eventsBefore = await events(annotationOrderId);
    const ledgerBefore = await movements();
    const now = new Date().toISOString();
    const patches: TablesUpdate<"orders">[] = [
      { state: "confirmed" },
      { payment_status: "paid" }, { payment_method: "cash" },
      { payment_reference: "BE01-forged" }, { paid_at: now },
      { cancellation_reason: "BE01-forged" }, { delivery_failure_reason: "BE01-forged" },
      { confirmed_at: now }, { preparing_at: now }, { dispatched_at: now },
      { completed_at: now }, { cancelled_at: now }, { failed_at: now },
      { reservation_released_at: now }, { reservation_expires_at: now },
      // Valid combined values must still be denied before CHECK constraints.
      { state: "completed", payment_status: "paid", payment_method: "cash",
        paid_at: now, completed_at: now },
      // Mixing an allowed annotation with a forbidden write is atomic.
      { staff_note: "must not persist", state: "confirmed" },
    ];
    for (const patch of patches) {
      const result = await clients[role].from("orders").update(patch).eq("id", annotationOrderId);
      expect(errorOf(result).code, Object.keys(patch).join(",")).toBe(PG.insufficientPrivilege);
    }
    expect(await order(annotationOrderId)).toEqual(before);
    expect(await stock()).toEqual(stockBefore);
    expect(await events(annotationOrderId)).toEqual(eventsBefore);
    expect(await movements()).toEqual(ledgerBefore);
  });

  it("preserves staff notes and the WhatsApp annotation timestamp", async () => {
    const before = await order(annotationOrderId);
    const history = await events(annotationOrderId);
    const ledger = await movements();
    const now = new Date().toISOString();
    const result = await clients[role].from("orders")
      .update({ staff_note: `BE-01 ${role}`, whatsapp_opened_at: now })
      .eq("id", annotationOrderId).select("id").single();
    expect(result.error).toBeNull();
    expect(result.data?.id).toBe(annotationOrderId);
    const after = await order(annotationOrderId);
    expect(after.staff_note).toBe(`BE-01 ${role}`);
    expect(Date.parse(after.whatsapp_opened_at!)).toBe(Date.parse(now));
    expect(after.state).toBe(before.state);
    expect(after.payment_status).toBe(before.payment_status);
    expect(await events(annotationOrderId)).toEqual(history);
    expect(await movements()).toEqual(ledger);
  });

  it("refuses stock updates, opening balances, upserts and deletion", async () => {
    const before = await stock();
    const ledger = await movements();
    for (const patch of [{ on_hand: before.on_hand + 1 }, { reserved: 0 },
      { on_hand: before.on_hand + 1, reserved: before.reserved + 1 }]) {
      expect(errorOf(await clients[role].from("inventory").update(patch)
        .eq("product_id", productId).eq("location_code", "main")).code).toBe(PG.insufficientPrivilege);
    }
    expect(errorOf(await clients[role].from("inventory").insert({
      product_id: productId, location_code: "be01", on_hand: 1, reserved: 0,
    })).code).toBe(PG.insufficientPrivilege);
    expect(errorOf(await clients[role].from("inventory").upsert({
      product_id: productId, location_code: "main", on_hand: before.on_hand + 1,
      reserved: before.reserved,
    }, { onConflict: "product_id,location_code" })).code).toBe(PG.insufficientPrivilege);
    expect(errorOf(await clients[role].from("inventory").delete()
      .eq("product_id", productId).eq("location_code", "main")).code).toBe(PG.insufficientPrivilege);
    expect(await stock()).toEqual(before);
    const extra = await db.from("inventory").select("product_id")
      .eq("product_id", productId).eq("location_code", "be01");
    expect(extra.error).toBeNull();
    expect(extra.data).toEqual([]);
    expect(await movements()).toEqual(ledger);
  });

  it("cannot call service-only order RPCs or supply a forged actor directly", async () => {
    const client = clients[role];
    const before = await order(annotationOrderId);
    const results = [
      await client.rpc("jojo_advance_order", {
        p_order_id: annotationOrderId, p_to_state: "confirmed", p_actor_admin_id: actors.owner,
      }),
      await client.rpc("jojo_cancel_order", { p_order_id: annotationOrderId, p_reason: "BE-01" }),
      await client.rpc("jojo_fail_delivery", {
        p_order_id: annotationOrderId, p_items_returned: false, p_reason: "BE-01",
      }),
      await client.rpc("jojo_amend_order", {
        p_order_id: annotationOrderId, p_items: [{ sku, quantity: 2 }], p_reason: "BE-01",
      }),
    ];
    for (const result of results) expect(errorOf(result).code).toBe(PG.insufficientPrivilege);
    expect(await order(annotationOrderId)).toEqual(before);
  });

  it("preserves service-mediated completion, payment, actors and ledger/event parity", async () => {
    const before = await stock();
    const id = await place(2);
    for (const state of ["confirmed", "preparing", "out_for_delivery"] as const) {
      expect((await db.rpc("jojo_advance_order", {
        p_order_id: id, p_to_state: state, p_actor_admin_id: actors[role],
      })).error).toBeNull();
    }
    // Failed completion must roll back both order and stock.
    const unpaid = await order(id);
    const reserved = await stock();
    const history = await events(id);
    const ledger = await movements(id);
    expect(errorOf(await db.rpc("jojo_advance_order", {
      p_order_id: id, p_to_state: "completed", p_actor_admin_id: actors[role],
      p_payment_method: "digital",
    })).code).toBe(PG.checkViolation);
    expect(await order(id)).toEqual(unpaid);
    expect(await stock()).toEqual(reserved);
    expect(await events(id)).toEqual(history);
    expect(await movements(id)).toEqual(ledger);

    const args = {
      p_order_id: id, p_to_state: "completed" as const, p_actor_admin_id: actors[role],
      p_payment_method: "digital" as const, p_payment_reference: `BE01-${role}`,
    };
    expect((await db.rpc("jojo_advance_order", args)).error).toBeNull();
    const paid = await order(id);
    expect(paid).toMatchObject({ state: "completed", payment_status: "paid",
      payment_method: "digital", payment_reference: `BE01-${role}` });
    expect(paid.paid_at).not.toBeNull();
    expect(paid.completed_at).not.toBeNull();
    expect(paid.reservation_released_at).not.toBeNull();
    expect(await stock()).toMatchObject({ on_hand: before.on_hand - 2, reserved: before.reserved });
    const rows = await movements(id);
    expect(rows).toHaveLength(2);
    expect(rows.find(row => row.kind === "reservation")).toMatchObject({
      on_hand_delta: 0, reserved_delta: 2,
    });
    expect(rows.find(row => row.kind === "sale")).toMatchObject({
      on_hand_delta: -2, reserved_delta: -2, actor_admin_id: actors[role], actor_type: "staff",
    });
    const recorded = await events(id);
    expect(recorded.filter(row => row.kind === "state_changed")).toHaveLength(4);
    expect(recorded.filter(row => row.kind === "payment_recorded")).toHaveLength(1);
    for (const row of recorded.filter(row => row.kind === "state_changed" || row.kind === "payment_recorded")) {
      expect(row.actor_admin_id).toBe(actors[role]);
      expect(row.actor_type).toBe("staff");
    }
    const replay = await db.rpc("jojo_advance_order", args);
    expect(replay.error).toBeNull();
    expect(replay.data).toMatchObject({ already: true });
    expect(await movements(id)).toEqual(rows);
    expect(await events(id)).toEqual(recorded);
    await reconcile();
  }, 60_000);

  it("preserves cancellation releases exactly once with the staff actor", async () => {
    const before = await stock();
    const id = await place();
    const args = { p_order_id: id, p_reason: "BE-01 fixture cancellation", p_actor_admin_id: actors[role] };
    expect((await db.rpc("jojo_cancel_order", args)).error).toBeNull();
    expect(await order(id)).toMatchObject({ state: "cancelled", cancellation_reason: args.p_reason });
    expect(await stock()).toMatchObject({ on_hand: before.on_hand, reserved: before.reserved });
    const rows = await movements(id);
    expect(rows).toHaveLength(2);
    expect(rows.find(row => row.kind === "reservation_release")).toMatchObject({
      on_hand_delta: 0, reserved_delta: -1, actor_admin_id: actors[role], actor_type: "staff",
    });
    const history = await events(id);
    expect(history.filter(row => row.kind === "cancelled")).toHaveLength(1);
    expect(history.find(row => row.kind === "cancelled")).toMatchObject({
      to_state: "cancelled", actor_admin_id: actors[role], actor_type: "staff",
    });
    const replay = await db.rpc("jojo_cancel_order", args);
    expect(replay.error).toBeNull();
    expect(replay.data).toMatchObject({ already: true });
    expect(await movements(id)).toEqual(rows);
    expect(await events(id)).toEqual(history);
    await reconcile();
  });
  it("preserves amendment and failed-delivery loss with matching actors and deltas", async () => {
    const before = await stock();
    const id = await place();
    expect((await db.rpc("jojo_amend_order", {
      p_order_id: id, p_items: [{ sku, quantity: 2 }],
      p_reason: "BE-01 fixture amendment", p_actor_admin_id: actors[role],
    })).error).toBeNull();
    expect(await stock()).toMatchObject({ on_hand: before.on_hand, reserved: before.reserved + 2 });
    const amended = (await events(id)).filter(row => row.kind === "order_amended");
    expect(amended).toHaveLength(1);
    expect(amended[0]).toMatchObject({ actor_admin_id: actors[role], actor_type: "staff" });
    const reservations = await movements(id);
    expect(reservations).toHaveLength(2);
    expect(reservations.filter(row => row.kind === "reservation")).toHaveLength(2);
    expect(reservations.reduce((n, row) => n + row.reserved_delta, 0)).toBe(2);
    expect(reservations.find(row => row.actor_admin_id === actors[role])).toMatchObject({
      on_hand_delta: 0, reserved_delta: 1, actor_type: "staff",
    });
    for (const state of ["confirmed", "preparing", "out_for_delivery"] as const) {
      expect((await db.rpc("jojo_advance_order", {
        p_order_id: id, p_to_state: state, p_actor_admin_id: actors[role],
      })).error).toBeNull();
    }
    expect((await db.rpc("jojo_fail_delivery", {
      p_order_id: id, p_items_returned: false, p_reason: "BE-01 fixture loss",
      p_actor_admin_id: actors[role],
    })).error).toBeNull();
    expect(await order(id)).toMatchObject({
      state: "delivery_failed", payment_status: "unpaid", delivery_failure_reason: "BE-01 fixture loss",
    });
    expect(await stock()).toMatchObject({ on_hand: before.on_hand - 2, reserved: before.reserved });
    const losses = (await movements(id)).filter(row => row.kind === "damage_loss");
    expect(losses).toHaveLength(1);
    expect(losses[0]).toMatchObject({
      on_hand_delta: -2, reserved_delta: 0, actor_admin_id: actors[role], actor_type: "staff",
    });
    const releases = (await movements(id)).filter(row => row.kind === "reservation_release");
    expect(releases).toHaveLength(1);
    expect(releases[0]).toMatchObject({ on_hand_delta: 0, reserved_delta: -2, actor_admin_id: actors[role], actor_type: "staff" });
    const failures = (await events(id)).filter(row => row.kind === "delivery_failed");
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({ actor_admin_id: actors[role], actor_type: "staff" });
    await reconcile();
  }, 60_000);

});

describe.each(roles)("%s stock RPC permissions and parity", (role) => {
  it("permits only managers/owners and keeps the complete ledger balanced", async () => {
    const before = await stock();
    const ledger = await movements();
    const receipt = await clients[role].rpc("jojo_add_stock", {
      p_product_id: productId, p_quantity: 3, p_reference: `BE01-${role}`,
    });
    if (role === "staff") {
      expect(errorOf(receipt).code).toBe(PG.insufficientPrivilege);
      expect(errorOf(await clients[role].rpc("jojo_count_stock", {
        p_product_id: productId, p_counted: before.on_hand + 1, p_reason: "BE01",
      })).code).toBe(PG.insufficientPrivilege);
      expect(await stock()).toEqual(before);
      expect(await movements()).toEqual(ledger);
      return;
    }
    expect(receipt.error).toBeNull();
    expect(await stock()).toMatchObject({ on_hand: before.on_hand + 3, reserved: before.reserved });
    const added = (await movements()).filter(row => !ledger.some(old => old.id === row.id));
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ kind: "receipt", on_hand_delta: 3, reserved_delta: 0,
      actor_admin_id: actors[role], actor_type: "staff", on_hand_after: before.on_hand + 3 });
    const counted = await clients[role].rpc("jojo_count_stock", {
      p_product_id: productId, p_counted: before.on_hand + 2, p_reason: "BE-01 fixture count",
    });
    expect(counted.error).toBeNull();
    const changes = (await movements()).filter(row => !ledger.some(old => old.id === row.id));
    expect(changes).toHaveLength(2);
    expect(changes.find(row => row.kind === "stock_count")).toMatchObject({
      on_hand_delta: -1, reserved_delta: 0, actor_admin_id: actors[role], actor_type: "staff",
      on_hand_after: before.on_hand + 2, reserved_after: before.reserved,
    });
    const unchanged = await clients[role].rpc("jojo_count_stock", {
      p_product_id: productId, p_counted: before.on_hand + 2, p_reason: "BE-01 unchanged",
    });
    expect(unchanged.error).toBeNull();
    expect(unchanged.data).toMatchObject({ changed: false, delta: 0 });
    expect(await movements()).toHaveLength(ledger.length + 2);
    await reconcile();
  });
});
