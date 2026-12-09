# SEO-02 — Validating Product/Offer markup, and the SEO-02b wiring proposal

Task SEO-02a (audit S2), updated for SEO-02b. Written 2026-12-09, branch
`granular/jojo-seo-researcher-8d507a`.

**SEO-02b status (2026-12-09):** the markup is **wired** on both product routes and is
**structurally valid (local)**: 12/12 checks pass on a real product in EN and SW, rendered
by `next build` + `next start` (§4a). The unknown-slug **404 is NOT achieved**: still
HTTP 200 + noindex, because the cause lies outside the product routes (§7). The wording
"rich results achieved" must never be used for this; see §5.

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
- Evidence from SEO-02a: `src/lib/seo/product-schema.test.ts` has 14 fixture tests,
  including a structural check against Google's merchant-listing required/recommended
  properties. This is our own check, not Google's validator.
- **SEO-02b:** `src/lib/seo/product-page.ts` maps a shelf product to the builder input and
  serves both routes. `src/lib/seo/product-page.test.ts` adds 10 fixture tests: price
  parity for an offer and a non-offer product, OutOfStock, no description, `</script>`
  escaping, null markup for unknown slugs, and a source check of both routes.

## 2. Preconditions for SEO-02b — status

| # | Precondition | Status 2026-12-09 |
| --- | --- | --- |
| 1 | CAT-01 price parity | **Met.** `product.price` is the payable price (coalesce(offer, base)) on cards, page and cart, matching checkout. The markup uses `productOfferFields(product).payablePriceTzs`. No strikethrough is shown, so none is marked up. |
| 2 | Description source | **Deliberately unconnected.** The only stored description has health claims awaiting an Owner decision. The route passes `description: {}`, so the property is omitted. |
| 3 | Invalid-slug 404 | **Not met — see §7.** No markup is emitted for unknown slugs (verified), but the status is still 200 + noindex. |
| 4 | Pilot scope | Open. The rendered check used one real product (EP01-A02); the pilot family is still Content's choice. |

The original preconditions, as written for SEO-02a:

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

## 3. Wiring (proposed in SEO-02a, implemented in SEO-02b)

**As implemented, and the deviations from the proposal below:**

- **Same place as proposed:** the two route files render
  `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />`
  before `<ProductView>`. `ProductView.tsx` is untouched.
- **Deviation 1, a shared helper:** instead of repeating the mapping in both routes, they
  call `productPageJsonLd(locale, slug)` and `productPageMetadata(locale, slug)` from
  `src/lib/seo/product-page.ts`, so the logic is unit tested (Vitest can't import the
  `.tsx` routes). `generateMetadata` behaviour is unchanged, including `{ title: "Product
  not found" }` for unknown slugs.
- **Deviation 2, the inputs are now fixed by decisions:**
  - `name: { en: productName(product) }`, which is the H1; names stay English (CONTENT-04);
  - `description: {}`, unconnected by decision;
  - **no** `strikethroughPriceTzs`, because the storefront shows no old price;
  - `payablePriceTzs` and `stock` from `productOfferFields(product)` (CAT-01);
  - `imageUrls: [product.image.src]`, the absolute Storage URL;
  - `brandName` from `getBrand`.
- **Unknown or withheld slug:** `productPageJsonLd` returns `null`, so no script is rendered;
  `ProductView` renders the not-found view as before.

The SEO-02a proposal, kept for reference:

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

### 4a. Results recorded in SEO-02b (2026-12-09)

Run: `npm run build`, then `npx next start -p 3006` (staging env from the Vault) and
`node docs/qa/SEO-02/capture.mjs http://localhost:3006 multix-multipurpose-detergent-lemon-fresh-5lt`.
The server was stopped afterwards. Files are in `docs/qa/SEO-02/rendered/`; the Supabase
host is redacted.

| Route | Status | Result |
| --- | --- | --- |
| `/product/multix-multipurpose-detergent-lemon-fresh-5lt` | 200 | **12/12 PASS**: one JSON-LD script; parses; Product + name + image + offers; price 34000 TZS = visible "34,000"; InStock; no description; no strikethrough; no review/rating/shipping/returns; localised URL; no raw `<` |
| `/sw/product/multix-multipurpose-detergent-lemon-fresh-5lt` | 200 | **12/12 PASS** (same checks, SW URL) |
| `/product/seo-02b-no-such-product` | **200** | no JSON-LD ✓, noindex ✓, **404 ✗** |
| `/sw/product/seo-02b-no-such-product` | **200** | no JSON-LD ✓, noindex ✓, **404 ✗** |

