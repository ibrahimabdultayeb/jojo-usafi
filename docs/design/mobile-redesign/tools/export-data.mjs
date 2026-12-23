/**
 * Exports the LOCAL catalogue for the mobile redesign mockup.
 *
 *   . ./scripts/dev/Use-LocalSupabase.ps1
 *   node docs/design/mobile-redesign/tools/export-data.mjs
 *
 * Reads only the local Supabase (127.0.0.1:54321) with the public anon key,
 * exactly what a shopper's browser could read. Writes:
 *   data/catalogue.json   one entry per product family, sizes inside
 *   assets/p/<SKU>.webp   product photos trimmed to the pack (+ small margin)
 *   assets/s/*            showroom pictures (hero, cut-outs, needs, logos, fonts)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, "..");
const root = path.resolve(base, "../../..");
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(URL_)) throw new Error("Local Supabase only. Run . ./scripts/dev/Use-LocalSupabase.ps1 first.");
if (!KEY) throw new Error("Missing local anon key.");

async function rest(table, query) {
  const res = await fetch(`${URL_.replace(/\/$/, "")}/rest/v1/${table}?${query}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  return res.json();
}

const [shelf, brands, categories, zones] = await Promise.all([
  rest("product_shelf", "select=*&order=sort_priority,sku"),
  rest("brands", "select=slug,name,sort_priority&active=eq.true&order=sort_priority,name"),
  rest("categories", "select=slug,name,sort_priority&active=eq.true&order=sort_priority,name"),
  rest("delivery_zones", "select=slug,name,fee_tzs,free_delivery,sort_priority&active=eq.true&order=sort_priority,name"),
]);

const ml = s => { const m = /([\d.]+)\s*(ML|LT|L|G|KG)/i.exec(s ?? ""); if (!m) return 0; const v = parseFloat(m[1]); return /LT|^L$/i.test(m[2]) ? v * 1000 : /KG/i.test(m[2]) ? v * 1000 : v; };
const KITCHEN = ["chap-chap", "greez-off", "multix"];

const families = new Map();
for (const row of shelf) {
  const f = families.get(row.family_id) ?? {
    id: row.family_slug.replace(/^local-catalogue-/, ""),
    name: row.family_name,
    brand: row.brand_slug,
    brandName: row.brand_name,
    category: row.category_slug,
    kitchen: KITCHEN.includes(row.brand_slug),
    order: families.size,
    sizes: [],
  };
  f.sizes.push({
    sku: row.sku,
    slug: row.slug,
    size: row.pack_size_label,
    pack: row.pack_type,
    price: row.effective_price_tzs ?? row.price_tzs,
    was: row.offer_price_tzs ? row.price_tzs : null,
    available: row.available,
    inStock: row.in_stock,
    low: row.low_stock,
    bestSeller: row.best_seller,
    featured: row.featured,
    ml: ml(row.pack_size_label),
  });
  families.set(row.family_id, f);
}
const list = [...families.values()].map(f => {
  f.sizes.sort((a, b) => a.ml - b.ml);
  f.bestSeller = f.sizes.some(s => s.bestSeller);
  return f;
});

// Product photos: trim the white margin to the pack, add a small even margin.
const outP = path.join(base, "assets", "p");
fs.mkdirSync(outP, { recursive: true });
let missing = 0;
for (const f of list) for (const s of f.sizes) {
  const src = path.join(root, "public", "products", `${s.sku}.webp`);
  if (!fs.existsSync(src)) { s.image = null; missing++; continue; }
  const trimmed = await sharp(src).flatten({ background: "#ffffff" }).trim({ background: "#ffffff", threshold: 12 }).toBuffer({ resolveWithObject: true });
  const { width, height } = trimmed.info;
  const pad = Math.round(Math.max(width, height) * 0.03);
  const file = path.join(outP, `${s.sku}.webp`);
  await sharp(trimmed.data).extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#ffffff" })
    .resize({ height: 560, withoutEnlargement: true }).webp({ quality: 80 }).toFile(file);
  const meta = await sharp(file).metadata();
  s.image = `assets/p/${s.sku}.webp`;
  s.ratio = +(meta.width / meta.height).toFixed(3);
}

// Showroom pictures the mockup reuses (approved hero, cut-outs, needs, logos, fonts, Surfex poster).
const outS = path.join(base, "assets", "s");
fs.mkdirSync(path.join(outS, "needs"), { recursive: true });
const S = n => path.join(root, "public", "showroom", n);
const copies = [
  ["showroom-panorama.webp", { width: 1800, quality: 78 }],
  ["multix-5l.webp", { height: 520 }], ["ozone-15l.webp", { height: 520 }], ["softi-500ml.webp", { height: 520 }],
  ["chap-chap-750ml.webp", { height: 360 }], ["quack-750ml.webp", { height: 360 }], ["tashu-15l.webp", { height: 520 }],
  ["surfex-poster.webp", { width: 900 }], ["jojo-usafi.webp", {}],
  ...["laundry", "kitchen", "washroom", "housekeeping", "personal"].map(n => [`needs/${n}-720.webp`, {}]),
  ...["multix", "chap-chap", "ozone", "tashu", "quack", "softi", "win", "oxy", "krystal", "greez-off", "zero-stain", "drainex", "flax", "surfex", "zaptic", "simba", "soapy-soaker", "bubbles", "wow", "lumira"].map(n => [`${n}.webp`, { logo: true }]),
];
for (const [name, opt] of copies) {
  const to = path.join(outS, name);
  if (opt.logo || Object.keys(opt).length === 0) { fs.copyFileSync(S(name), to); continue; }
  await sharp(S(name)).resize({ width: opt.width, height: opt.height, withoutEnlargement: true }).webp({ quality: opt.quality ?? 82 }).toFile(to);
}
for (const font of ["archivo.woff2", "manrope.woff2"]) fs.copyFileSync(S(font), path.join(outS, font));

const data = {
  exported: new Date().toISOString(),
  source: "local Supabase product_shelf / brands / categories / delivery_zones",
  currency: "TZS", // owner, 23 Dec 2026: money is written TZS, never "TSh"
  brands: brands.map(b => ({ slug: b.slug, name: b.name })),
  categories: categories.map(c => ({ slug: c.slug, name: c.name })),
  zones: zones.map(z => ({ slug: z.slug, name: z.name, fee: z.free_delivery ? 0 : z.fee_tzs, free: z.free_delivery })),
  curated: ["EP01-A02", "EP05-A03", "EP09-A07", "EP02-B06", "EP04-A06", "EP06-A03"],
  stand: ["EP09-A07", "EP01-A02", "EP05-A03"],
  families: list,
};
fs.mkdirSync(path.join(base, "data"), { recursive: true });
fs.writeFileSync(path.join(base, "data", "catalogue.json"), JSON.stringify(data));
const skus = list.reduce((a, f) => a + f.sizes.length, 0);
console.log(`families ${list.length}, sizes ${skus}, best-seller families ${list.filter(f => f.bestSeller).length}, missing photos ${missing}, zones ${zones.length}`);
console.log("out of stock sizes:", list.flatMap(f => f.sizes.filter(s => !s.inStock).map(s => s.sku)).join(" ") || "none");
console.log("low stock sizes:", list.flatMap(f => f.sizes.filter(s => s.low && s.inStock).map(s => `${s.sku}(${s.available})`)).join(" ") || "none");
