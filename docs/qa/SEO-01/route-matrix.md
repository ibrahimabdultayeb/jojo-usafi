# SEO-01 — EN/SW route-indexing contract

Task SEO-01 (audit rows S3, S4, S5). Base `dd96ea9`, branch
`granular/jojo-seo-researcher-8d507a`. Written 2026-12-09.

**Evidence labels used below**

- **verified in rendered HTML** — seen in the initial server HTML (no JavaScript run) of
  this branch on `localhost:3006`, both `next dev` and `next build` + `next start`, with
  `APP_ENV=staging` from the Vault. Files: `docs/qa/SEO-01/rendered/{dev,build}/`.
- **source-only** — established from code and the Vitest suite
  (`src/lib/seo/seo.test.ts`), not rendered. Every *production* row is source-only:
  `next.config.ts` (`validateProductionEnvironment`) correctly refuses to start with
  `APP_ENV=production` against the staging Supabase project, and no production project or
  domain exists yet.

## 1. Environments and origin

| Item | Production (`APP_ENV=production`) | Staging (anything else, incl. unset) |
| --- | --- | --- |
| Origin for canonical / hreflang / sitemap | `NEXT_PUBLIC_SITE_URL`, must be an HTTPS origin. Build refuses without it (`validateProductionEnvironment`); `siteOrigin()` (`src/lib/seo/origin.ts`) refuses again at point of use. — source-only | `NEXT_PUBLIC_SITE_URL` is intentionally unset; falls back to `http://localhost:3000` and is flagged `configured: false`. Harmless because nothing is indexable. — verified in rendered HTML (all canonicals read `http://localhost:3000/…`) |
| Page `robots` meta | none on indexable pages (default index,follow); `noindex, follow` on utility shells | `noindex, nofollow` on every storefront page; admin also `noindex, nofollow` — verified in rendered HTML |
| robots.txt | `Allow: /`, `Disallow: /admin`, `Disallow: /api`, `Sitemap: <origin>/sitemap.xml` — source-only (unit test) | `User-Agent: *` / `Disallow: /`, no Sitemap line — verified (`rendered/build/robots.txt`) |
| sitemap.xml | static pages + every published product, both languages — source-only (unit test) | empty `<urlset>`, database not queried — verified (`rendered/build/sitemap.xml`) |
| `/admin/*` | `X-Robots-Tag: noindex, nofollow` header + `noindex, nofollow` meta + robots.txt disallow | same header + meta; robots.txt disallows everything — verified (`rendered/build/admin_sign-in.head.txt`) |

Note on the staging pairing: Google cannot read a `noindex` on a URL that robots.txt blocks
(source [G1]). On staging that is accepted deliberately — the goal there is "not fetched, not
invited", and `noindex` is a second layer for crawlers that ignore robots.txt. Staging is
not opened to make an audit tool happy.

## 2. Route matrix

Canonical paths below are relative to the production origin `<O>`; the rendered HTML
resolves them against `metadataBase`. Every row's alternate set is identical in both
languages: `en → <O><en path>`, `sw-TZ → <O><sw path>`, `x-default → <O><en path>`.

| Route (EN / SW) | Canonical | Self + reciprocal hreflang, x-default | Production index | Staging | In sitemap (prod) | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| `/` / `/sw` | self | yes; x-default `/` | index | noindex,nofollow | yes, both | verified in rendered HTML (staging); production index = source-only |
| `/shop` / `/sw/shop` | self | yes; x-default `/shop` | index | noindex,nofollow | yes, both | verified (staging); prod source-only |
| `/shop?category=…` (also `brand`, `need`, `sort`) / `/sw/shop?…` | **`/shop` / `/sw/shop`** (filters canonicalise to Shop All) | yes, Shop All set | index of Shop All only (canonical) | noindex,nofollow | no (parameter URLs never listed) | verified (`shop_category_laundry-care.head.txt`, SW twin) |
| `/contact` / `/sw/contact` | self | yes; x-default `/contact` | index | noindex,nofollow | yes, both | verified (staging); prod source-only |
| `/product/[slug]` / `/sw/product/[slug]` (published) | self | yes; x-default EN product | index | noindex,nofollow | yes, both, one pair per `product_shelf` row | verified (staging, real slug `multix-multipurpose-detergent-lemon-fresh-5lt`); prod source-only |
| `/product/[unknown]` / `/sw/product/[unknown]` | falls back to layout's `/` (`/sw`) — **defect, see §6** | homepage set — defect | **noindex** (Next.js-injected `<meta name="robots" content="noindex">`) but **HTTP 200** | noindex (twice) | no | verified in rendered HTML, browser and Googlebot user-agent, dev and build |
| `/cart` / `/sw/cart` | self | yes | **noindex, follow** (new) | noindex,nofollow | no | verified (staging tag); production value source-only (unit test) |
| `/checkout` / `/sw/checkout` | self | yes | **noindex, follow** (new) | noindex,nofollow | no | as above |
| `/track-order` / `/sw/track-order` | self | yes | **noindex, follow** (new) | noindex,nofollow | no | as above |
| `/admin/**` incl. `/admin/sign-in` (English only, not localised) | none | none (not a localised route) | noindex,nofollow (header + meta), disallowed | same | no | verified (sign-in) |
| `/api/**` | n/a | n/a | disallowed | disallowed | no | source-only |

