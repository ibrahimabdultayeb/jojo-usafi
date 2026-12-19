import { expect, it } from "vitest";
import { anonClient, serviceClient, signIn } from "./support";
import { EMAIL, ID, NAMES, SKU } from "./fixtures";

it("only touches the signed-in active profile and throttles repeat calls", async () => {
  const db = serviceClient();
  const staff = await signIn(EMAIL.staff);
  const read = async (id: string) => {
    const row = await db.from("admin_profiles").select("last_seen_at").eq("id", id).single();
    expect(row.error).toBeNull();
    return row.data!.last_seen_at;
  };
  const other = await read(ID.profileManager);
  expect((await anonClient().rpc("jojo_touch_staff")).error).toBeTruthy();
  expect((await staff.rpc("jojo_touch_staff")).error).toBeNull();
  const first = await read(ID.profileStaff);
  expect(first).toBeTruthy();
  expect((await staff.rpc("jojo_touch_staff")).error).toBeNull();
  expect(await read(ID.profileStaff)).toBe(first);
  expect(await read(ID.profileManager)).toBe(other);
});

it("captures only changed fields with product identity and both values", async () => {
  const manager = await signIn(EMAIL.manager);
  const db = serviceClient();
  const { data } = await db.from("products").select("featured").eq("id", ID.productPublic).single();
  const previous = data!.featured;
  const save = await manager.from("products").update({ featured: !previous }).eq("id", ID.productPublic);
  expect(save.error).toBeNull();
  const event = await db.from("audit_events").select("changed_fields, before_data, after_data, actor_admin_id")
    .eq("entity_key", SKU.public).eq("action", "product.updated").order("occurred_at", { ascending: false }).limit(1).single();
  expect(event.data).toEqual({ changed_fields: ["featured"], before_data: { featured: previous },
    after_data: { featured: !previous }, actor_admin_id: ID.profileManager });
});

it("requires a separate activation after creating a delivery zone", async () => {
  const owner = await signIn(EMAIL.owner);
  const zone = { slug: NAMES.slug("review"), name: NAMES.sku("Review") };
  expect((await owner.from("delivery_zones").insert({ ...zone, active: true })).error?.code).toBe("42501");
  const create = await owner.from("delivery_zones").insert(zone).select("active").single();
  expect(create.data?.active).toBe(false);
  const activate = await owner.from("delivery_zones").update({ active: true }).eq("slug", zone.slug).select("active").single();
  expect(activate.data?.active).toBe(true);
});
