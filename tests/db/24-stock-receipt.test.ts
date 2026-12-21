import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { EMAIL, ID, NAMES } from "./fixtures";
import { anonClient, PG, serviceClient, signIn } from "./support";

const db = serviceClient();

async function balance() {
  const { data, error } = await db.from("inventory")
    .select("on_hand, reserved, available")
    .eq("product_id", ID.productPublic).eq("location_code", "main").single();
  expect(error).toBeNull();
  return data!;
}

describe("keyed stock receipts", () => {
  it("records concurrent sends once and replays the original balance after later stock changes", async () => {
    const manager = await signIn(EMAIL.manager);
    const before = await balance();
    const receipt = {
      p_attempt_key: randomUUID(), p_product_id: ID.productPublic,
      p_quantity: 3, p_reference: NAMES.token + " H1 receipt",
    };
    const submit = () => manager.rpc("jojo_add_stock", receipt);
    const [first, retry] = await Promise.all([submit(), submit()]);
    expect(first.error).toBeNull();
    expect(retry.error).toBeNull();
    expect(first.data).toEqual({
      on_hand: before.on_hand + 3, reserved: before.reserved,
      available: before.on_hand - before.reserved + 3, added: 3,
    });
    expect(retry.data).toEqual(first.data);
    expect((await balance()).on_hand).toBe(before.on_hand + 3);

    const { data, error } = await db.from("inventory_movements")
      .select("kind, on_hand_delta, actor_admin_id")
      .eq("product_id", receipt.p_product_id).eq("reference", receipt.p_reference);
    expect(error).toBeNull();
    expect(data).toEqual([{ kind: "receipt", on_hand_delta: 3, actor_admin_id: ID.profileManager }]);

    // The same invoice text on a deliberately new receipt must still work.
    const next = await manager.rpc("jojo_add_stock", { ...receipt, p_attempt_key: randomUUID() });
    expect(next.error).toBeNull();
    const later = await submit();
    expect(later.error).toBeNull();
    expect(later.data).toEqual(first.data);
    expect((await balance()).on_hand).toBe(before.on_hand + 6);

    const changed = await manager.rpc("jojo_add_stock", { ...receipt, p_quantity: 4 });
    expect(changed.error?.code).toBe("22023");
    for (const caller of [anonClient(), await signIn(EMAIL.staff), await signIn(EMAIL.owner)]) {
      const denied = await caller.rpc("jojo_add_stock", receipt);
      expect(denied.error).not.toBeNull();
      expect(denied.data).toBeNull();
    }
    expect((await balance()).on_hand).toBe(before.on_hand + 6);
  });

  it("leaves no claim or stock change after a rejected receipt", async () => {
    const manager = await signIn(EMAIL.manager);
    const before = await balance();
    const receipt = {
      p_attempt_key: randomUUID(), p_product_id: ID.productPublic,
      p_quantity: 1, p_reference: NAMES.token + " H1 rollback",
    };
    const failed = await manager.rpc("jojo_add_stock", { ...receipt, p_product_id: randomUUID() });
    expect(failed.error?.code).toBe(PG.foreignKey);
    expect((await manager.rpc("jojo_add_stock", receipt)).error).toBeNull();
    expect((await balance()).on_hand).toBe(before.on_hand + 1);
  });
});