Routes the brief named that **do not exist** in this storefront: customer account,
customer sign-in, and an order-confirmation page. Checkout confirmation is in-page state of
`/checkout` (then WhatsApp), so it inherits the checkout `noindex`. The only sign-in is the
staff `/admin/sign-in`, covered above. If a customer account or confirmation route is added
later, it must export `utilityPageMetadata` (extend `UTILITY_PATHS`).

## 3. Locale-code policy (S5)

**One table:** `localeTag` in `src/lib/i18n/config.ts` (`en → "en"`, `sw → "sw-TZ"`).

- `<html lang>` — `StorefrontLayout` already reads `localeTag` (unchanged).
- Page hreflang — `localeAlternates()` now builds its `languages` from `hreflangAlternates()`,
  which iterates `localeTag`; the literal `"sw-TZ"` key is gone.
- Sitemap hreflang — `src/lib/seo/sitemap.ts` uses the same `hreflangAlternates()` with
  absolute URLs, so it now emits `sw-TZ` (previously `sw`) **and** `x-default` (previously
  missing).
- Open Graph locale stays derived from the same tag (`sw_TZ`).

Visible `<html lang>` was **not** changed. Both `sw` and `sw-TZ` are valid: Google accepts
an ISO 639-1 language code optionally followed by an ISO 3166-1 Alpha-2 region [G2].

**Proposal for Lead / Content (not implemented):** consider switching the single tag to
generic `sw`. Reasoning, from [G2]:

- Google says that where you target one language in specific locales "it's a good idea to
  also provide a catchall URL for geographically unspecified users of that language". With
  only `sw-TZ`, a Kiswahili searcher outside Tanzania (for example Kenya) matches no Swahili
  alternate and falls to `x-default` (English).
- Counter-argument for keeping `sw-TZ`: the shop sells and delivers only in Tanzania (Dar es
  Salaam), so `sw-TZ` describes the audience exactly, and those outside Tanzania cannot buy.
- Google "doesn't use hreflang or the HTML lang attribute to detect the language of a page",
  so the choice affects which alternate is *offered*, not language detection.

Either choice is a one-line change to `localeTag` and every consumer follows. Recommendation:
keep `sw-TZ` until there is evidence (Search Console country data) of non-Tanzanian
Kiswahili demand; then decide. No ranking effect is claimed either way.

## 4. Utility noindex and robots.txt (S3)

- `src/lib/seo/robots-policy.ts` — `UTILITY_PATHS = /cart, /checkout, /track-order`;
  `utilityRobots()` returns `noindex, follow` on production and restates `noindex, nofollow`
  on staging. Restating matters: page `robots` metadata **replaces** the layout's, so a page
  that set only `index:false` would otherwise loosen staging's `nofollow`.
- `src/lib/seo/route-metadata.ts` — `utilityPageMetadata(locale, path)` = title + canonical
  + hreflang + robots. All six utility `page.tsx` files export exactly this (metadata only, no
  UI change).
- `src/app/robots.ts` (production) — **no longer disallows** `/cart`, `/checkout`,
  `/track-order` or their `/sw` twins. Google: "For the noindex rule to be effective, the page
  or resource must not be blocked by a robots.txt file … the crawler will never see the
  noindex rule, and the page can still appear in search results" [G1]. Blocking them made
  them *more* likely to appear as bare URLs. `/admin` and `/api` remain disallowed.
- Private data is unaffected: order lookup on `/track-order` is a server action requiring
  both order number and phone; cart contents live in the visitor's `localStorage`; auth was
  not touched. `noindex` is about listing, never about access.
- `follow` (not `nofollow`) on production utility pages: their links are the shop's own
  products and navigation; there is no reason to tell a crawler to ignore them.

## 5. Sitemap failure behaviour (S4)

Implemented in `src/lib/seo/sitemap.ts` (`resolveSitemap`), wired in `src/app/sitemap.ts`.

