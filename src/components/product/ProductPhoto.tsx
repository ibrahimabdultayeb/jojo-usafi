import { LoadingPhoto } from "./LoadingPhoto";
import type { Product } from "@/lib/catalogue/types";

/**
 * APPROVED PRODUCT PHOTOGRAPHY.
 *
 * Every photo was matched to its product on the exact SKU by
 * `scripts/build-catalogue.mjs`. A product with no approved photo is never
 * published, so `product.image` is always present on the storefront — the null
 * branch exists only so a mistake shows as an empty tile rather than a crash.
 *
 * The source photos are square, white-background and pre-sized, so they are
 * drawn with `object-contain` inside a fixed square box: no distortion, no
 * cropping, and no layout shift while they load.
 */

interface ProductPhotoProps {
  product: Product;
  alt: string;
  /** `card` is the grid tile, `detail` the large product-page image. */
  size?: "thumb" | "card" | "detail";
  /** Renders the first screenful of images eagerly instead of lazily. */
  priority?: boolean;
  className?: string;
  /** Read by screen readers only; the photograph itself is never dimmed. */
  soldOutLabel?: string;
  /** Leaves a strip above the picture for a badge so a tall pack never sits under it. */
  badgeInset?: boolean;
}

/** Rendered width hints so the browser picks a sensible source. */
const SIZES: Record<NonNullable<ProductPhotoProps["size"]>, string> = {
  thumb: "96px",
  card: "(min-width: 1280px) 280px, (min-width: 1024px) 260px, 50vw",
  detail: "(min-width: 1024px) 560px, 100vw",
};

/** Sweet spot between crispness and bytes for product photography (see next.config.ts `qualities`). */
const QUALITY: Record<NonNullable<ProductPhotoProps["size"]>, number> = {
  thumb: 80,
  card: 85,
  detail: 90,
};

const PADDING: Record<NonNullable<ProductPhotoProps["size"]>, string> = {
  thumb: "p-1.5",
  card: "p-3 sm:p-4",
  detail: "p-6 md:p-10",
};

export function ProductPhoto({
  product,
  alt,
  size = "card",
  priority = false,
  className = "",
  soldOutLabel,
  badgeInset = false,
}: ProductPhotoProps) {
  const image = product.image;

  if (!image) {
    return (
      <div
        aria-hidden
        className={`aspect-square w-full bg-slate-100 ${className}`}
      />
    );
  }

  return (
    <div className={`relative aspect-square w-full overflow-hidden bg-white ${className}`}>
      <LoadingPhoto
        key={image.src}
        card={size === "card"}
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        sizes={SIZES[size]}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        quality={QUALITY[size]}
        className={`h-full w-full object-contain ${PADDING[size]} ${badgeInset ? "pt-10 sm:pt-11" : ""}`}
      />
      {/* Sold out is said in words (and by the Out of stock button), never by dimming the photograph. */}
      {soldOutLabel && <span className="sr-only">{soldOutLabel}</span>}
    </div>
  );
}
