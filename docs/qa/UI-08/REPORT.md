# UI-08: Unknown product slugs return HTTP 404

## Outcome
Merged setup/granular-workspace-2026-12-09 into the feature branch with merge commit 0a1b0be; clean working tree before and after merge. UI-07 was already committed.

Implemented option C. The product routes remain outside loading boundaries. Every other storefront page is under a nested (browse) group containing the unchanged locale loader. Route groups do not appear in URLs. Page contents, metadata, checkout behavior and SEO implementation are unchanged; no dynamicParams export was introduced.

Fix committed as **3a44113** immediately after the production build and HTTP checks passed. The follow-up commit contains regression tests and this evidence.

## Every moved file
All moves used git mv and Git reports 100% unchanged contents.

| Old path | New path |
| --- | --- |
| `src/app/(en)/page.tsx` | `src/app/(en)/(browse)/page.tsx` |
| `src/app/(en)/loading.tsx` | `src/app/(en)/(browse)/loading.tsx` |
| `src/app/(en)/cart/page.tsx` | `src/app/(en)/(browse)/cart/page.tsx` |
| `src/app/(en)/checkout/page.tsx` | `src/app/(en)/(browse)/checkout/page.tsx` |
| `src/app/(en)/contact/page.tsx` | `src/app/(en)/(browse)/contact/page.tsx` |
| `src/app/(en)/shop/page.tsx` | `src/app/(en)/(browse)/shop/page.tsx` |
| `src/app/(en)/track-order/page.tsx` | `src/app/(en)/(browse)/track-order/page.tsx` |
| `src/app/(sw)/sw/page.tsx` | `src/app/(sw)/sw/(browse)/page.tsx` |
| `src/app/(sw)/sw/loading.tsx` | `src/app/(sw)/sw/(browse)/loading.tsx` |
| `src/app/(sw)/sw/cart/page.tsx` | `src/app/(sw)/sw/(browse)/cart/page.tsx` |
| `src/app/(sw)/sw/checkout/page.tsx` | `src/app/(sw)/sw/(browse)/checkout/page.tsx` |
| `src/app/(sw)/sw/contact/page.tsx` | `src/app/(sw)/sw/(browse)/contact/page.tsx` |
| `src/app/(sw)/sw/shop/page.tsx` | `src/app/(sw)/sw/(browse)/shop/page.tsx` |
| `src/app/(sw)/sw/track-order/page.tsx` | `src/app/(sw)/sw/(browse)/track-order/page.tsx` |

Additional source changes: src/lib/seo/seo.test.ts:115 updates six utility-route path constants; src/lib/seo/route-loading.test.ts:1 adds four boundary regression tests. No src/lib/seo implementation changed. Product route files stayed in place.

## Verification
Fresh checks, 9 December 2026:

| Check | Result |
| --- | --- |
| npm run build | PASS, Next 15.5.25; unchanged public route URLs |
| Production next start on an automatically selected free port | PASS; stopped in finally |
| Existing node docs/qa/SEO-02/capture.mjs | PASS, run unchanged through verify-http.mjs |
| Known product EN and SW | HTTP 200, 12/12 checks each |
| Unknown product EN and SW | HTTP 404, no JSON-LD, noindex, 3/3 checks each |
| Six additional fresh unknown slugs | 404 and localized not-found HTML for browser, Googlebot and Bingbot in both locales |
| Known-product JSON-LD | Deep-equal to the SEO-02b captured JSON in both locales |
| Browser navigation and initial loaders | 10 checks pass, EN/SW at 390 CSS px |
| npm run lint | PASS |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS: 534 tests, 40 files, including SEO tests and four new boundary checks |
| git diff --check | PASS |

See [capture output](capture.txt), [browser results](loading.txt), and the four product response text files in this directory. The capture script writes its normal SEO-02 files temporarily; the wrapper restores their original bytes in finally. Only UI-08 evidence is committed. No build output, screenshots or terminal logs are committed.

The first build stalled with an existing development server using this copy on port 3001. Stopped that server and the stalled build; the fresh build passed. During browser-harness development, a hidden duplicate product link and attempts to force the loader by withholding JavaScript were unsuitable test setups. The final checks below pass against the unmodified production application.

## What visitors see while loading
Product navigation: LoadingLink already uses Next's useLinkStatus. With prefetch disabled and the actual product RSC request held, the clicked product link immediately shows its spinner and a polite localized Loading/Inapakia announcement. The current shop remains visible until the product arrives; there is no product-page skeleton. Confirmed in both languages with no page errors.

A direct product URL waits for the server response before displaying the page: browser-native loading feedback applies; there is no application-level loading fallback. This is what allows notFound to set HTTP 404 before streaming starts.

Home, shop, cart and checkout retain the existing PageLoading. Eight production-browser checks with JavaScript deliberately disabled confirm the initial streamed fallback is visible, has its localized label and four skeleton cards, before hydration replaces it. These are pre-hydration checks, not a claim that a fast prefetched transition always displays a loader. Source regression checks cover contact and track-order as well.

## Evidence level, limitations and next task
Evidence: production-mode local HTTP/initial HTML, Chromium assertions and offline unit/static checks. No mocked server responses were used; product navigation was paused at the browser network layer only. The known product was multix-multipurpose-detergent-lemon-fresh-5lt (EP01-A02). Staging noindex policy remains unchanged.

No database writes, real orders, migration execution, deployment or live publishing experiment. Runtime-generated product paths remain enabled by Next's default; a newly published product was not created to test that path. No rich-results or production-release claim. No screen-reader audit.

All owned browser/server processes are closed after verification; the pre-existing port-3001 development server was also stopped for the build.

Next useful task: Lead reviews/integrates the two UI-08 commits; SEO can record the 404 prerequisite as met locally and continue the approved product-markup validation.
