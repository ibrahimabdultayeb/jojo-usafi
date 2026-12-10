import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { assertLocalEnvironment, assertLoopback } from "./local-db-environment.mjs";

// A disposable copy of the committed catalogue, never the hosted importer.
export async function seedLocalCatalogue(db) {
  assertLocalEnvironment();
  assertLoopback(db.supabaseUrl);
  const catalogue = JSON.parse(readFileSync(new URL("../../src/lib/catalogue/generated/catalogue.json", import.meta.url), "utf8"));
  const checked = async (label, query) => {
    const result = await query;
    if (result.error) throw new Error("Local catalogue " + label + ": " + result.error.message);
    return result.data;
  };
  const insert = async (table, row) => (await checked(table, db.from(table).insert(row).select("id").single())).id;
  const code = s => s.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32);
  const suppliers = new Map(), brands = new Map(), categories = new Map(), families = new Map();
  for (const s of catalogue.suppliers) suppliers.set(s.id, await insert("suppliers", { code: code(s.name), name: s.name, country: s.country, active: true }));
  for (const b of catalogue.brands) brands.set(b.id, await insert("brands", { code: code(b.name), slug: b.slug, name: b.name, active: true }));
  for (const c of catalogue.categories) categories.set(c.id, await insert("categories", { code: code(c.name), slug: c.slug, name: c.name, active: true }));
  for (const p of catalogue.products) {
    if (!families.has(p.familyId)) families.set(p.familyId, await insert("product_families", {
      code: p.familyId, slug: "local-catalogue-" + p.familyId.toLowerCase(), name: p.family,
      brand_id: brands.get(p.brandId), category_id: categories.get(p.categoryId),
      supplier_id: suppliers.get(p.supplierId), lifecycle: "active",
    }));
    const id = await insert("products", {
      sku: p.sku, slug: p.slug, display_name: p.family, variant_label: p.variant || null,
      pack_size_label: p.packSize || null, pack_type: p.packType || null,
      family_id: families.get(p.familyId), brand_id: brands.get(p.brandId),
      category_id: categories.get(p.categoryId), supplier_id: suppliers.get(p.supplierId),
      price_tzs: p.price, offer_price_tzs: p.offerPrice, lifecycle: "active",
      storefront_visible: p.publishable, low_stock_threshold: p.lowStockThreshold,
      featured: Boolean(p.featured), best_seller: Boolean(p.bestSeller),
      // All catalogue rows here are a disposable local snapshot.
    });
    if (p.image) {
      const file = new URL("../../public" + p.image.src, import.meta.url);
      const storagePath = p.sku + "/primary.webp";
      await checked("image", db.storage.from("product-media").upload(storagePath, readFileSync(file), { contentType: "image/webp", upsert: false }));
      const media = await insert("media_assets", { storage_bucket: "product-media", storage_path: storagePath, alt_text: p.family });
      await checked("product_media", db.from("product_media").insert({ product_id: id, media_id: media, role: "primary" }));
    }
    await checked("inventory", db.from("inventory").insert({ product_id: id, location_code: "main", on_hand: p.stockQty, reserved: 0 }));
    if (p.stockQty > 0) await checked("ledger", db.from("inventory_movements").insert({
      product_id: id, location_code: "main", kind: "receipt", on_hand_delta: p.stockQty,
      reserved_delta: 0, on_hand_after: p.stockQty, reserved_after: 0,
      reference: "Initial catalogue import LOCAL TEST ONLY", actor_type: "system",
    }));
  }
  await checked("audit", db.from("audit_events").insert({
    action: "catalogue.imported", entity_table: "products", entity_key: "local-catalogue-" + randomUUID(),
    actor_type: "system", actor_label: "LOCAL TEST ONLY catalogue fixture", source: "system",
  }));
  console.log("LOCAL catalogue: " + catalogue.products.length + " committed products copied with approved images");
}
