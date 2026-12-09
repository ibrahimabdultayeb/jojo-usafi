import { describe, expect, it } from "vitest";
import {
  jsonLdScriptContent,
  productJsonLd,
  resolveLocalised,
  type ProductJsonLd,
  type ProductSchemaInput,
} from "./product-schema";

/*
 * SEO-02a — Product/Offer JSON-LD on FIXTURES only. No database, no page.
 *
 * `assertMerchantListing` encodes Google's merchant-listing requirements as read
 * on 2026-12-09:
 *   https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
 *   (last updated 2026-09-08 UTC)
 *     Product REQUIRED: name, image, offers.
 *     Offer REQUIRED: price (or priceSpecification.price) "greater than zero";
 *       priceCurrency, three-letter ISO 4217.
 *     Product RECOMMENDED used here: brand.name (at most one), description, sku
 *       (one value, no whitespace), gtin (numeric form only).
 *     Offer RECOMMENDED used here: availability (one ItemAvailability value),
 *       itemCondition (one OfferItemCondition value), url (one value).
 *     Sale price: a second UnitPriceSpecification with priceType
 *       https://schema.org/StrikethroughPrice; the active price never carries priceType.
 *   https://developers.google.com/search/docs/appearance/structured-data/sd-policies
 *   (last updated 2026-07-10 UTC): "Don't mark up content that is not visible to
 *   readers of the page." — hence no reviews/ratings/shipping/returns are invented.
 *
 * This is a structural check of our own output, not Google's validator. Rich
 * Results Test on a rendered page is SEO-02b (docs/qa/SEO-02/validation.md).
 */

const BASE = "https://shop.example.test";
const IMAGE = "https://project.supabase.co/storage/v1/object/public/product-media/MX-LF-5L.webp";

/** Fixture only — not catalogue data. Prices are arbitrary test numbers. */
const fixture = (over: Partial<ProductSchemaInput> = {}): ProductSchemaInput => ({
  sku: "FIXTURE-SKU-001",
  slug: "fixture-detergent-5lt",
  name: { en: "Fixture Detergent 5LT" },
  description: { en: "Approved English fixture description." },
  brandName: "Fixture Brand",
  imageUrls: [IMAGE],
  payablePriceTzs: 25000,
  stock: "in_stock",
  ...over,
});

const ITEM_AVAILABILITY = new Set(
  ["BackOrder", "Discontinued", "InStock", "InStoreOnly", "LimitedAvailability", "OnlineOnly", "OutOfStock", "PreOrder", "PreSale", "SoldOut"]
    .map((value) => `https://schema.org/${value}`),
);
const ITEM_CONDITION = new Set(["NewCondition", "RefurbishedCondition", "UsedCondition"].map((v) => `https://schema.org/${v}`));
const NEVER = ["review", "aggregateRating", "shippingDetails", "hasMerchantReturnPolicy", "priceValidUntil", "validFrom", "validThrough"];

