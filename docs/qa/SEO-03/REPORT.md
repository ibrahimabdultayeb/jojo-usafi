# SEO-03: Real HTTP 404 for unknown products

Verified 2026-12-10 on production build 323ef89 (Next.js 15.5.25).
Fast-forwarded setup branch to 121ec50; option C already existed in 3a44113.
Existing move: EN src/app/(en)/ and SW src/app/(sw)/sw/ place loading.tsx,
home, shop, cart, checkout, contact and track-order under (browse)/.
Product/[slug] remains a sibling outside that boundary; URLs are unchanged.
323ef89 adds comments explaining why neither loader may move above products.
Option B was not used; dynamicParams remains unrestricted for runtime publishing.

| Route (both EN and SW) | Browser UA | Googlebot UA | Product JSON-LD |
| --- | --- | --- | --- |
| Fresh unknown product slug | 404 | 404 | Absent |
| multix-multipurpose-detergent-lemon-fresh-5lt | 200 | 200 | Present, parses as Product |
| Home and shop | 200 (default fetch UA) | Not tested | Not asserted |

Evidence: check.mjs and http-results.txt; 12 read-only initial-HTML requests.
Home/shop also contain a rendered h1. This is HTTP evidence, not browser assertions.
Commands: npm run build, npm run lint, npx tsc --noEmit -p .: PASS.
npx vitest run: PASS, 646 tests (includes existing route-boundary regression tests).
node docs/qa/SEO-03/check.mjs and git diff --check: PASS.
Server: next start -p 3014, background PID 43204; stopped; no listener confirmed.

Product pages have no storefront skeleton while resolving: direct requests wait
for the server; client navigation retains the current view until ready.
Other storefront pages retain their identical localized loading components.
Loading-navigation behaviour is source-reviewed, not newly browser-tested.
No database writes, deployments, Vault or secret inspection performed.
Runtime publishing was not exercised because it would require database writes.
Next: Lead reviews evidence and integrates these commits; no release approval implied.
