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

export function cardNote(product: Product, quantity: number, t: Dictionary) {
  if (!cartQuantityLimit(product)) return { kind: "out", text: t.product.soldOut };
  if (quantity) return { kind: "cart", text: fill(t.mobileNav.inCart, { count: quantity }) };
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
  const sizes = density === "list" ? size("140px") : density === "compact" ? [
    // The square frame has 4px above and 32px below the measured pack.
    `(min-width: 1280px) ${size("((min(100vw, 1320px) - 400px) / 5 - 36px)")}`,
    `(min-width: 1000px) ${size("((min(100vw, 1180px) - 352px) / 4 - 36px)")}`,
    `(min-width: 600px) ${size("((100vw - 96px) / 4 - 36px)")}`,
    `(min-width: 360px) ${size("((100vw - 48px) / 3 - 36px)")}`,
    size("((100vw - 40px) / 2 - 36px)"),
  ].join(", ") : [
    `(min-width: 1280px) ${size("165px")}`,
    `(min-width: 1000px) ${size("clamp(100px, (min(100vw, 1180px) - 336px) * .234, 208px)")}`,
    `(min-width: 600px) ${size("clamp(100px, (100vw - 80px) * .234, 208px)")}`,
    size("clamp(100px, (100vw - 42px) * .35, 208px)"),
  ].join(", ");
  return priority ? sizes : `auto, ${sizes}`;
}
