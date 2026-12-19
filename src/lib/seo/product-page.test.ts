import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import type { Product } from "@/lib/catalogue/types";
import { cataloguePriceFields } from "@/lib/commerce/price";
import { productName } from "@/lib/catalogue/format";
import { formatAmount } from "@/lib/format";

/*
 * SEO-02b — Product/Offer JSON-LD wired into the product routes. Fixtures only:
 * the catalogue reader is mocked, no database is touched. Prices are arbitrary
 * test numbers, run through CAT-01's own mapping (`cataloguePriceFields`) so the
 * fixture product carries exactly what `queries.ts` would give the page.
 */

const catalogue = vi.hoisted(() => ({ products: [] as unknown[], brand: "Fixture Brand" as string | null }));
vi.mock("@/lib/catalogue/queries", () => ({
  getProduct: async (slug: string) => (catalogue.products as Product[]).find((p) => p.slug === slug),
  getBrand: async () => (catalogue.brand ? { name: catalogue.brand } : undefined),
  fullProductName: async (p: Product) => `Fixture ${p.family}`,
}));

const BASE = "https://shop.example.test";
const IMAGE = "https://project.supabase.co/storage/v1/object/public/product-media/FIX-1.webp";

/** A shelf row → Product, the way `queries.ts` maps it (price = payable, CAT-01). */
function fixtureProduct(over: {
  slug: string;
  price_tzs: number;
  offer_price_tzs?: number | null;
  in_stock?: boolean;
  family?: string;
}): Product {
  const row = { price_tzs: over.price_tzs, offer_price_tzs: over.offer_price_tzs ?? null, in_stock: over.in_stock ?? true };
  return {
    id: `id-${over.slug}`,
    sku: `SKU-${over.slug.toUpperCase()}`,
    slug: over.slug,
    brandId: "brand-1",
    supplierId: "",
    categoryId: "cat-1",
    familyId: "fam-1",
    family: over.family ?? "Fixture Detergent",
    variant: "Lemon",
    packSize: "5LT",
    packType: "bottle",
    sizeRank: 5000,
    ...cataloguePriceFields(row),
    offerPrice: row.offer_price_tzs,
    ean: null,
    itf14: null,
    stockQty: row.in_stock ? 10 : 0,
    lowStockThreshold: 0,
    description: "",
    badges: [],
    inStock: row.in_stock,
    bestSeller: false,
    featured: false,
    tone: "slate",
    image: { src: IMAGE, width: 800, height: 800, source: "FIX-1.webp" },
    flags: [],
    publishable: true,
  } as Product;
}

/** The parts of the emitted JSON-LD these tests read. */
type EmittedJsonLd = Record<string, unknown> & {
  name: string;
  url: string;
  sku: string;
  offers: Record<string, unknown> & { price: number; priceCurrency: string; availability: string };
};

async function jsonLdFor(product: Product, locale: "en" | "sw" = "en") {
  const { productJsonLdScript } = await import("./product-page");
  const script = productJsonLdScript(product, "Fixture Brand", { locale, base: BASE });
  expect(script).not.toBeNull();
  return { script: script!, jsonLd: JSON.parse(script!) as EmittedJsonLd };
}

beforeEach(() => {
  vi.resetModules();
  catalogue.products = [];
  catalogue.brand = "Fixture Brand";
});
afterEach(() => vi.unstubAllEnvs());

describe("JSON-LD price equals the price the page renders (CAT-01 parity)", () => {
  it("offer product: markup price = page price = offer (payable), not the base price", async () => {
    const product = fixtureProduct({ slug: "on-offer", price_tzs: 25000, offer_price_tzs: 21000 });
    const { jsonLd } = await jsonLdFor(product);
    // `ProductView` prints formatAmount(product.price).
    expect(jsonLd.offers.price).toBe(product.price);
    expect(jsonLd.offers.price).toBe(21000);
    expect(formatAmount(jsonLd.offers.price)).toBe(formatAmount(product.price));
    // No struck-through old price is shown anywhere, so none is marked up.
    expect(jsonLd.offers).not.toHaveProperty("priceSpecification");
    expect(JSON.stringify(jsonLd)).not.toContain("25000");
  });

  it("non-offer product: markup price = page price = base price", async () => {
    const product = fixtureProduct({ slug: "regular", price_tzs: 18000 });
    const { jsonLd } = await jsonLdFor(product);
    expect(jsonLd.offers.price).toBe(product.price);
    expect(jsonLd.offers.price).toBe(18000);
    expect(jsonLd.offers.priceCurrency).toBe("TZS");
  });
});

