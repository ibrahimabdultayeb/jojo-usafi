/**
 * CAT-01: author-only until QA-01, target verification and the shared lease.
 * Requires the BE-02 expansion RPC. All products/zone are run-owned fixtures.
 * No live catalogue read, snapshot restore, or shared product price changes.
 */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { Quote } from "@/lib/commerce/checkout";
import { cataloguePriceFields, productOfferFields, resolvePayablePrice } from "@/lib/commerce/price";
import { canonicalCheckoutIntent } from "@/lib/commerce/attempt";
import { placeAttemptRpc, placedOrderSchema } from "@/lib/commerce/attempt-rpc";
import { anonClient, errorOf, PG, serviceClient, signIn } from "./support";
import { EMAIL, ID, NAMES, TEST_PHONE } from "./fixtures";

const db = serviceClient();
const anon = anonClient();
const zoneSlug = NAMES.slug("cat01-zone");
let manager: SupabaseClient<Database>;
let serial = 0;

beforeAll(async () => {
  manager = await signIn(EMAIL.manager);
  expect((await db.from("delivery_zones").insert({
    slug: zoneSlug, name: `ZZ${NAMES.token} CAT-01 fixture zone`,
    fee_tzs: 4000, active: true, notes: "CAT-01 isolated fixture; not business data",
  })).error).toBeNull();
}, 120_000);

describe("SQL quote, order snapshots, catalogue and SEO price parity", () => {
  it.each([
    { label: "base only", offer: null, clear: false, stock: 5, payable: 10000 },
    { label: "offer present", offer: 8000, clear: false, stock: 5, payable: 8000 },
    // There is no expiry/active column. Clearing the offer is the only supported
    // way to end it; this is not evidence for a nonexistent scheduled expiry.
    { label: "offer explicitly cleared", offer: 8000, clear: true, stock: 5, payable: 10000 },
    { label: "out of stock with offer", offer: 8000, clear: false, stock: 0, payable: 8000 },
    { label: "zero offer", offer: 0, clear: false, stock: 5, payable: 0 },
  ])("$label", async scenario => {
    const sku = NAMES.sku(`CAT01-${++serial}`);
    const created = await db.from("products").insert({
      sku, slug: NAMES.slug(`cat01-${serial}`), display_name: "CAT-01 price fixture",
      family_id: ID.family, brand_id: ID.brand, category_id: ID.category,
      lifecycle: "active", storefront_visible: true,
      price_tzs: 10000, offer_price_tzs: scenario.offer,
    }).select("id").single();
    expect(created.error).toBeNull();
    const productId = created.data!.id;
    expect((await db.from("product_media").insert({
      product_id: productId, media_id: ID.mediaP1, role: "primary",
    })).error).toBeNull();
    expect((await manager.rpc("jojo_add_stock", {
      p_product_id: productId, p_quantity: Math.max(1, scenario.stock), p_reference: "CAT-01 fixture receipt",
    })).error).toBeNull();
    if (scenario.stock === 0) {
      expect((await manager.rpc("jojo_count_stock", {
        p_product_id: productId, p_counted: 0, p_reason: "CAT-01 fixture sold-out count",
      })).error).toBeNull();
    }
    if (scenario.clear) {
      expect((await manager.from("products").update({ offer_price_tzs: null }).eq("id", productId)).error).toBeNull();
    }

    // Only this run's SKU is read. Catalogue adapts the actual public shelf row.
    const shelf = await anon.from("product_shelf").select("*").eq("id", productId).single();
    expect(shelf.error).toBeNull();
    expect(shelf.data).not.toBeNull();
    const row = shelf.data!;
    const resolver = resolvePayablePrice(10000, scenario.clear ? null : scenario.offer);
    const display = cataloguePriceFields(row);
    const seo = productOfferFields({ ...display, offerPrice: row.offer_price_tzs, inStock: row.in_stock! });
    expect(resolver.payable).toBe(scenario.payable);
    expect(row.effective_price_tzs).toBe(resolver.payable);
    expect(display.price).toBe(resolver.payable);
    expect(seo.payablePriceTzs).toBe(display.price);
    expect(seo.basePriceTzs).toBe(10000);
    expect(seo.availability).toBe(scenario.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");

    const quoted = await anon.rpc("jojo_quote_order", {
      p_items: [{ sku, quantity: 2 }], p_zone_slug: zoneSlug,
    });
    expect(quoted.error).toBeNull();
    const quote = quoted.data as unknown as Quote;
    expect(quote.items).toHaveLength(1);
    expect(quote.items[0]).toMatchObject({ sku, unit_price: resolver.payable, line_total: resolver.payable * 2 });
    expect(quote.subtotal_tzs).toBe(display.price * 2); // Same multiplication as the cart.
    expect(quote.total_tzs).toBe(quote.subtotal_tzs + quote.delivery_fee_tzs);
    expect(quote.ok).toBe(scenario.stock > 0);

    const intent = canonicalCheckoutIntent([{ sku, quantity: 2 }], {
      fullName: "CAT-01 fixture shopper", phone: TEST_PHONE, zoneSlug,
      address: "CAT-01 isolated fixture address", paymentPreference: "cash_on_delivery", locale: "en",
    });
    const placed = await placeAttemptRpc(db, randomUUID(), intent);
    if (scenario.stock === 0) {
      expect(quote.problems).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "insufficient_stock" })]));
      expect(errorOf(placed).code).toBe(PG.checkViolation);
      const lines = await db.from("order_items").select("order_id").eq("product_id", productId);
      expect(lines.error).toBeNull();
      expect(lines.data).toEqual([]);
    } else {
      expect(placed.error).toBeNull();
      const snapshot = placedOrderSchema.parse(placed.data);
      expect(snapshot.subtotal_tzs).toBe(quote.subtotal_tzs);
      expect(snapshot.total_tzs).toBe(quote.total_tzs);
      expect(snapshot.items).toEqual([expect.objectContaining({ sku, quantity: 2, lineTotal: resolver.payable * 2 })]);
      const lines = await db.from("order_items").select("unit_price_tzs, line_total_tzs, quantity")
        .eq("order_id", snapshot.order_id).eq("product_id", productId);
      expect(lines.error).toBeNull();
      expect(lines.data).toEqual([{ unit_price_tzs: resolver.payable, line_total_tzs: resolver.payable * 2, quantity: 2 }]);
    }
    const inventory = await db.from("inventory").select("on_hand, reserved").eq("product_id", productId).single();
    const ledger = await db.from("inventory_movements").select("on_hand_delta, reserved_delta").eq("product_id", productId);
    expect(inventory.error).toBeNull();
    expect(ledger.error).toBeNull();
    expect(inventory.data).toEqual({
      on_hand: ledger.data!.reduce((n, movement) => n + movement.on_hand_delta, 0),
      reserved: ledger.data!.reduce((n, movement) => n + movement.reserved_delta, 0),
    });
    expect(inventory.data!.reserved).toBe(scenario.stock > 0 ? 2 : 0);
  }, 60_000);
});
