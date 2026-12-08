# Specialist source audit — 9 December 2026

Six specialists reviewed the existing application in parallel while the lead
prepared the Granular team. This is a source audit, not a live authenticated site
inspection. Findings below are not claims that fixes have already shipped.

Application base: staging `83a5ca5f2b4c99d6804ba84213a300d8b71065bf`.
Audited setup checkpoint: local `505a07d36d3ff16f8d5e440f2c3a164c54a9222c`, whose
tree matches remote setup commit `a8357a64b94c26ab840bb242645660e6437d6a74`:
`7f0581ee669b907b499c61337777571c3dfc0c46`.
Paths/line numbers refer to that snapshot and may move after fixes.

No servers, dependency installs, database calls or application mutations were
performed by these audits. Content ran the read-only `node scripts/i18n-check.mjs`:
PASS, 275 keys, with the coverage limitation C2 below. No browser/workflow tests
were run. Historical December 1 results remain historical. No numeric site rating
is assigned without current visual and workflow evidence.

The lead independently inspected the source for the lifecycle grants, expiry
selection, catalogue description/identity paths, QA cleanup/pass paths, forced
logo motion and denied routes. Other findings remain specialist source reviews
pending the scoped reproduction in their assigned task.

## Backend integrity

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| B1 | Authenticated staff can directly update order state/payment columns under the staff RLS policy: `supabase/migrations/20260909130400_grants.sql:78`, `20260909130100_rls_policies.sql:520`. The existing `tests/db/03-rls.test.ts:269` expects direct state update to work. Manager inventory writes are also permitted outside ledger RPCs (`rls_policies.sql:395`). No later revocation/lifecycle trigger was found. | BE-01: require transactional operations for state/payment/stock; prove permitted RPCs and denied direct bypasses with ledger/event parity. Source defect, not a live exploit test. |
| B2 | Checkout sends no persisted attempt key (`src/lib/commerce/checkout.ts:137`); the placement function creates an order per call (`20260909140000_commerce.sql:257,374`). A committed response lost to the client can lead to a second order/reservation on retry. | BE-02: persisted replay protection, concurrent retry and ambiguous-response tests. No current duplicate customer order was queried. |
| B3 | Expiry selects unconfirmed candidates before acquiring an order lock (`20260910120000_operations.sql:403`); the later cancel function permits confirmed/preparing states (`20260909140100_cancel_actor_cast.sql:49`). Confirmation can occur between selection and cancellation. | BE-03: lock/recheck eligibility atomically and test concurrent confirm/expiry plus two expiry workers. Scheduler state is unverified. |
| B4 | Failed product writes remain in the sync plan used to record agreement (`src/lib/sheets/run.ts:406,596,788`); description writes discard errors (`:666`). Sync action errors claim no change even when earlier operations may have committed (`src/lib/sheets/actions.ts:40`). | BE-04: record only confirmed writes, surface partial success and make retry recover safely. No live Sheet operation was run. |
| B5 | Rate-limit work is explicitly deferred (`src/lib/commerce/checkout.ts:20`, `src/lib/commerce/actions.ts:126`); tracking RPC is executable by anon (`20260909140000_commerce.sql:801`). | BE-05: inspect actual deployed controls and cover every public entry point. An app-only limiter may leave direct RPC access; deployed protection is unknown. |

Preserve the existing server-derived checkout prices, bounded cart validation,
placement inventory locks, verified auth, payment constraints and job bearer checks.
They are useful foundations, but do not close B1–B5.

