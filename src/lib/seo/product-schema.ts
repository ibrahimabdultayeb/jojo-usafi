import { localePath, type Locale } from "@/lib/i18n/config";
import { CURRENCY_CODE, isMoneyTzs } from "@/lib/domain/money";
import { site } from "@/lib/site";

/**
 * schema.org Product + Offer JSON-LD for one product page (SEO-02a, audit S2).
 *
 * A PURE builder: no database, no React, no page wiring. SEO-02b wires it into
 * the product page once its inputs are trustworthy (see docs/qa/SEO-02/validation.md).
 *
 * TRUTHFULNESS RULES — what this deliberately never emits
 *   - reviews, ratings, aggregateRating: none exist;
 *   - shippingDetails, hasMerchantReturnPolicy: no agreed shipping/returns terms;
 *   - priceValidUntil / validFrom: no sale periods exist in the catalogue;
 *   - any offer the shop did not make, or a price it would not charge.
 *
 * PRICE DEPENDENCY (CAT-01, Backend)
 *   `payablePriceTzs` MUST be the payable unit price as CAT-01 defines it — the
 *   amount checkout would charge, which must also be the price VISIBLE on the
 *   page (Google: "Don't mark up content that is not visible to readers of the
 *   page"). This builder never chooses between `price_tzs` and
 *   `offer_price_tzs` itself; it takes what it is given. Until CAT-01 lands,
 *   only fixtures call it.
 *
 * MONEY
 *   Catalogue amounts are integer whole shillings (`src/lib/domain/money.ts`;
 *   `products.price_tzs integer`). TZS has no minor unit in this shop, so the
 *   number is emitted as-is — no ×100, no decimals, no rounding.
 *
 * Google merchant-listing requirements this follows (accessed 2026-12-09):
 *   https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
 *   (page last updated 2026-09-08 UTC)
 *   https://developers.google.com/search/docs/appearance/structured-data/sd-policies
 *   (page last updated 2026-07-10 UTC)
 */

/** Text that exists per locale only once a person approved it (`product_content`). */
export type LocalisedText = { readonly en?: string | null; readonly sw?: string | null };

/**
 * Stock state as the storefront knows it.
 *  - `in_stock`     on `product_shelf`, `available > 0`         → InStock
 *  - `out_of_stock` on `product_shelf`, `available = 0`         → OutOfStock
 *  - `withheld`     NOT on `product_shelf` (draft, hidden, no approved image,
 *                   inactive brand/category/family). The page is a 404, so the
 *                   correct markup is NONE — not `Discontinued`, which would
 *                   assert a business fact nobody recorded.
 */
export type StockState = "in_stock" | "out_of_stock" | "withheld";

export type ProductSchemaInput = {
  readonly sku: string;
  readonly slug: string;
  /** Approved display names. English is the Product Master's language and required. */
  readonly name: LocalisedText & { readonly en: string };
  /** Approved `product_content.description` per locale; never machine-generated. */
  readonly description: LocalisedText;
  readonly brandName?: string | null;
  /** Absolute URLs of approved photographs, primary first. */
  readonly imageUrls: readonly string[];
  /** CAT-01 payable unit price, integer TZS. See the header. */
  readonly payablePriceTzs: number;
  /**
   * The normal price, ONLY when the page visibly shows it struck through above
   * a lower payable price. Emitted as Google's StrikethroughPrice.
   */
  readonly strikethroughPriceTzs?: number | null;
  readonly stock: StockState;
  /** Numeric GTIN/EAN when the master holds one. Never invented. */
  readonly gtin?: string | null;
};

export type ProductSchemaOptions = {
  readonly locale: Locale;
  /** Absolute production origin, e.g. `siteOrigin().base`. */
  readonly base: string;
};

export type OmitReason =
  | "withheld"
  | "missing_name"
  | "invalid_sku"
  | "missing_image"
  | "invalid_price"
  | "invalid_strikethrough"
  | "invalid_base";

