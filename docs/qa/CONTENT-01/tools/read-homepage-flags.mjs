/**
 * CONTENT-01 evidence helper — READ ONLY.
 *
 *   node docs/qa/CONTENT-01/tools/read-homepage-flags.mjs
 *
 * Uses the public anon key (the same access the storefront has) to GET:
 *   1. the homepage section switches from `shop_settings` (publicly readable by policy)
 *   2. which public shelf products carry the Featured / Best seller flags
 *
 * It issues only HTTP GET requests to PostgREST. It never writes, never prints
 * the URL or key, and prints SKU-level catalogue facts only (no customer data).
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY not set (names only checked).");
  process.exit(2);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };

async function get(path) {
  const response = await fetch(`${url}/rest/v1/${path}`, { method: "GET", headers });
  if (!response.ok) throw new Error(`GET ${path.split("?")[0]} failed: HTTP ${response.status}`);
  return response.json();
}

const flags = await get(
  "shop_settings?select=show_categories,show_best_sellers,show_featured,show_category_grids,show_trust,show_delivery_banner,show_brands,show_how_it_works,promo_banner_visible,show_announcement,category_order&id=eq.true",
);
console.log("shop_settings section switches:");
console.log(JSON.stringify(flags, null, 2));

const shelf = await get("product_shelf?select=sku,featured,best_seller,category_id,brand_id&order=sku");
const featured = shelf.filter((row) => row.featured).map((row) => row.sku);
const best = shelf.filter((row) => row.best_seller).map((row) => row.sku);
console.log(`\npublic shelf products: ${shelf.length}`);
console.log(`featured=true (${featured.length}): ${featured.join(", ") || "none"}`);
console.log(`best_seller=true (${best.length}): ${best.join(", ") || "none"}`);

const curated = ["EP01-A02", "EP05-A03", "EP09-A07", "EP02-B06", "EP04-A06", "EP06-A03"];
console.log("\nFeaturedShelf fixed SKUs vs flags:");
for (const sku of curated) {
  const row = shelf.find((candidate) => candidate.sku === sku);
  console.log(`  ${sku}: ${row ? `on shelf, featured=${row.featured}, best_seller=${row.best_seller}` : "NOT on public shelf"}`);
}
const categories = new Set(shelf.map((row) => row.category_id));
console.log(`\ndistinct categories on shelf: ${categories.size}`);
