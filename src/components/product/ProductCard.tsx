"use client";

import Link from "@/components/ui/LoadingLink";
import { AddToCartControl } from "@/components/product/AddToCartControl";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { badgeLabel } from "@/lib/catalogue/labels";
import { productName } from "@/lib/catalogue/format";
import { useBrand } from "@/lib/catalogue/CatalogueContext";
import type { Product } from "@/lib/catalogue/types";
import { formatAmount } from "@/lib/format";
import { fill, localePath, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { resolveLocalised } from "@/lib/i18n/content";
import { site } from "@/lib/site";
import { packFrame } from "./family-card";
import desktop from "./PackDesktop.module.css";

const badgeStyles: Record<string, string> = {
  bestseller: "bg-gradient-to-r from-brand-600 to-brand-700 text-white ring-2 ring-white shadow-[0_4px_14px_rgb(0_0_0/0.22),0_0_0_4px_rgb(37_99_235/0.20)]",
  value: "bg-brand-100 text-brand-900 ring-1 ring-brand-300 shadow-sm",
  new: "bg-amber-400 text-amber-950 ring-2 ring-white shadow-md",
  bulk: "bg-white text-slate-700 ring-1 ring-slate-300 shadow-sm",
};

// The current master stores the entire name in family. Only split known
// product types so unfamiliar names and multi-word scents stay intact.
const familyPrefix = /^(Multipurpose Detergent|Dishwashing (?:Liquid|Paste)|Floor Disinfectant|Toilet Cleaner|Liquid Laundry Detergent|Fabric Softener|Bleach|Handwash|Shower Gel|Hair Shampoo|Hand Sanitizer|Scouring Powder)\s+(.+)$/i;

function cardTitle(product: Product, name: string) {
  const parts = product.variant.trim()
    ? [name, product.family.trim(), product.variant.trim()]
    : name.match(familyPrefix);
  if (!parts) return name;
  // Keep desktop shaping identical to the original continuous text run.
  return (
    <>
      <span className="tile-full-name">{name}</span>
      <span className="tile-split-name">
        <span className="tile-family">{parts[1]}</span>{" "}{parts[2]}
      </span>
    </>
  );
}

interface ProductCardProps {
  product: Product;
  locale: Locale;
}

export function ProductCard({ product, locale }: ProductCardProps) {
  const { t } = useLocale(locale);
  const brand = useBrand(product.brandId);
  const badge = product.badges[0];
  const frame = packFrame(product);
  const href = localePath(locale, `/product/${product.slug}`);
  const name = productName(product);
  const description = resolveLocalised(product.descriptions ?? {}, locale);
  const alt = fill(t.product.photoAlt, {
    name: [brand?.name, name].filter(Boolean).join(" "),
    size: product.packSize,
  });

  return (
    <article className="product-tile group relative max-lg:min-w-0 flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-300/80 bg-slate-50 shadow-[0_1px_2px_rgb(15_23_42/0.06),0_6px_16px_-4px_rgb(15_23_42/0.10),0_18px_36px_-12px_rgb(15_23_42/0.12)] motion-safe:transition-[border-color,box-shadow] motion-safe:duration-300 hover:border-brand-300 hover:shadow-[0_2px_4px_rgb(15_23_42/0.06),0_12px_24px_-6px_rgb(15_23_42/0.14),0_28px_48px_-14px_rgb(15_23_42/0.18)]">
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-start whitespace-nowrap sm:left-4 sm:top-4">
        {badge ? (
          <span
            className={`rounded-full whitespace-nowrap max-lg:tracking-normal max-lg:px-2 px-2.5 py-1 text-[10px] font-black tracking-widest uppercase ${
              badgeStyles[badge.kind] ?? badgeStyles.bulk
            }`}
          >
            {badgeLabel(badge, locale)}
          </span>
        ) : (
          <span />
        )}
      </div>

      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        style={frame?.style}
        className={`relative block w-full shrink-0 overflow-hidden bg-white ${frame ? desktop.tile : ""}`}
      >
        <ProductPhoto
          product={product}
          alt={alt}
          size="card" className="tile-photo"
          soldOutLabel={product.inStock ? undefined : t.product.soldOut}
          badgeInset={Boolean(badge)}
        />
      </Link>

      <div className="flex flex-1 flex-col border-t border-slate-200 p-4 md:p-5 max-lg:p-2! max-lg:pt-3! max-lg:sm:p-3!">
        <div className="mb-2.5 flex items-center justify-between gap-2 max-lg:flex-wrap max-lg:gap-1 max-lg:mb-2">
          <span className="shrink-0 max-lg:max-w-full max-lg:[overflow-wrap:anywhere] max-lg:text-xs max-lg:tracking-normal text-[11px] font-black tracking-widest text-brand-700 uppercase">
            {brand?.name}
          </span>
          <span className="shrink-0 max-lg:max-w-full max-lg:[overflow-wrap:anywhere] max-lg:text-sm max-lg:px-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-300">
            {product.packSize}
          </span>
        </div>

        <h3 className="mb-2 max-lg:[overflow-wrap:anywhere] line-clamp-3 font-display sm:line-clamp-2 text-base leading-tight font-bold text-slate-900 lg:text-lg">
          <Link href={href} className="product-card-title-link transition-colors hover:text-brand-700">
            <span className="absolute inset-0 z-0" aria-hidden />
            {cardTitle(product, name)}
          </Link>
        </h3>


        {description && (
          <p lang={description.locale} className="mb-4 line-clamp-2 text-xs max-lg:text-sm leading-relaxed font-medium text-slate-600">
            {description.text}
          </p>
        )}

        <div className="tile-actions relative z-10 mt-auto max-lg:gap-1 flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="min-w-0 leading-none whitespace-nowrap">
            <span className="price-tzs max-lg:text-sm text-[11px] font-bold text-slate-600">{site.currency} </span>
            <span className="price-figure text-lg font-black text-slate-900">{formatAmount(product.price)}</span>
          </p>
          <AddToCartControl product={product} />
        </div>
      </div>
    </article>
  );
}
