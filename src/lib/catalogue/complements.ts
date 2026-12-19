import type { Catalogue, Product } from "./types";

// Scents have distinct family IDs. Identify the job first, then rank variants.
const types = {
  toilet: /toilet cleaner|quack/,
  tile: /tile.*grout|zero stain/,
  handwash: /hand ?wash|softi/,
  detergent: /laundry detergent|washing powder|ozone/,
  softener: /fabric softener|tashu/,
  shower: /shower gel|body wash|bubbles/,
  lotion: /body lotion|lumira/,
  dishes: /dish ?wash|chap chap/,
  scour: /scouring (powder|paste)/,
  degreaser: /degreaser|greez off/,
  multi: /multi ?purpose|multix/,
  floor: /floor (cleaner|disinfectant)|flax/,
  surface: /surface (cleaner|saniti[sz]er)|surfex/,
  glass: /glass cleaner|window cleaner/,
  carpet: /carpet shampoo/,
  car: /car wash|car shampoo|vehicle wash/,
  vehicle: /vehicle care|tyre shine|car wax/,
  bleach: /bleach/,
  sanitizer: /hand saniti[sz]er|antiseptic/,
  drain: /drain flow|drain cleaner/,
};
type Kind = keyof typeof types;
const pairings: Record<Kind, Kind[]> = {
  toilet: ["tile", "handwash", "floor"],
  tile: ["toilet", "handwash", "glass"],
  handwash: ["lotion", "sanitizer", "shower"],
  detergent: ["softener", "bleach"],
  softener: ["detergent", "bleach"],
  shower: ["lotion", "handwash"],
  lotion: ["shower", "handwash"],
  dishes: ["scour", "degreaser", "handwash"],
  scour: ["dishes", "degreaser"],
  degreaser: ["dishes", "scour", "surface"],
  multi: ["floor", "surface", "handwash"],
  floor: ["surface", "glass", "multi"],
  surface: ["floor", "glass", "handwash"],
  glass: ["surface", "floor"],
  carpet: ["floor", "glass"],
  car: ["vehicle"],
  vehicle: ["car"],
  bleach: ["detergent", "softener"],
  sanitizer: ["handwash", "lotion"],
  drain: ["handwash", "surface"],
};

export function complements(source: Product, catalogue: Catalogue, limit = 4): Product[] {
  const brands = new Map(catalogue.brands.map(b => [b.id, b.slug]));
  const categories = new Map(catalogue.categories.map(c => [c.id, c.slug]));
  function kind(p: Product) {
    const words = [p.family, p.variant, p.slug, brands.get(p.brandId), categories.get(p.categoryId)]
      .join(" ").toLowerCase().replace(/[-_]/g, " ");
    return (Object.keys(types) as Kind[]).find(k => types[k].test(words));
  }
  const job = kind(source);
  if (!job || limit <= 0) return [];
  const scent = (p: Product) => [p.family, p.variant, p.slug].join(" ").toLowerCase()
    .match(/\b(lemon|ocean|lavender|pine|lime|orange|rose|apple|aloe(?:vera)?|floral)\b/)?.[0];
  const preferred = scent(source);
  const targets = pairings[job];
  const candidates = catalogue.products.flatMap(p => {
    if (!p.publishable || p.sku === source.sku || p.familyId === source.familyId) return [];
    const type = kind(p);
    if (!type || !targets.includes(type)) return [];
    return [{ p, type, match: Boolean(preferred && preferred === scent(p)) }];
  });
  candidates.sort((a, b) => Number(b.p.inStock) - Number(a.p.inStock)
    || targets.indexOf(a.type) - targets.indexOf(b.type)
    || Number(b.match) - Number(a.match)
    || Number(b.p.bestSeller) - Number(a.p.bestSeller)
    || a.p.sizeRank - b.p.sizeRank || a.p.sku.localeCompare(b.p.sku, "en"));

  const result: Product[] = [];
  const seen = new Set<Kind>();
  for (const { p, type } of candidates) {
    if (seen.has(type) || result.some(other => other.familyId === p.familyId)) continue;
    result.push(p);
    seen.add(type);
    if (result.length >= limit) break;
  }
  return result;
}