## QA and release evidence

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| Q1 | Commerce verification chooses a stocked real catalogue SKU (`scripts/verify-deployed-commerce.mjs:197`) and restores the entire old inventory snapshot on cleanup (`:124–146`). Intervening writes can be lost. Customer cleanup assumes a random phone is exclusively test-owned. | QA-01: run-owned product/customer/order fixtures and cleanup preserving unrelated writes; no reuse of this unsafe gate meanwhile. |
| Q2 | API URL checks, browser BASE_URL and CLI `--linked` target are independent (`verify-deployed-commerce.mjs:47,66,160`; `tests/db/support.ts:58`; `tests/db/global-setup.ts:49`). QA password resets trust manifest identities (`scripts/qa-screenshots.mjs:508`). A shared runner lease is absent. | QA-01: exact target/account verification before writes and one project-wide mutation lease. Separate worktrees are insufficient. |
| Q3 | Missing credentials skip authenticated Manager/Order staff checks (`qa-screenshots.mjs:1115`) yet no collected problems produces PASS (`:1145`). Missing dialog openers can be skipped (`:555`); actual fixture states are opportunistic (`:648`). | QA-01: required-scenario manifest, deterministic fixtures and truthful captured counts; required skips cannot pass a release/admin gate. |
| Q4 | Browser tests mostly open inventory panels; slow/rejected/ambiguous saves are unproved. QA widths stop at 1440 (`qa-screenshots.mjs:57`); required 1920/3440, reduced motion, recovery and focus assertions are missing. | QA-02: bounded orders/inventory acceptance pack across real viewports, persisted results, failure injection and keyboard/motion states. |
| Q5 | No tracked CI workflow or aggregate release command was found. Older testing guidance requires shared-data gates before every commit and cites stale counts. December 1 evidence used synthetic fixtures and signed-out staging. | RELEASE-01: separate offline checks from serialized authenticated gates; evidence on the exact integrated candidate. Remote branch-protection settings remain uninspected. Current gate policy is updated as part of team setup; CI/harness code is not. |

## Dashboard and interaction states

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| U1 | The storefront wrapper forces `reducedMotion={false}` (`src/components/home/LogoLoop.tsx:33`), overriding the existing engine preference handling. | UI-02: normal autoplay with hover/focus pause, no scrollbar/seam; respect reduced motion while keeping brands reachable. This is a source mismatch, not proof of the user's old static-loop bug today. |
| U2 | Inventory/media denied routes return a heading with null children (`src/app/(admin)/admin/inventory/page.tsx:8`, `admin/more/media/page.tsx:8`). | UI-01: reuse a complete forbidden/recovery state with a valid return action. |
| U3 | `jojo_is_staff` error is discarded (`src/lib/catalogue/admin.ts:75`); non-true result selects the nonstaff query, with on-hand/reserved fallback values (`:123`). A successful subsequent query can display misleading partial stock data. | UI-01: failed identity reads reach error/recovery, never fabricated zero reservations. |
| U4 | Historical screenshots/zoom fixtures do not prove current 3440px layout, authenticated navigation latency or temporal behaviour (`docs/ADMIN-STATES-2026-12-01.md:32`). | UX-01 and QA-02: a current state/viewport baseline and interaction evidence, without rewriting already working components. |

The shared cardless loader, slow-state timing, pending navigation, retained form
inputs, inventory photos, image containment and native SlideOver foundation already
exist. No current image-overlap or drawer defect was demonstrated in this audit.

## Accessibility and performance

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| A1 | LanguageGate declares aria-modal, focuses a choice and handles Escape, but has no Tab containment/background inertness (`src/components/layout/LanguageGate.tsx:72,76,119`). | AP-01: browser keyboard reproduction and correct containment/dismissal focus without breaking language persistence. |
| A2 | Cart quantity/subtotal changes lack explicit accessible feedback; removing the focused item has no logical next focus target (`src/components/cart/CartDrawer.tsx:92,98,119`; `src/lib/cart.tsx:79`). | AP-04: first/middle/last removal, quantity changes and empty transition checks including actual assistive-technology evidence where available. |
| A3 | Global unoptimized images assume preprocessed 800px WebP (`next.config.ts:110,117`), while uploads accept unchanged JPEG/PNG/WebP up to 8 MiB/4000px (`src/lib/admin/media.ts:44,51`; `media-actions.ts:120`). | AP-02: measure local accepted fixtures and delivered size selection before a bounded pipeline correction. Current live transfer cost is unmeasured. |
| A4 | Orders fetch all batches/history with items (`src/lib/admin/orders.ts:127`) and render both table/card trees (`src/components/admin/orders/OrdersBrowser.tsx:75,97`). | AP-03: profile realistic local histories, then choose bounded server pagination/rendering if justified. Scaling exposure is confirmed; current latency/jank is not measured. |

Existing GlideSelect keyboard/typeahead semantics, RubberSegment roving focus and
SlideOver native modal behaviour should be preserved. Source inspection does not
establish screen-reader compatibility by itself.