function assertMerchantListing(jsonLd: ProductJsonLd) {
  expect(jsonLd["@context"]).toBe("https://schema.org");
  expect(jsonLd["@type"]).toBe("Product");

  // Product — required
  expect(typeof jsonLd.name).toBe("string");
  expect((jsonLd.name as string).trim()).not.toBe("");
  expect(Array.isArray(jsonLd.image)).toBe(true);
  const images = jsonLd.image as string[];
  expect(images.length).toBeGreaterThan(0);
  for (const url of images) expect(url).toMatch(/^https?:\/\//);
  expect(jsonLd.offers).toBeTypeOf("object");

  // Product — recommended, when present
  if ("sku" in jsonLd) expect(jsonLd.sku).toMatch(/^\S+$/);
  if ("gtin" in jsonLd) expect(jsonLd.gtin).toMatch(/^\d+$/);
  if ("brand" in jsonLd) {
    const brand = jsonLd.brand as Record<string, unknown>;
    expect(brand["@type"]).toBe("Brand");
    expect(typeof brand.name).toBe("string");
  }
  if ("description" in jsonLd) expect((jsonLd.description as string).trim()).not.toBe("");

  // Offer — required
  const offer = jsonLd.offers as Record<string, unknown>;
  expect(offer["@type"]).toBe("Offer");
  expect(typeof offer.price).toBe("number");
  expect(offer.price as number).toBeGreaterThan(0);
  expect(Number.isInteger(offer.price)).toBe(true); // whole shillings
  expect(offer.priceCurrency).toMatch(/^[A-Z]{3}$/);
  expect(offer.priceCurrency).toBe("TZS");
  expect(offer).not.toHaveProperty("priceType");

  // Offer — recommended, single values
  expect(ITEM_AVAILABILITY.has(offer.availability as string)).toBe(true);
  expect(ITEM_CONDITION.has(offer.itemCondition as string)).toBe(true);
  expect(typeof offer.url).toBe("string");
  expect(offer.url).toBe(jsonLd.url);

  // Strikethrough, when present
  if ("priceSpecification" in offer) {
    const spec = offer.priceSpecification as Record<string, unknown>;
    expect(spec["@type"]).toBe("UnitPriceSpecification");
    expect(spec.priceType).toBe("https://schema.org/StrikethroughPrice");
    expect(spec.price as number).toBeGreaterThan(offer.price as number);
    expect(spec.priceCurrency).toBe("TZS");
  }

  // Never invented
  const flat = JSON.stringify(jsonLd);
  for (const key of NEVER) expect(flat).not.toContain(`"${key}"`);
}

function build(input: ProductSchemaInput, locale: "en" | "sw" = "en") {
  const result = productJsonLd(input, { locale, base: BASE });
  if (!result.ok) throw new Error(`expected markup, got ${result.reason}`);
  assertMerchantListing(result.jsonLd);
  return result.jsonLd;
}

describe("productJsonLd — fixtures", () => {
  it("base price only: one active price, no strikethrough, InStock, new, seller = the shop", () => {
    const jsonLd = build(fixture());
    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Fixture Detergent 5LT",
      sku: "FIXTURE-SKU-001",
      image: [IMAGE],
      url: `${BASE}/product/fixture-detergent-5lt`,
      description: "Approved English fixture description.",
      brand: { "@type": "Brand", name: "Fixture Brand" },
      offers: {
        "@type": "Offer",
        url: `${BASE}/product/fixture-detergent-5lt`,
        price: 25000,
        priceCurrency: "TZS",
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: "Jojo Usafi" },
      },
    });
  });

  it("offer price present: payable is the active price, the normal price is StrikethroughPrice", () => {
    const jsonLd = build(fixture({ payablePriceTzs: 21000, strikethroughPriceTzs: 25000 }));
    const offer = jsonLd.offers as Record<string, unknown>;
    expect(offer.price).toBe(21000);
    expect(offer.priceSpecification).toEqual({
      "@type": "UnitPriceSpecification",
      priceType: "https://schema.org/StrikethroughPrice",
      price: 25000,
      priceCurrency: "TZS",
    });
  });

  it("rejects a strikethrough that is not above the payable price", () => {
    expect(productJsonLd(fixture({ payablePriceTzs: 25000, strikethroughPriceTzs: 25000 }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "invalid_strikethrough" });
    expect(productJsonLd(fixture({ strikethroughPriceTzs: 1.5 }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "invalid_strikethrough" });
  });

  it("out of stock: still marked up, availability OutOfStock", () => {
    const jsonLd = build(fixture({ stock: "out_of_stock" }));
    expect((jsonLd.offers as Record<string, unknown>).availability).toBe("https://schema.org/OutOfStock");
  });

  it("missing description: property omitted on EN; SW falls back to approved EN", () => {
    const en = build(fixture({ description: { en: "   ", sw: null } }));
    expect(en).not.toHaveProperty("description");

    const sw = build(fixture({ description: { en: "Approved English fixture description.", sw: "" } }), "sw");
    expect(sw.description).toBe("Approved English fixture description.");

    const none = build(fixture({ description: {} }), "sw");
    expect(none).not.toHaveProperty("description");
  });

  it("approved SW description wins on the SW page and never leaks onto the EN page", () => {
    const input = fixture({ description: { en: "English text.", sw: "Maelezo ya majaribio." } });
    expect(build(input, "sw").description).toBe("Maelezo ya majaribio.");
    expect(build(input, "en").description).toBe("English text.");
  });

  it("missing image: no markup (image is required), never a placeholder", () => {
    expect(productJsonLd(fixture({ imageUrls: [] }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "missing_image" });
    expect(productJsonLd(fixture({ imageUrls: ["/relative.webp"] }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "missing_image" });
  });

  it("SW locale: localised canonical URL in Product and Offer; SW name when approved, else EN", () => {
    const sw = build(fixture({ name: { en: "Fixture Detergent 5LT", sw: "Sabuni ya Majaribio 5LT" } }), "sw");
    expect(sw.url).toBe(`${BASE}/sw/product/fixture-detergent-5lt`);
    expect((sw.offers as Record<string, unknown>).url).toBe(`${BASE}/sw/product/fixture-detergent-5lt`);
    expect(sw.name).toBe("Sabuni ya Majaribio 5LT");

    const fallback = build(fixture(), "sw");
    expect(fallback.name).toBe("Fixture Detergent 5LT");
  });

  it("withheld / invalid product: no markup at all", () => {
    expect(productJsonLd(fixture({ stock: "withheld" }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "withheld" });
    expect(productJsonLd(fixture({ name: { en: " " } }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "missing_name" });
    expect(productJsonLd(fixture({ sku: "HAS SPACE" }), { locale: "en", base: BASE }))
      .toEqual({ ok: false, reason: "invalid_sku" });
  });

  it("price must be whole shillings and greater than zero — taken as given, never adjusted", () => {
    for (const bad of [0, -1, 2500.5, Number.NaN]) {
      expect(productJsonLd(fixture({ payablePriceTzs: bad }), { locale: "en", base: BASE }))
        .toEqual({ ok: false, reason: "invalid_price" });
    }
    expect((build(fixture({ payablePriceTzs: 1234567 })).offers as Record<string, unknown>).price).toBe(1234567);
  });

  it("needs an absolute origin; trailing slash is tolerated", () => {
    expect(productJsonLd(fixture(), { locale: "en", base: "" })).toEqual({ ok: false, reason: "invalid_base" });
    expect(build(fixture()).url).toBe(`${BASE}/product/fixture-detergent-5lt`);
    const result = productJsonLd(fixture(), { locale: "en", base: `${BASE}/` });
    expect(result.ok && result.jsonLd.url).toBe(`${BASE}/product/fixture-detergent-5lt`);
  });

  it("gtin only when the master holds a numeric GTIN; brand omitted when unknown", () => {
    expect(build(fixture({ gtin: "6201234567890" })).gtin).toBe("6201234567890");
    expect(build(fixture({ gtin: "not-a-gtin" }))).not.toHaveProperty("gtin");
    expect(build(fixture({ brandName: null }))).not.toHaveProperty("brand");
  });
});

describe("resolveLocalised", () => {
  it("SW → EN → none; EN → none", () => {
    expect(resolveLocalised({ en: "E", sw: "S" }, "sw")).toEqual({ text: "S", locale: "sw" });
    expect(resolveLocalised({ en: "E" }, "sw")).toEqual({ text: "E", locale: "en" });
    expect(resolveLocalised({ sw: "S" }, "en")).toBeNull();
    expect(resolveLocalised({}, "en")).toBeNull();
  });
});

describe("jsonLdScriptContent", () => {
  it("cannot close the script tag early and round-trips", () => {
    const result = productJsonLd(fixture({ name: { en: "Evil </script><script>alert(1)</script>" } }), { locale: "en", base: BASE });
    if (!result.ok) throw new Error(result.reason);
    const text = jsonLdScriptContent(result.jsonLd);
    expect(text).not.toContain("</script>");
    expect(JSON.parse(text)).toEqual(result.jsonLd);
  });
});
