/**
 * ADM-02 authored only. Execute after Lead applies the migration, through the
 * approved leased QA harness. Uses run-owned fixtures; no broad cleanup/restore.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { fingerprint } from "@/lib/domain/sync";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/types";
import { serviceClient, anonClient, signIn } from "./support";
import { EMAIL, ID, NAMES, ensureOwnerProfile } from "./fixtures";

const db = serviceClient();
let manager: SupabaseClient<Database>;
let owner: SupabaseClient<Database>;
let staff: SupabaseClient<Database>;
let nobody: SupabaseClient<Database>;
let seq = 0;
beforeAll(async () => {
  await ensureOwnerProfile();
  [manager, owner, staff, nobody] = await Promise.all(
    [EMAIL.manager, EMAIL.owner, EMAIL.staff, EMAIL.nobody].map(email => signIn(email)),
  );
}, 120_000);

async function fixture(field = "priceTzs", value: Json = 12000, base = true) {
  const suffix = "ADM02-" + ++seq;
  const sku = NAMES.sku(suffix);
  const product = await db.from("products").insert({
    sku, slug: NAMES.slug(suffix.toLowerCase()), display_name: "ADM-02 owned fixture",
    family_id: ID.family, brand_id: ID.brand, category_id: ID.category,
    price_tzs: 11000, lifecycle: "draft", storefront_visible: false,
  }).select("id").single();
  expect(product.error).toBeNull();
  if (base) expect((await db.from("sync_events").insert({
    source: "system", direction: "sheet_to_db", operation: "upsert",
    entity_table: "products", entity_key: sku, entity_id: product.data!.id,
    field_changes: { base: { priceTzs: 10000, displayName: "Earlier base" } },
    fingerprint: "fixture", idempotency_key: NAMES.slug(suffix + "-base"),
    status: "applied", applied_at: new Date().toISOString(),
  })).error).toBeNull();
  const conflict = await db.from("sync_conflicts").insert({
    entity_table: "products", entity_key: sku, field, sheet_value: value, db_value: 11000,
  }).select("id").single();
  expect(conflict.error).toBeNull();
  return { sku, productId: product.data!.id, id: conflict.data!.id };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
const settle = (client: SupabaseClient<Database>, f: Fixture, choice = "sheet", expected: Json = 11000) =>
  client.rpc("jojo_resolve_sheet_conflict", {
    p_conflict_id: f.id, p_choice: choice, p_expected_value: expected,
  });
async function state(f: Fixture) {
  const [p, c, e, s, a] = await Promise.all([
    db.from("products").select("price_tzs, display_name").eq("id", f.productId).single(),
    db.from("sync_conflicts").select("resolution, resolved_by").eq("id", f.id).single(),
    db.from("sync_events").select("field_changes").eq("idempotency_key", "resolve:" + f.id),
    db.from("sync_state").select("db_fingerprint, sheet_fingerprint, version").eq("entity_table", "products").eq("entity_key", f.sku),
    db.from("audit_events").select("actor_admin_id, after_data").eq("entity_key", f.sku).eq("action", "catalogue.conflict_resolved"),
  ]);
  for (const r of [p,c,e,s,a]) expect(r.error).toBeNull();
  return { product: p.data!, conflict: c.data!, events: e.data!, sync: s.data!, audit: a.data! };
}
async function unchanged(f: Fixture) {
  expect(await state(f)).toMatchObject({
    product: { price_tzs: 11000 }, conflict: { resolution: "pending", resolved_by: null },
    events: [], sync: [], audit: [],
  });
}
describe("ADM-02 atomic Sheet conflict settlement", () => {
  it("records the same fingerprint as TypeScript, including UTF-16 and trim", async () => {
    const value = "  Kiswahili: safi 🧼\u00a0";
    const f = await fixture("displayName", value);
    expect((await settle(manager, f, "sheet", "ADM-02 owned fixture")).error).toBeNull();
    const event = await db.from("sync_events").select("fingerprint, field_changes")
      .eq("idempotency_key", "resolve:" + f.id).single();
    expect(event.error).toBeNull();
    const base = (event.data!.field_changes as { base: Record<string, unknown> }).base;
    expect(event.data!.fingerprint).toBe(fingerprint(base));
  });
  it("resolves existing relationship names but refuses unknown names atomically", async () => {
    const brand = await db.from("brands").select("name").eq("id", ID.brand).single();
    expect(brand.error).toBeNull();
    const valid = await fixture("brandName", brand.data!.name);
    expect((await settle(manager, valid, "sheet", brand.data!.name)).error).toBeNull();
    const invalid = await fixture("brandName", NAMES.slug("missing-brand"));
    expect((await settle(manager, invalid, "sheet", brand.data!.name)).error?.code).toBe("P0002");
    await unchanged(invalid);
  });

  it.each(["sheet", "database"])("commits %s with session actor, base, state and audit", async choice => {
    const f = await fixture();
    expect((await settle(manager, f, choice)).error).toBeNull();
    const saved = await state(f);
    expect(saved.product.price_tzs).toBe(choice === "sheet" ? 12000 : 11000);
    expect(saved.conflict).toEqual({ resolution: choice === "sheet" ? "sheet_wins" : "db_wins", resolved_by: ID.profileManager });
    expect(saved.events).toEqual([{ field_changes: { base: { priceTzs: 12000, displayName: "Earlier base" }, conflict_id: f.id } }]);
    expect(saved.sync).toEqual([{ db_fingerprint: null, sheet_fingerprint: null, version: 1 }]);
    expect(saved.audit).toHaveLength(1);
    expect(saved.audit[0].actor_admin_id).toBe(ID.profileManager);
    expect((await settle(manager, f, choice)).error?.code).toBe("SC002");
    expect((await state(f)).audit).toHaveLength(1);
  });
  it("accepts Owner and refuses staff, nonstaff, anonymous and service callers", async () => {
    const f = await fixture();
    for (const client of [staff, nobody]) expect((await settle(client, f)).error?.code).toBe("SC001");
    for (const client of [anonClient(), db]) expect((await settle(client, f)).error?.code).toBe("42501");
    await unchanged(f);
    expect((await settle(owner, f)).error).toBeNull();
  });
  it("refuses a disabled Manager even with an existing session", async () => {
    const f = await fixture();
    expect((await db.from("admin_profiles").update({ active: false }).eq("id", ID.profileManager)).error).toBeNull();
    try {
      expect((await settle(manager, f)).error?.code).toBe("SC001");
      await unchanged(f);
    } finally {
      expect((await db.from("admin_profiles").update({ active: true }).eq("id", ID.profileManager)).error).toBeNull();
    }
  });
  it("refuses stale displayed values, then accepts a refreshed choice", async () => {
    const f = await fixture();
    expect((await settle(manager, f, "sheet", 10000)).error?.code).toBe("SC003");
    await unchanged(f);
    expect((await settle(manager, f)).error).toBeNull();
  });
  it("serialises opposing choices: exactly one winner and one closed refusal", async () => {
    const f = await fixture();
    const results = await Promise.all([settle(owner, f, "sheet"), settle(manager, f, "database")]);
    expect(results.filter(r => !r.error)).toHaveLength(1);
    expect(results.find(r => r.error)?.error?.code).toBe("SC002");
    const saved = await state(f);
    expect(saved.product.price_tzs).toBe(saved.conflict.resolution === "sheet_wins" ? 12000 : 11000);
    expect(saved.audit).toHaveLength(1);
    expect(saved.events).toHaveLength(1);
  });
  it("preserves a previous keep-shop base while settling a second field", async () => {
    const f = await fixture();
    expect((await settle(manager, f, "database")).error).toBeNull();
    const c = await db.from("sync_conflicts").insert({
      entity_table: "products", entity_key: f.sku, field: "displayName",
      sheet_value: "Sheet name", db_value: "ADM-02 owned fixture",
    }).select("id").single();
    expect(c.error).toBeNull();
    const second = { ...f, id: c.data!.id };
    expect((await settle(owner, second, "sheet", "ADM-02 owned fixture")).error).toBeNull();
    expect((await state(second)).events[0].field_changes).toMatchObject({
      base: { priceTzs: 12000, displayName: "Sheet name" },
    });
  });
  it("rolls back a product write if the later agreement insert fails", async () => {
    const f = await fixture();
    expect((await db.from("sync_events").insert({
      source: "system", direction: "sheet_to_db", operation: "update",
      entity_table: "products", entity_key: f.sku, fingerprint: "fault-fixture",
      status: "pending", idempotency_key: "resolve:" + f.id,
    })).error).toBeNull();
    expect((await settle(manager, f)).error?.code).toBe("23505");
    const saved = await state(f);
    expect(saved.product.price_tzs).toBe(11000);
    expect(saved.conflict.resolution).toBe("pending");
    expect(saved.sync).toEqual([]);
    expect(saved.audit).toEqual([]);
    expect(saved.events).toEqual([{ field_changes: {} }]);
  });
  it.each(["inventory", "variantLabel", "price_tzs"])("refuses unsupported field %s without writes", async field => {
    const f = await fixture(field);
    expect((await settle(manager, f)).error?.code).toBe("SC004");
    await unchanged(f);
  });
  it("refuses missing agreement and invalid choice without writes", async () => {
    const f = await fixture("priceTzs", 12000, false);
    expect((await settle(manager, f, "invalid")).error?.code).toBe("SC005");
    expect((await settle(manager, f)).error?.code).toBe("SC006");
    await unchanged(f);
  });
  it("rolls back invalid product values", async () => {
    const f = await fixture("priceTzs", -1);
    expect((await settle(manager, f)).error?.code).toBe("23514");
    await unchanged(f);
  });
  it("writes a nullable English description without changing SW", async () => {
    const f = await fixture("description", "Sheet English");
    expect((await db.from("product_content").insert({
      product_id: f.productId, locale: "sw", name: "Fixture", description: "SW fixture",
    })).error).toBeNull();
    expect((await settle(manager, f, "sheet", null)).error).toBeNull();
    const content = await db.from("product_content").select("locale, description").eq("product_id", f.productId).order("locale");
    expect(content.error).toBeNull();
    expect(content.data).toEqual([{ locale: "en", description: "Sheet English" }, { locale: "sw", description: "SW fixture" }]);
  });
});
