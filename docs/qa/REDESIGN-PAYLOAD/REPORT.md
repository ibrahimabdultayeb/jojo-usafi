# Storefront payload review

## What changed
The layout shares brands, categories and a Kitchen availability flag. Home passes six featured packs. The current Shop grid starts with 24 and sends filter counts. It loads later batches on Show More or to fill the desktop list. Search loads a public index on open and filters it locally.

The cart still stores SKUs and quantities only. Saved details load in batches of up to 24. New Adds use the displayed product. The public GET endpoint uses the existing tagged catalogue cache with a five-minute refresh and HTTP revalidation. Checkout still prices on the server.

## Before and after
Measured from setup `8d4ea576` and the revised production build on loopback port 3405 with local Supabase. Chromium at 360 × 640, DPR 2, 1.6 Mbps down, 150 ms latency and 4× CPU slowdown. Each page has six cold browser runs per build across EN and SW and empty, one-line and 20-line carts. The server route was warm.

Medians before → after. Sizes in KiB and times in seconds. The HTML includes the initial React data (RSC). The two sizes overlap.

| Page | SKUs | HTML | RSC | HTML transferred | JS transferred | First heading | Action |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | 95 → 6 | 380 → 201 | 242 → 81 | 44 → 28 | 374 → 376 | 1.92 → 2.10 | 5.32 → 5.21 |
| Shop | 95 → 24 | 414 → 255 | 203 → 59 | 42 → 28 | 399 → 401 | 3.33 → 2.69 | 6.44 → 6.71 |
| Product | 95 → 4 | 202 → 111 | 138 → 55 | 28 → 20 | 374 → 376 | 0.50 → 0.54 | 3.99 → 4.26 |
| Cart | 95 → 0 | 151 → 60 | 116 → 33 | 21 → 13 | 377 → 417 | 1.65 → 1.67 | 3.63 → 3.84 |
| Checkout | 95 → 0 | 168 → 77 | 116 → 34 | 25 → 16 | 424 → 426 | 1.65 → 1.64 | 3.77 → 4.31 |

Shop HTML fell 38% and its React data fell 71%. The first heading appeared 0.64 s sooner. **Working Add took 0.27 s longer on Shop and Product.** Checkout readiness rose by 0.54 s. Script transfer did not shrink. The next performance work should profile initial JavaScript and the wait for saved lines. These local times use the audit profile and differ from its earlier absolute timings.

Action means a click that increased the saved quantity. Cart and Checkout report time to an enabled primary control or empty-cart link. JavaScript includes prefetches through 1.5 s after load. [Compare runs](index.html) · [Before](before.json) · [After](after.json)

## Checks and handoff
- All 25 [payload checks](check.mjs) passed. Chromium and WebKit covered both languages, offline recovery, slow and failed replies, Add during a delayed 20-line restore, missing packs, Checkout placeholders and Back/Forward. A WebKit hydration error on early scrolling was fixed by moving the back-to-top control into the toolbar. WebKit used the existing test-only exception for HTTPS upgrades on loopback.
- Warm input to matching frame took 58–83 ms in Chromium at 4× CPU slowdown and 23–138 ms in WebKit at native speed. No request per keystroke.
- TypeScript, 1,840 unit tests, 2,548 translation keys, production build and ESLint passed. ESLint retained 17 warnings.
- Navigation passed 168 route and 28 interaction checks. Back passed all 60 cases and scroll lock passed four. A separate 1440 px Chromium check confirmed all 95 packs remained reachable in both languages.
- Motion passed 16 cases and five extra arrow widths. The throttled drawer runs measured 51–60 fps. Median frame time was 16.7 ms, with a longest frame of 116.7 ms on the first Menu open.
- CartView, CheckoutView, ProductView and the product cards are untouched. There is no suggestions section on this branch. The cart worker can call `useCartSuggestions(skus)` when that section is added. Keep the shared layout independent of products when integrating the new family pager.

Local checks only. No orders, hosted changes, migrations, pushes or deployments.
