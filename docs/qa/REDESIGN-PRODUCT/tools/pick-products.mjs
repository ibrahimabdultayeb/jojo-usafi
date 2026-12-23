// Read-only: lists local shelf products useful for the product-page checks.
// Requires the local Supabase env (. ./scripts/dev/Use-LocalSupabase.ps1).
import assert from "node:assert/strict";

const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.match(api, /^http:\/\/(localhost|127\.0\.0\.1):54321\/?$/, "local Supabase only");
const res = await fetch(new URL("/rest/v1/product_shelf?select=*", api), {
  headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }, redirect: "error",
});
assert.equal(res.status, 200);
const shelf = await res.json();
const fams = new Map();
for (const p of shelf) fams.set(p.family_id, [...(fams.get(p.family_id) ?? []), p]);
const bySizeCount = { 1: [], 2: [], 3: [], 4: [] };
for (const [id, list] of fams) (bySizeCount[Math.min(4, list.length)] ??= []).push(id);
console.log("columns:", Object.keys(shelf[0]).join(","));
console.log("families by size count:", Object.fromEntries(Object.entries(bySizeCount).map(([k, v]) => [k, v.length])));
for (const n of [1, 2, 3, 4]) {
  const id = bySizeCount[n]?.[0];
  if (id) console.log(`${n} sizes:`, fams.get(id).map(p => `${p.slug} [${p.pack_size_label}] stock=${p.stock_qty ?? "?"} in=${p.in_stock} low=${p.low_stock}`).join(" | "));
}
const label = p => `${p.brand_name} ${p.display_name}`;
const longest = [...shelf].sort((a, b) => label(b).length - label(a).length).slice(0, 3);
console.log("longest names:", longest.map(p => `${p.slug} "${label(p)}" (${label(p).length})`).join(", "));
console.log("1-size families:", [...fams.values()].filter(l => l.length === 1).map(l => l[0].slug).join(", "));
console.log("available sample:", shelf.slice(0, 3).map(p => `${p.slug} available=${p.available}`).join(", "));
console.log("sold out:", shelf.filter(p => !p.in_stock).map(p => `${p.slug} fam=${p.family_id} famsize=${fams.get(p.family_id).length}`).join(", "));
console.log("low stock:", shelf.filter(p => p.low_stock).slice(0, 6).map(p => `${p.slug} famsize=${fams.get(p.family_id).length}`).join(", "));
const imageKey = Object.keys(shelf[0]).find(k => /image|photo|media/i.test(k));
console.log("image column:", imageKey, "missing:", shelf.filter(p => !p[imageKey]).map(p => p.slug).join(", ") || "none");
console.log("best sellers:", shelf.filter(p => p.best_seller || p.is_best_seller).slice(0, 4).map(p => p.slug).join(", "));