Verdict: **markup structurally valid (local)**. This is our own structural check on
rendered initial HTML. It is not Google's validator and not a rich-result claim. Steps 3–4
(Rich Results Test and Schema Markup Validator in Code mode) were **not run**. They need a
person to paste the captured HTML into Google's and schema.org's web tools; the JSON in the
two `*_multix-…txt` files is ready for that. The offer-price case is proven by fixtures
only: the catalogue snapshot has no product on offer, and the live database was not queried
to find one.

## 5. Staging caveat

- **Markup on staging is harmless.** SEO-02b emits the JSON-LD on staging too. Every staging
  page is still `noindex, nofollow` and robots.txt still disallows everything (verified
  again: `<meta name="robots" content="noindex, nofollow"/>` in the captures). The staging
  markup carries `http://localhost:3000` URLs, because `NEXT_PUBLIC_SITE_URL` is unset by
  design (SEO-01 `siteOrigin()` fallback). Nothing is opened to crawlers.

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
- [N4] Next.js 15 docs, `generateMetadata` — *Streaming metadata*:
  https://nextjs.org/docs/15/app/api-reference/functions/generate-metadata (Googlebot
  receives streamed metadata; only HTML-limited bots get blocking metadata).
- [N2] Next.js 15 docs, `loading.js` — *Status Codes*:
  https://nextjs.org/docs/15/app/api-reference/file-conventions/loading
- Tools: Rich Results Test https://search.google.com/test/rich-results ; Schema Markup
  Validator https://validator.schema.org/ (not run: they need a person to paste the
  captured HTML; see §4a).

## 7. Unknown product slugs — 404 not achieved in the owned files

**Acceptance:** unknown slugs on both routes return a real 404. **Result:** still **HTTP
200 + noindex** in EN and SW, for a browser, Googlebot and Bingbot. No product JSON-LD is
emitted for them.

What was tried (all on `next build` + `next start`, 2026-12-09):

1. **`notFound()` in `generateMetadata`** (the SEO-02a hypothesis). Still 200 for a
   browser, Googlebot and Bingbot, on both the first and second request. The page did carry
   `NEXT_HTTP_ERROR_FALLBACK;404` and Next's noindex, so the error was caught *inside* the
   render, and the tab title regressed to the site default. **Reverted**; behaviour is
   unchanged from before.
2. **`export const dynamicParams = false`** on both routes. **Real 404** for unknown
   slugs in EN and SW, browser and Googlebot; real products stay 200
   (`rendered/experiment-dynamicParams-false.txt`). **Reverted, not committed**: see the
   trade-off below.

Why, from the Next.js 15.5.25 source (`next/dist/server/app-render/app-render.js`, around
line 2780): during static/ISR generation the response status is set to 404 only when the
`notFound()` error escapes the whole render. `src/app/(en)/loading.tsx` and
`src/app/(sw)/sw/loading.tsx` wrap every route below them, product pages included, in a
Suspense boundary, so the error is caught first and the status stays 200. Next.js
documents the same effect: "When streaming, a 200 status code will be returned" [N2]. For
Googlebot, metadata is streamed too [N4]. Nothing inside the product route files can
escape a parent boundary.

**Options for Lead (a decision, not an SEO-only change):**

| Option | Owner | Effect | Cost / risk |
| --- | --- | --- | --- |
| A. Keep 200 + noindex | — | Not indexed (Next.js says streaming "does not affect SEO" [N2]); acceptance stays unmet | Soft-404 pattern; the not-found page inherits the homepage canonical/hreflang from the layout |
| B. `dynamicParams = false` on both product routes | SEO (2-line change, measured) | Real 404, guaranteed | Products are published at runtime (Sheet sync / admin `revalidateTag("catalogue")`, no redeploy), so a **newly published product's page 404s until the next deploy** while the shop already links to it. Needs a deploy-on-publish hook (Backend/Vercel) or acceptance of that delay |
| C. Move the storefront `loading.tsx` so it doesn't wrap `product/[slug]` (e.g. route-group restructure, or a loading UI placed below the product segment) | Frontend / Design | Should give a real 404 with runtime publishing intact | **Unverified**: it needs files outside SEO's scope; changes the loading experience on product navigation |

Recommendation: **C**, verified by the same capture script (`capture.mjs` already asserts
"HTTP 404 (acceptance)"). Use B only if Lead accepts a deploy-per-publish rule. Until then
A stands, and no product markup is ever emitted on a not-found page.
