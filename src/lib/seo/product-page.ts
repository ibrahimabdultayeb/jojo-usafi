import type { Metadata } from "next";
import { fullProductName, getBrand, getProduct } from "@/lib/catalogue/queries";
import { productName } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { productOfferFields } from "@/lib/commerce/price";
import { localeAlternates, type Locale } from "@/lib/i18n";
import { siteOrigin } from "./origin";
import {
  jsonLdScriptContent,
  productJsonLd,
  type ProductSchemaInput,
  type ProductSchemaOptions,
} from "./product-schema";

/**
 * Server-side SEO for the two product routes (`src/app/(en)/product/[slug]`,
 * `src/app/(sw)/sw/product/[slug]`). Kept in a `.ts` module so it is unit
 * tested; the route files only call it.
 *
 * UNKNOWN SLUGS — still HTTP 200 + noindex (not fixed here; see
 * docs/qa/SEO-02/validation.md §7). `(en)/loading.tsx` and `(sw)/sw/loading.tsx`
 * wrap every product render in a Suspense boundary; Next 15.5 only sets a 404
 * status when `notFound()` escapes the whole render, so neither the page nor
 * `generateMetadata` can change it (measured, both). `dynamicParams = false`
 * gives a real 404 (measured) but would 404 newly published products until a
 * redeploy — a business decision, not taken here.
 */
export async function productPageMetadata(locale: Locale, slug: string): Promise<Metadata> {
  const product = await getProduct(slug);
  // Unchanged behaviour: the not-found view renders and Next injects noindex.
  if (!product) return { title: "Product not found" };
  return {
    title: await fullProductName(product),
    // Descriptions stay unconnected (Owner decision pending); `queries.ts`
    // supplies "" and nothing is invented here.
    description: product.description || undefined,
    alternates: localeAlternates(locale, `/product/${product.slug}`),
  };
}

/**
 * The builder's input, taken from exactly what the product page shows:
 *  - name:  the H1 (`productName`); names stay English (CONTENT-04 recommendation and
 *           docs/I18N.md; Owner confirmation pending);
 *  - price: CAT-01 payable price, which is also `product.price`, the number
 *           `ProductView` prints — so markup, page and checkout agree;
 *  - no strikethrough: the storefront shows no struck-through old price;
 *  - description: `{}` — descriptions are deliberately unconnected, so the
 *           builder omits the property rather than invent one;
 *  - image: the approved photo's absolute Storage URL (the shelf requires one).
 */
export function productSchemaInput(product: Product, brandName: string | null): ProductSchemaInput {
  const offer = productOfferFields(product);
  return {
    sku: product.sku,
    slug: product.slug,
    name: { en: productName(product) },
    description: {},
    brandName,
    imageUrls: product.image ? [product.image.src] : [],
    payablePriceTzs: offer.payablePriceTzs,
    stock: offer.availability === "https://schema.org/InStock" ? "in_stock" : "out_of_stock",
  };
}

/** Serialised JSON-LD for `<script type="application/ld+json">`, or null (logged). */
export function productJsonLdScript(
  product: Product,
  brandName: string | null,
  options: ProductSchemaOptions,
): string | null {
  const result = productJsonLd(productSchemaInput(product, brandName), options);
  if (!result.ok) {
    console.warn(`[seo] no Product JSON-LD for ${product.sku}: ${result.reason}`);
    return null;
  }
  return jsonLdScriptContent(result.jsonLd);
}

/**
 * What the route renders. Null for an unknown or withheld slug (not on the
 * shelf), so a not-found page never carries product markup.
 */
export async function productPageJsonLd(locale: Locale, slug: string): Promise<string | null> {
  const product = await getProduct(slug);
  if (!product) return null;
  const brand = await getBrand(product.brandId);
  return productJsonLdScript(product, brand?.name ?? null, { locale, base: siteOrigin().base });
}