describe("wired inputs", () => {
  it("out_of_stock → OutOfStock; in stock → InStock", async () => {
    expect((await jsonLdFor(fixtureProduct({ slug: "none-left", price_tzs: 9000, in_stock: false }))).jsonLd.offers.availability)
      .toBe("https://schema.org/OutOfStock");
    expect((await jsonLdFor(fixtureProduct({ slug: "plenty", price_tzs: 9000 }))).jsonLd.offers.availability)
      .toBe("https://schema.org/InStock");
  });

  it("no description key — even if a description string were present on the product", async () => {
    const product = { ...fixtureProduct({ slug: "described", price_tzs: 9000 }), description: "Unapproved text" };
    const { jsonLd } = await jsonLdFor(product);
    expect(jsonLd).not.toHaveProperty("description");
  });

  it("name is the H1 (English, both locales); URL is localised; brand, SKU and image are passed", async () => {
    const product = fixtureProduct({ slug: "named", price_tzs: 9000 });
    const en = (await jsonLdFor(product, "en")).jsonLd;
    const sw = (await jsonLdFor(product, "sw")).jsonLd;
    expect(en.name).toBe(productName(product));
    expect(sw.name).toBe(productName(product));
    expect(en.url).toBe(`${BASE}/product/named`);
    expect(sw.url).toBe(`${BASE}/sw/product/named`);
    expect(en.sku).toBe("SKU-NAMED");
    expect(en.brand).toEqual({ "@type": "Brand", name: "Fixture Brand" });
    expect(en.image).toEqual([IMAGE]);
  });

  it("</script> in a name is escaped and the payload still round-trips", async () => {
    const product = fixtureProduct({ slug: "evil", price_tzs: 9000, family: "Evil </script><script>alert(1)</script>" });
    const { script, jsonLd } = await jsonLdFor(product);
    expect(script).not.toContain("</script>");
    expect(script).toContain("\\u003c/script>");
    expect(jsonLd.name).toContain("</script>");
  });
});

describe("route helpers", () => {
  it("productPageJsonLd: markup for a shelf product, null for an unknown slug", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", BASE);
    catalogue.products = [fixtureProduct({ slug: "known", price_tzs: 9000 })];
    const { productPageJsonLd } = await import("./product-page");
    const known = await productPageJsonLd("sw", "known");
    expect((JSON.parse(known!) as EmittedJsonLd).url).toBe(`${BASE}/sw/product/known`);
    expect(await productPageJsonLd("en", "no-such-product")).toBeNull();
    expect(await productPageJsonLd("sw", "no-such-product")).toBeNull();
  });

  it("productPageMetadata: unchanged — real product gets title + alternates; unknown gets 'Product not found'", async () => {
    catalogue.products = [fixtureProduct({ slug: "known", price_tzs: 9000 })];
    const { productPageMetadata } = await import("./product-page");
    const meta = await productPageMetadata("sw", "known");
    expect(meta.alternates?.canonical).toBe("/sw/product/known");
    expect(meta.description).toBeUndefined();
    expect(await productPageMetadata("en", "nope")).toEqual({ title: "Product not found" });
  });

  // The routes are .tsx (JSX untransformed under this Vitest config), so they are
  // checked at source level; the rendered result is in docs/qa/SEO-02/rendered/.
  for (const [locale, file] of [
    ["en", "src/app/(en)/product/[slug]/page.tsx"],
    ["sw", "src/app/(sw)/sw/product/[slug]/page.tsx"],
  ] as const) {
    it(`${file} renders the JSON-LD script and uses the shared metadata`, async () => {
      const source = await readFile(new URL(`../../../${file}`, import.meta.url), "utf8");
      expect(source).toContain(`const locale = "${locale}" as const;`);
      expect(source).toContain("productPageMetadata(locale, (await params).slug)");
      expect(source).toContain("await productPageJsonLd(locale, slug)");
      expect(source).toContain('<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />');
      expect(source).not.toContain("dynamicParams");
    });
  }
});

describe("BE-15 approved description parity", () => {
  for (const [locale, descriptions, expected] of [
    ["en", { en: "English", sw: "Kiswahili" }, "English"],
    ["sw", { en: "English", sw: "Kiswahili" }, "Kiswahili"],
    ["sw", { en: "English", sw: "  " }, "English"],
    ["en", { en: " ", sw: "Kiswahili" }, undefined],
    ["sw", {}, undefined],
  ] as const) {
    it(`${locale}: resolves metadata and schema consistently (${expected})`, async () => {
      const product = { ...fixtureProduct({ slug: "copy", price_tzs: 9000 }), descriptions };
      catalogue.products = [product];
      const { productPageMetadata } = await import("./product-page");
      expect((await productPageMetadata(locale, "copy")).description).toBe(expected);
      expect((await jsonLdFor(product, locale)).jsonLd.description).toBe(expected);
    });
  }
  it("visible components use the resolver and mark the actual language", async () => {
    for (const file of ["src/views/ProductView.tsx", "src/components/product/ProductCard.tsx"]) {
      const source = await readFile(file, "utf8");
      expect(source).toContain("resolveLocalised(product.descriptions ?? {}, locale)");
      expect(source).toContain("lang={description.locale}");
      // The product page passes the description to the animated accordion only when there is one.
      expect(source.includes("{description && (") || source.includes("...(description ? [")).toBe(true);
      expect(source).not.toContain("usage_notes");
    }
  });
});
