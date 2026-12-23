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

/** Apply measurements only to the matching approved original, never to a
 * replacement upload, even if it belongs to the same SKU. */
export function packFrame({ image, sku }: Pick<Product, "image" | "sku">) {
  if (!image) return;
  const path = image.src.split(/[?#]/, 1)[0];
  if (path !== `/products/${sku}.webp` &&
      !path.endsWith(`/storage/v1/object/public/product-media/${sku}/primary.webp`)) return;
  const frame: number[] | undefined = Object.hasOwn(frames, sku) ? frames[sku as keyof typeof frames] : undefined;
  if (!frame || image.width !== frame[0] || image.height !== frame[1]) return;
  const [width, height, left, top, w, h] = frame;
  // Scale the whole photo to fit the pack on BOTH axes. Only the white
  // surround can pass the edge. Centre the pack even for off-centre photos.
  return {
    width: `min(${90 * width / w}cqw, ${90 * width / h}cqh)`,
    translate: `${-100 * (left + w / 2) / width}% ${-100 * (top + h / 2) / height}%`,
    scale: width / h,
  };
}

/** Lazy images can use their actual CSS width. For eager images and older
 * browsers estimate the padded original, including the measured enlargement. */
export function cardImageSizes(density: CardDensity, scale: number, priority: boolean) {
  const ratio = (scale * .9).toFixed(3);
  const size = (height: string) => `calc(${height} * ${ratio})`;
  const sizes = density === "list" ? size("133px") : density === "compact" ? [
    // Shop uses five columns on laptops, four on tablets and three on phones.
    `(min-width: 1024px) ${size("clamp(98px, (min(100vw, 1320px) - 360px) * .125, 184px)")}`,
    `(min-width: 600px) ${size("clamp(98px, (100vw - 88px) * .15625, 184px)")}`,
    size("59px"),
  ].join(", ") : [
    `(min-width: 1024px) ${size("clamp(98px, (min(100vw, 1320px) - 328px) * .21, 184px)")}`,
    `(min-width: 600px) ${size("184px")}`,
    size("clamp(98px, (100vw - 50px) * .3125, 184px)"),
  ].join(", ");
  return priority ? sizes : `auto, ${sizes}`;
}