| Situation | Before | Now |
| --- | --- | --- |
| Staging | empty | empty; catalogue not queried |
| Catalogue OK, N products | static + N pairs | same (+ `x-default`, `sw-TZ`) |
| Catalogue OK, **0** products | static only | static only — a true, healthy statement |
| Query error / `data` null / thrown network error, **after** a complete sitemap was produced | static only, HTTP 200 | the **last complete sitemap** (ISR cache across instances; in-process copy on the same instance), and a `console.error` line |
| Same failure, **no** previous complete sitemap | static only, HTTP 200 | **throws** `SitemapUpstreamError` → failed build at `next build` / HTTP 500 at runtime, logged |

Why: a 200 response listing only the homepage, shop and contact tells crawlers the product
pages are gone and tells monitoring nothing. Next.js documents that "If an error is thrown
while attempting to revalidate data, the last successfully generated data will continue to
be served from the cache" [N1], so throwing is exactly what preserves the last good sitemap
on Vercel. With no good copy, an honest failure is better than a misleading success; Google
keeps the sitemap it already has and refetches later. A failed production *build* because
the catalogue is unreachable is acceptable — the product pages' `generateStaticParams` needs
the same database anyway.

The in-process copy is keyed by origin so a changed `NEXT_PUBLIC_SITE_URL` never serves a
sitemap with the old host.

## 6. Invalid product slugs — partially met, needs an owner

Observed (dev **and** production build, ordinary and Googlebot user-agents):
`/product/seo-01-no-such-product` and the SW twin return **HTTP 200** with
`<meta name="robots" content="noindex">` (injected by Next.js) and the not-found view.
Files: `rendered/build/product_seo-01-no-such-product.head.txt`,
`rendered/build/googlebot-ua.txt`, and the `dev/` equivalents.

Cause: `src/app/(en)/loading.tsx` and `src/app/(sw)/sw/loading.tsx` wrap pages in a
Suspense boundary, so the 200 header is sent before `ProductView` calls `notFound()`. Next.js
15 documents this: "When streaming, a 200 status code will be returned … Since the response
headers have already been sent to the client, the status code of the response cannot be
updated" [N2]. Next.js claims this "does not affect SEO" because of the injected `noindex`;
the page will not be indexed, but it is still a soft 404 rather than the 404 the acceptance
asks for, and the canonical/hreflang fall back to the homepage set from the layout.

Not fixed here: the product `page.tsx` files are outside SEO-01's owned paths (no product-
page changes). **Proposed fix for the product-page owner (unverified hypothesis):** in both
product pages' `generateMetadata`, replace `if (!product) return { title: "Product not found" };`
with `if (!product) notFound();`. `generateMetadata` resolves outside the `loading.tsx`
boundary for crawlers (Next 15 blocks metadata for bot user-agents), which should yield a
real 404 for Googlebot and also removes the misleading homepage canonical. Must be verified
by rendering with a Googlebot user-agent, as in `rendered/build/googlebot-ua.txt`.
Alternative with a known 404: `export const dynamicParams = false` — but then a product
published after a build 404s until the next deploy, which conflicts with Sheet-driven
publishing; not recommended without Backend agreement.

## 7. Evidence and sources

Rendered captures (`docs/qa/SEO-01/capture.mjs`, read-only GETs; `summary.json` per run):

- `rendered/dev/` — `next dev -p 3006`, this branch at `3692313` + docs.
- `rendered/build/` — `npm run build` then `next start -p 3006`, same code.

Tests: `src/lib/seo/seo.test.ts` (29 tests): locale policy, reciprocity, origin handling,
robots (staging/production), per-route utility metadata in both languages and both
environments plus a source check that each `page.tsx` exports it, sitemap staging / success /
healthy-empty / failure-without-cache / failure-after-success, and the route wiring with a
mocked Supabase reader (query error, null data, thrown network error, staging).

Sources (all accessed 2026-12-09):

- [G1] Google Search Central, "Block Search indexing with noindex" —
  https://developers.google.com/search/docs/crawling-indexing/block-indexing (page last
  updated 2025-12-10 UTC).
- [G2] Google Search Central, "Tell Google about localized versions of your page" —
  https://developers.google.com/search/docs/specialty/international/localized-versions
- [G3] Google Crawling infrastructure, "Managing crawling of faceted navigation URLs" —
  https://developers.google.com/crawling/docs/faceted-navigation (redirected from
  `/search/docs/crawling-indexing/crawling-managing-faceted-navigation`; last updated
  2025-12-18 UTC). Used in `category-indexing.md`.
- [N1] Next.js 15 docs, "How to implement ISR", *Handling uncaught exceptions* —
  https://nextjs.org/docs/15/app/guides/incremental-static-regeneration
- [N2] Next.js 15 docs, `loading.js`, *Status Codes* —
  https://nextjs.org/docs/15/app/api-reference/file-conventions/loading
