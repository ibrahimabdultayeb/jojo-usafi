import type { CSSProperties } from "react";
import { cartQuantityLimit } from "@/lib/cart-lines";
import type { ProductFamily } from "@/lib/catalogue/families";
import type { Product } from "@/lib/catalogue/types";
import { fill, type Dictionary } from "@/lib/i18n";
import frames from "./card-frames.json";

export type CardDensity = "list" | "regular" | "compact";

export function selectedSize(family: ProductFamily, sku?: string) {
  return family.sizes.find(p => p.sku === sku)
    ?? family.sizes.find(p => p.sku === family.defaultSku)
    ?? family.sizes[0];
}

// The current master includes the scent in the family name. Only split a
// recognised type, so an unfamiliar multi-word name stays intact.
const typePrefix = /^(Multipurpose Detergent|Dishwashing (?:Liquid|Paste)|Floor Disinfectant|Toilet Cleaner|Liquid Laundry Detergent|Fabric Softener|Bleach|Handwash|Shower Gel|Hair Shampoo|Hand Sanitizer|Scouring Powder)\s+(.+)$/i;

export function cardName(brand: string, product: Pick<Product, "family" | "variant">) {
  const family = product.family.trim();
  const variant = product.variant.trim();
  const parts = variant ? null : typePrefix.exec(family);
  const type = parts?.[1] ?? family;
  const main = [brand.trim(), parts?.[2] ?? variant].filter(Boolean).join(" ");
  return main ? { main, type } : { main: type, type: "" };
}

export function cardNote(product: Product, t: Pick<Dictionary, "product">) {
  if (!cartQuantityLimit(product)) return { kind: "out", text: t.product.soldOut };
  if (product.lowStock ?? product.stockQty <= product.lowStockThreshold) {
    return { kind: "low", text: fill(t.product.onlyLeft, { count: product.stockQty }) };
  }
  return { kind: "empty", text: "" };
}

function localFrame(sku: string) {
  if (!Object.hasOwn(frames, sku) || sku === "versions" || sku === "bounds") return;
  return frames[sku as Exclude<keyof typeof frames, "versions" | "bounds">];
}

/** Apply measurements only to the matching approved original, never to a
 * replacement upload, even if it belongs to the same SKU. */
export function packFrame({ image, sku }: Pick<Product, "image" | "sku">) {
  if (!image) return;
  const src = image.src.split(/[?#]/, 1)[0];
  const path = src.replace(/^https?:\/\/[^/]+/, "");
  const folder = `/storage/v1/object/public/product-media/${sku}/`;
  let frame: number[] | undefined;
  if (src === `/products/${sku}.webp` || path === folder + "primary.webp") {
    frame = localFrame(sku);
  } else {
    const prefix = folder + sku.toLowerCase() + "-primary-";
    if (!path.startsWith(prefix)) return;
    const match = /^([a-f0-9]{8})\.webp$/.exec(path.slice(prefix.length));
    if (!match) return;
    const key = sku + "/" + match[1];
    const index = frames.versions[key as keyof typeof frames.versions];
    if (index === undefined) return;
    frame = index === -1 ? localFrame(sku) : frames.bounds[index];
  }
  if (!frame || image.width !== frame[0] || image.height !== frame[1]) return;
  const [width, , left, top, w, h] = frame;
  // Scale the whole photo to fit the pack on BOTH axes. Only the white
  // surround can pass the edge. Centre the pack even for off-centre photos.
  return {
    // Resolve both offsets during layout. WebKit rounds percentage translations
    // independently on size changes. Both fractions use the rendered file width.
    style: {
      "--pf-w": `min(${90 * width / w}cqw, ${90 * width / h}cqh)`,
      "--pf-x": (left + w / 2) / width,
      "--pf-y": (top + h / 2) / width,
    } as CSSProperties,
    scale: width / h,
  };
}

/** Lazy images can use their actual CSS width. For eager images and older
 * browsers estimate the padded original, including the measured enlargement. */
export function cardImageSizes(density: CardDensity, scale: number, priority: boolean) {
  const ratio = Math.ceil(scale * 900) / 1000;
  const size = (height: string) => `calc(${height} * ${ratio})`;
  const sizes = density === "list" ? size("115px") : density === "compact" ? [
    // Five columns on laptops, four on tablets. The narrow card height is 59px.
    `(min-width: 1084px) ${size("max(98px, (min(100vw, 1320px) - 384px) * .125)")}`,
    `(min-width: 1024px) ${size("59px")}`,
    `(min-width: 656px) ${size("max(98px, (100vw - 96px) * .15625)")}`,
    size("59px"),
  ].join(", ") : [
    `(min-width: 1024px) ${size("clamp(98px, (min(100vw, 1320px) - 328px) * .21, 184px)")}`,
    `(min-width: 600px) ${size("184px")}`,
    size("clamp(98px, (100vw - 42px) * .3125, 184px)"),
  ].join(", ");
  return priority ? sizes : `auto, ${sizes}`;
}