export type ProductJsonLd = Record<string, unknown> & {
  "@context": "https://schema.org";
  "@type": "Product";
};

export type ProductSchemaResult =
  | { readonly ok: true; readonly jsonLd: ProductJsonLd }
  | { readonly ok: false; readonly reason: OmitReason };

const AVAILABILITY: Record<Exclude<StockState, "withheld">, string> = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
};

const clean = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/**
 * The EN/SW description contract (docs/qa/SEO-02/description-fallback.md):
 *   SW page: approved SW → approved EN → none
 *   EN page: approved EN → none
 * Blank or whitespace-only text counts as absent. Nothing is generated or
 * machine-translated here, ever.
 */
export function resolveLocalised(
  text: LocalisedText,
  locale: Locale,
): { text: string; locale: Locale } | null {
  const own = clean(text[locale]);
  if (own) return { text: own, locale };
  const english = clean(text.en);
  return english ? { text: english, locale: "en" } : null;
}

const isAbsoluteHttpUrl = (value: string) =>
  URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);

/** Merchant-listing Product JSON-LD, or the reason no markup should be emitted. */
export function productJsonLd(input: ProductSchemaInput, options: ProductSchemaOptions): ProductSchemaResult {
  if (input.stock === "withheld") return { ok: false, reason: "withheld" };

  const base = options.base.replace(/\/+$/, "");
  if (!isAbsoluteHttpUrl(base)) return { ok: false, reason: "invalid_base" };

  const name = resolveLocalised(input.name, options.locale);
  if (!name) return { ok: false, reason: "missing_name" };

  // Google: at most one value, no whitespace characters; ASCII recommended.
  if (!/^[\x21-\x7E]+$/.test(input.sku)) return { ok: false, reason: "invalid_sku" };

  // `image` is a REQUIRED merchant-listing property. No photo → no markup,
  // rather than a placeholder (the shelf already withholds unphotographed SKUs).
  const images = input.imageUrls.filter(isAbsoluteHttpUrl);
  if (images.length === 0) return { ok: false, reason: "missing_image" };

  // Merchant listings require a price greater than zero.
  if (!isMoneyTzs(input.payablePriceTzs) || input.payablePriceTzs <= 0) {
    return { ok: false, reason: "invalid_price" };
  }
  const strike = input.strikethroughPriceTzs ?? null;
  if (strike !== null && (!isMoneyTzs(strike) || strike <= input.payablePriceTzs)) {
    return { ok: false, reason: "invalid_strikethrough" };
  }

  const url = `${base}${localePath(options.locale, `/product/${input.slug}`)}`;
  const description = resolveLocalised(input.description, options.locale);
  const brand = clean(input.brandName);
  const gtin = clean(input.gtin);

  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url,
    price: input.payablePriceTzs,
    priceCurrency: CURRENCY_CODE,
    availability: AVAILABILITY[input.stock],
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@type": "Organization", name: site.name },
  };
  if (strike !== null) {
    offer.priceSpecification = {
      "@type": "UnitPriceSpecification",
      priceType: "https://schema.org/StrikethroughPrice",
      price: strike,
      priceCurrency: CURRENCY_CODE,
    };
  }

  const jsonLd: ProductJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: name.text,
    sku: input.sku,
    image: images,
    url,
    offers: offer,
  };
  if (description) jsonLd.description = description.text;
  if (brand) jsonLd.brand = { "@type": "Brand", name: brand };
  if (gtin && /^\d{8}$|^\d{12,14}$/.test(gtin)) jsonLd.gtin = gtin;

  return { ok: true, jsonLd };
}

/**
 * Serialise for `<script type="application/ld+json">`. `<` is escaped so a
 * product name containing `</script>` can never close the tag early.
 */
export function jsonLdScriptContent(jsonLd: ProductJsonLd): string {
  return JSON.stringify(jsonLd).replace(/</g, "\\u003c");
}