## SEO

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| S1 | Product descriptions are hardcoded empty (`src/lib/catalogue/queries.ts:119`) despite a content table (`20260909090100_catalogue.sql:310`). Visible copy and product metadata therefore cannot receive descriptions. | SEO-02 with Content: connect approved locale content with explicit fallback; available live descriptions remain unknown. |
| S2 | No Product/Offer JSON-LD or equivalent structured data was found. | SEO-02: truthful server-rendered product markup, validated on one product family first. Rich-result eligibility is not guaranteed placement. |
| S3 | Production utility pages rely on robots disallow but lack explicit noindex (`src/app/robots.ts:47`; `src/app/(en)/cart/page.tsx:7`; equivalents). | SEO-01: define a crawlable noindex policy for public utility shells, while keeping private data independently protected and staging closed. |
| S4 | Sitemap catalogue failure silently returns only static URLs (`src/app/sitemap.ts:65`). | SEO-01: distinguish upstream failure from a healthy empty catalogue; preserve a last successful complete result or surface failure. |
| S5 | HTML uses `sw-TZ` while sitemap uses `sw` (`src/lib/i18n/config.ts:79`; `src/app/sitemap.ts:44`). Shop filters all canonicalize to Shop All. | SEO-01: shared locale policy; research whether selected categories merit indexed pages. Neither language code is inherently invalid; no crawl-budget/ranking harm was demonstrated. |
| S6 | Display mapping uses base price (`src/lib/catalogue/queries.ts:113`), while checkout quote uses offer price when present (`20260909140000_commerce.sql:144`). | CAT-01 before Offer markup: reconcile visible/payable/schema prices and test sale fixtures. Whether any live offer currently exists is unknown. |

Keep existing self-canonicals, reciprocal page alternates, real product/variant
links and intentional staging noindex/empty sitemap. Search Console, search demand,
production origin and actual deployed headers remain verification inputs.

## Content and merchandising

| ID | Finding and evidence | Required outcome |
| --- | --- | --- |
| C1 | WebsiteSettings promises Best sellers/category product rows and omits Featured (`src/components/admin/website/WebsiteSettings.tsx:239`). Home uses `featured || bestSellers` and ignores categoryGrids (`src/views/HomeView.tsx:22`); FeaturedShelf selects fixed SKUs (`src/components/home/FeaturedShelf.tsx:16`). | CONTENT-01: an explicit control-to-section/selection contract, then wire or remove misleading controls. Do not invent new merchandising policy. |
| C2 | English Best Seller/Featured labels are created in catalogue queries (`src/lib/catalogue/queries.ts:50`) and rendered directly on SW pages. The checker only covers main dictionaries (`scripts/i18n-check.mjs:17,79`), excluding active showroom copy. | CONTENT-02: localize presentation labels and test active copy sources. The 275-key pass does not establish full language coverage. |
| C3 | Kitchen tile/footer links always exist (`src/components/home/Showroom.tsx:30,133`; `src/components/layout/Footer.tsx:36`), but Shop filters Kitchen by three fixed brands (`src/views/ShopView.tsx:42`). | CONTENT-02: test an absent-public-brand fixture and avoid advertising a nonexistent collection. Current live emptiness is unknown. |
| C4 | Hero/featured art uses fixed showroom files, while admin replaces catalogue photo paths (`Showroom.tsx:12,71`; `FeaturedShelf.tsx:16,71`; `src/components/admin/products/ProductPhoto.tsx:149`). | CONTENT-02: explicit SKU/pack/source mapping and review process preserving separate approved cutouts. No current wrong photo was established. |
| C5 | Approved return/refund wording remains a documented unresolved requirement (`docs/BUSINESS_RULES.md:271`; `docs/LAUNCH_CHECKLIST.md:108`); no footer information entry exists. | RELEASE-01: obtain confirmed terms and publish approved content. Do not invent eligibility, windows or claims; owner decisions outside this checkout are unknown. |

## Primary references

- [Google Product/Offer guidance](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)
- [Google noindex and crawl access](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google faceted navigation](https://developers.google.com/crawling/docs/faceted-navigation)
- [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- [Next.js 15 Image documentation](https://nextjs.org/docs/15/app/api-reference/components/image)

Execution order, owners and observable acceptance are in [the queue](../brain/TASKS.md).
