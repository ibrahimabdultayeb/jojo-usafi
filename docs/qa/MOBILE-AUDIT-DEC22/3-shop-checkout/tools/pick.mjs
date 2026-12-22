// Summarise the local catalogue dump into the test fixtures the audit uses.
import { readFileSync, writeFileSync } from "node:fs";

const { shelf, brands, categories } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const byLength = [...shelf].sort((a, b) => b.display_name.length - a.display_name.length);
const families = Object.values(shelf.reduce((acc, p) => ((acc[p.family_slug] ??= []).push(p), acc), {}))
  .filter(list => list.length > 2).sort((a, b) => b.length - a.length);
const out = {
  longest: byLength.slice(0, 5).map(p => [p.slug, p.sku, p.display_name.length, p.display_name, p.pack_size_label, p.available]),
  shortest: byLength.slice(-2).map(p => [p.slug, p.display_name]),
  outOfStock: shelf.filter(p => !p.in_stock).map(p => [p.slug, p.sku, p.display_name]),
  lowStock: shelf.filter(p => p.low_stock).map(p => [p.slug, p.sku, p.available]),
  offers: shelf.filter(p => p.offer_price_tzs).map(p => [p.slug, p.price_tzs, p.offer_price_tzs]).slice(0, 4),
  families: families.slice(0, 4).map(list => [list[0].family_slug, list.map(p => p.slug + " (" + p.pack_size_label + ", " + p.available + ")")]),
  categories: categories.map(c => [c.slug, c.name, shelf.filter(p => p.category_id === c.id).length]),
  brands: brands.map(b => [b.slug, b.name, shelf.filter(p => p.brand_id === b.id).length]),
  noImage: shelf.filter(p => !p.image_path).map(p => p.slug),
  cheapInStock: [...shelf].filter(p => p.in_stock && p.available > 20).sort((a, b) => a.effective_price_tzs - b.effective_price_tzs).slice(0, 14).map(p => [p.sku, p.slug, p.available]),
};
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 0).slice(0, 6000));
