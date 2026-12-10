import { expect, it } from "vitest";
import { serviceClient, signIn, anonClient, PG } from "./support";
import { EMAIL, ID, TEST_PHONE } from "./fixtures";

it("ADM-04: own-order customers cannot read notes; staff CRUD, timestamps and anon denial hold", async () => {
  const db = serviceClient();
  const customer = await signIn(EMAIL.nobody);
  const staff = await signIn(EMAIL.staff);
  const user = (await customer.auth.getUser()).data.user!;
  const staffUser = (await staff.auth.getUser()).data.user!;
  const before = await db.from("customers").select("auth_user_id").eq("id", ID.customer).single();
  expect(before.error).toBeNull();
  expect((await db.from("customers").update({ auth_user_id: user.id }).eq("id", ID.customer)).error).toBeNull();
  try {
    const order = await db.from("orders").insert({
      customer_id: ID.customer, customer_name: "ADM-04 LOCAL fixture",
      customer_phone_e164: TEST_PHONE, delivery_zone_name: "LOCAL fixture",
      delivery_address: "LOCAL fixture", delivery_fee_tzs: 0, subtotal_tzs: 0,
      discount_tzs: 0, total_tzs: 0, payment_preference: "cash_on_delivery",
    }).select("id").single();
    expect(order.error).toBeNull();
    const id = order.data!.id;
    const own = await customer.from("orders").select("*").eq("id", id).single();
    expect(own.error).toBeNull();
    expect(own.data).not.toHaveProperty("staff_note");
    expect((await customer.from("orders").select("staff_note").eq("id", id)).error).not.toBeNull();
    const inserted = await staff.from("order_staff_notes").insert({
      order_id: id, note: "Private staff text", updated_by: staffUser.id,
    }).select("*").single();
    expect(inserted.error).toBeNull();
    const stamp = inserted.data!.updated_at;
    const hidden = await customer.from("order_staff_notes").select("*").eq("order_id", id);
    expect(hidden.error).toBeNull();
    expect(hidden.data).toEqual([]);
    expect((await customer.from("order_staff_notes").insert({ order_id: id, note: "forged" })).error?.code).toBe(PG.insufficientPrivilege);
    expect((await anonClient().from("order_staff_notes").select("*")).error?.code).toBe(PG.insufficientPrivilege);
    expect((await staff.from("order_staff_notes").insert({ order_id: id, note: "race" })).error?.code).toBe(PG.uniqueViolation);
    expect((await staff.from("order_staff_notes").update({ note: "x".repeat(2001) }).eq("order_id", id)).error?.code).toBe(PG.checkViolation);
    const changed = await staff.from("order_staff_notes").update({ note: "Edited" })
      .eq("order_id", id).eq("updated_at", stamp).select("*").single();
    expect(changed.error).toBeNull();
    expect(changed.data!.updated_at).not.toBe(stamp);
    const stale = await staff.from("order_staff_notes").delete().eq("order_id", id).eq("updated_at", stamp).select("*");
    expect(stale.error).toBeNull();
    expect(stale.data).toEqual([]);
    const read = await staff.from("order_staff_notes").select("*").eq("order_id", id).single();
    expect(read.data?.note).toBe("Edited");
    const cleared = await staff.from("order_staff_notes").delete()
      .eq("order_id", id).eq("updated_at", changed.data!.updated_at).select("order_id");
    expect(cleared.error).toBeNull();
    expect(cleared.data).toEqual([{ order_id: id }]);
  } finally {
    expect((await db.from("customers").update({ auth_user_id: before.data!.auth_user_id }).eq("id", ID.customer)).error).toBeNull();
  }
});
