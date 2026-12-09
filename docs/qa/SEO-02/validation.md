# SEO-02 — Validating Product/Offer markup, and the SEO-02b wiring proposal

Task SEO-02a (audit S2). Written 2026-12-09, branch `granular/jojo-seo-researcher-8d507a`.
Nothing here is wired yet; this is the plan for SEO-02b.

## 1. What exists now

- `src/lib/seo/product-schema.ts`, a pure builder.
  - `productJsonLd(input, { locale, base })` returns either `{ ok: true, jsonLd }` or
    `{ ok: false, reason }`.
  - `jsonLdScriptContent(jsonLd)` serialises the markup safely for a `<script>` tag.
  - `resolveLocalised()` applies the EN/SW fallback rule in `description-fallback.md`.
- What it emits: Product `name`, `sku`, `image[]`, `url`, optional `description`, `brand`
  and `gtin`; one Offer with `url`, `price` (integer TZS), `priceCurrency: "TZS"`,
  `availability` (InStock / OutOfStock), `itemCondition: NewCondition`,
  `seller: Organization "Jojo Usafi"`; and a `StrikethroughPrice` only when the page shows
  one.
- What it never emits: reviews, ratings, shipping, returns, sale periods. No markup at all
  for withheld products or bad input (missing image, non-positive or fractional price,
  SKU with whitespace, missing name).
- Evidence so far: **isolated fixtures only.** `src/lib/seo/product-schema.test.ts` has
  14 tests, including a structural check against Google's merchant-listing
  required/recommended properties. This is our own check, not Google's validator.

## 2. Preconditions for SEO-02b (blocking)

1. **CAT-01 (Backend): price parity.** Today `ProductView.tsx:131` shows `product.price`
   (the base price) even when an offer price exists, while the payable price is the offer
   (`effectivePriceTzs` in `src/lib/domain/money.ts`; `effective_price_tzs` in
   `product_shelf`). Google: "Don't mark up content that is not visible to readers of the
   page." So the markup can only go live once one CAT-01-defined payable price is (a) what
   checkout charges, (b) what the page shows, and (c) what is passed as `payablePriceTzs`.
   `strikethroughPriceTzs` is passed **only** if the page visibly shows the old price
   struck through.
2. **Description source (Content / CONTENT-02).** `queries.ts:119` hardcodes
   `description: ""`. Until that is connected, the builder gets no description and omits
   it, which is truthful.
3. **SEO-01 invalid-slug fix (product-page owner).** Unknown slugs currently stream an
   HTTP 200 + noindex. The markup is never built for them, because there is no product,
   but the 404 fix should land first so a pilot URL list contains only real products.
4. **Pilot scope.** Validate one product family first (audit S2), chosen with Content
   from a family that has real descriptions.

## 3. Proposed wiring (for SEO-02b, not implemented)

**Where:** the two product route files, `src/app/(en)/product/[slug]/page.tsx` and
`src/app/(sw)/sw/product/[slug]/page.tsx`. Next.js 15 recommends rendering JSON-LD "as a
`<script>` tag in your `layout.js` or `page.js` components" [N3]. Both are server
components, so the script is in the initial server HTML, with no client JavaScript.
`ProductView` stays untouched. The page already reads the same cached product for
`generateMetadata`; `getProduct` goes through the five-minute catalogue cache, so the
extra call costs no database round trip.

**Shape** (EN shown; SW identical with `locale = "sw"`):

```tsx
import { getBrand, getProduct } from "@/lib/catalogue/queries";
import { siteOrigin } from "@/lib/seo/origin";
import { jsonLdScriptContent, productJsonLd } from "@/lib/seo/product-schema";

export default async function Page({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  const markup = product
    ? productJsonLd(
        {
          sku: product.sku,
          slug: product.slug,
          name: { en: /* the exact string the H1 shows */ },
          description: /* { en, sw } from product_content, per description-fallback.md */,
          brandName: (await getBrand(product.brandId))?.name ?? null,
          imageUrls: product.image ? [product.image.src] : [],
          payablePriceTzs: /* CAT-01 payable price — the one the page shows */,
          strikethroughPriceTzs: /* only if the page shows it struck through */,
          stock: product.inStock ? "in_stock" : "out_of_stock",
        },
        { locale, base: siteOrigin().base },
      )
    : null;

  return (
    <>
      {markup?.ok && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScriptContent(markup.jsonLd) }}
        />
      )}
      <ProductView locale={locale} slug={slug} />
    </>
  );
}
```

Notes:

- `jsonLdScriptContent` replaces `<` with `<`, which is the escaping Next.js
  recommends against script injection [N3]. A fixture test proves a `</script>` in a name
  cannot close the tag.
- `stock` never needs `"withheld"` here: a withheld product is not on `product_shelf`, so
  `getProduct` returns nothing and no markup is built.
- `product.image.src` comes from `publicStorageUrl` (absolute Supabase Storage URL). The
  builder rejects relative URLs, so a later change to relative paths would fail loudly
  (`missing_image`) rather than emit bad markup.
- `gtin`: `products.ean` exists, but `product_shelf` does not expose it. Add it later
  only if Backend exposes it and the values are verified GTINs. Never inferred.
- On staging, `siteOrigin()` falls back to `http://localhost:3000`, so staging markup
  carries localhost URLs. That is harmless (staging is noindex) and is expected in staging
  captures.
- Optional hardening for SEO-02b: move `assertMerchantListing` from the test into a shared
  test helper, so the same structural check runs on rendered HTML.

## 4. Validation procedure (when wired)

Record every result under `docs/qa/SEO-02/`, labelled with its evidence level.

1. **Unit / fixtures (done in SEO-02a):** `npx vitest run src/lib/seo/product-schema.test.ts`.
2. **Rendered initial HTML, local:** start this copy on port 3006 (`npx next build`, then
   `npx next start -p 3006`). Then, for one EN and one SW pilot product, fetch the page
   without running JavaScript, extract `<script type="application/ld+json">`, and check:
   - it parses with `JSON.parse`;
   - it passes the same structural assertions as the unit test;
   - **parity**: JSON-LD `offers.price` = the visible price on the page = the price checkout
     charges (CAT-01 owns the checkout side); `availability` matches the visible stock state;
     `description` equals the visible description, or both are absent;
   - an unknown slug carries **no** JSON-LD.
3. **Google Rich Results Test** (https://search.google.com/test/rich-results), **Code** mode:
   paste the rendered HTML from step 2. Expected: a merchant listing is detected and there
   are no critical errors. Google's own instruction: "Validate your code using the Rich
   Results Test and fix any critical errors" [G4]. Non-critical warnings for properties we
   deliberately omit (shipping, returns) are expected; record them and do not "fix" them by
   inventing terms. Expected, not yet observed.
4. **Schema Markup Validator** (https://validator.schema.org/): the same HTML, for schema.org
   vocabulary conformance (it does not judge Google eligibility).
5. **Production, after launch only:** Rich Results Test in URL mode, URL Inspection, and the
   Search Console merchant-listing / product enhancement reports. These need the production
   origin and a connected Search Console property, which don't exist yet (see
   `docs/qa/SEO-01/category-indexing.md`).

## 5. Staging caveat

- Staging stays closed: `noindex, nofollow` on every page, `robots.txt` `Disallow: /`, empty
  sitemap (SEO-01). That is not changed to make a test pass.
- Google: "Don't block your structured data pages to Googlebot using robots.txt, noindex,
  or any other access control methods" [G5]. So staging pages **cannot** be eligible for rich
  results, by design. URL-mode tests against staging may also be refused, because robots.txt
  blocks the fetch, so staging validation uses Code mode with captured HTML.
- **Valid markup is not a rich result.** Google: "Google does not guarantee that your
  structured data will show up in search results, even if your page is marked up correctly
  according to the Rich Results Test" [G5]. A clean Rich Results Test proves the code, not
  eligibility, and certainly not placement or ranking. Reports must say "markup valid", never
  "rich results achieved", until Search Console shows them for the production property.
- Merchant listings apply to "pages where a shopper can purchase a product" [G4]. Jojo's
  checkout creates the order on the site before WhatsApp, so product pages qualify. If
  purchasing ever moved fully off-site, this assumption would need re-checking.

## 6. Sources (all accessed 2026-12-09)

- [G4] Google Search Central, "Merchant listing (Product, Offer) structured data" —
  https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
  (page last updated 2026-09-08 UTC). Required: Product `name`, `image`, `offers`; Offer
  `price` > 0 and `priceCurrency` (ISO 4217). Recommended: `availability`, `itemCondition`,
  `url`, `brand.name`, `description`, `sku` (no whitespace), `gtin` (numeric).
  Sale price: a second `UnitPriceSpecification` with `priceType`
  `https://schema.org/StrikethroughPrice`.
- [G5] Google Search Central, "General structured data guidelines" —
  https://developers.google.com/search/docs/appearance/structured-data/sd-policies
  (page last updated 2026-07-10 UTC).
- [N3] Next.js 15 docs, "JSON-LD" — https://nextjs.org/docs/15/app/guides/json-ld
- Tools: Rich Results Test https://search.google.com/test/rich-results ; Schema Markup
  Validator https://validator.schema.org/ (not run in this task: nothing is wired yet).
