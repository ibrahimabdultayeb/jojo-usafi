# Storefront start-up JavaScript

## Baseline

Setup `ca777460` on port 3402 with loopback Supabase. Frontend’s payload-only revision `42e75be4` is a separate experiment. Checkout reforms and the shared stepper are already on this baseline. Both builds in this experiment use the same route code and catalogue.

Chromium, 360 × 640, DPR 2, 200,000 bytes/s down, 150 ms latency and 4× CPU slowdown. Eight fresh browser contexts per page, two repetitions of EN/SW × empty/20 lines. Home, Shop and Product invoke the real enabled Add and wait for saved quantity to increase by exactly one. No synthetic order. Cart and Checkout measure the enabled primary control or the empty cart’s Shop link. WebKit uses native CPU/network with the test-only document CSP exception for loopback HTTP. Its times are a separate cross-engine check.

| Page | Action median (min–max), s | JS completed by action, KiB | Current route JS, KiB | Outside route, KiB | Blocking before action, ms | Longest task median, ms |
|---|---:|---:|---:|---:|---:|---:|
| home | 5.60 (5.09–5.86) | 325 | 325 | 18 | 780.5 | 427 |
| shop | 6.90 (6.11–8.42) | 353 | 338 | 27 | 797 | 254 |
| product | 4.35 (3.91–4.80) | 333 | 318 | 25 | 452 | 232 |
| cart | 3.78 (3.35–4.01) | 335 | 317 | 28 | 319 | 211.5 |
| checkout | 4.22 (3.83–4.37) | 387 | 368 | 25 | 568 | 273 |

Bytes are encoded script bodies. The action column counts completed downloads only. The remaining byte columns use an observation window through load plus 1.5 s. Route membership uses the production page and ancestor layout/loading/error manifests. Outside-route bytes include speculative navigation, shared chunks and deduplicated entry aliases. Requests for other route entries and `_rsc` confirm active prefetch. These columns overlap. Blocking sums the portion above 50 ms of each long task starting before the action. Per-library CPU is not attributable from the Long Tasks API.

## Ranked findings before implementation

| Rank | Source and owner | Compressed size on baseline | Start-up cost | Potential saving and risk |
|---|---|---:|---|---|
| 1 | Both dictionaries and staff copy, `lib/i18n/client.tsx`, `lib/i18n/index.ts`, recovery and width labels | 71 KiB mixed chunk 3220 | Every route downloads EN and SW staff and customer text before controls work | Remove most of the chunk. Preserve provider-free recovery, the bilingual chooser and exact width reservations. Check HTML as well as JS when moving copy. |
| 2 | Motion, `ui/AnimatedList.tsx` and `ui/RubberSegment.tsx` | 51 KiB shared Motion chunk 611 | Staff reorder rows import Motion even when the storefront uses only the native list entrance. Shop genuinely needs the segment springs. | Up to 51 KiB on routes without Motion controls, less on Shop. Keep the same spring, drag, keyboard and reduced-motion behavior. |
| 3 | GSAP from `ui/SlideOver.tsx` | 27.6 KiB across two chunks | Imported for the first menu or cart item entrance even when both are closed | Defer until intent. Keep the native dialog, CSS layers, focus and scroll lock available immediately. Protect first entry under a slow network. |
| 4 | Shared layout, `layout/Header.tsx`, menu/search, `cart/CartDrawer.tsx` and language pop-up | 22 KiB mixed chunk 9575 | Mounted closed surfaces allocate elements and subscribe to cart/catalogue updates | Defer closed content. Keep history and opening state eager. Header/menu/search belong to Frontend. |
| 5 | Visible link prefetch, `ui/LoadingLink.tsx` and destination routes | See outside-route column | Competes with the current interaction for bandwidth. Later prefetch also inflates the older total-script number. | Defer speculative requests during startup, retain actual navigation and user intent. Benefit depends on the viewport. |
| 6 | Route controls, Shop filter sheet / PDP zoom / checkout time picker | Shop chunk 14 KiB, Product 9 KiB, Checkout includes Motion | Initial route code includes controls for later steps | Backend, SEO Researcher and checkout owner can split at first intent. Keep the shell and its approved entrance eager. |
| 7 | Icons, analytics and static sections | Icons are a small local SVG map. Analytics is a small first-party tracker. | No standalone Hugeicons or browser Supabase SDK chunk in the five route manifests. Staff wording and list code reach the site through shared modules. | Prioritize the items above. Preserve initial page views, exclusions and pagehide flush. Home/Showroom owner can move static branches outside client imports. |

The Add control is server-rendered busy with the approved Lattice loader. React hydrates the root, the cart effect restores local SKUs, then the enabled handler can update the SKU and persist it. A painted button alone is insufficient evidence. The route must remain useful when a closed feature chunk loads late or fails.

## Evidence

`measure.mjs` records each cold navigation, resource body size and completion time, layout shifts where supported and long tasks. `summarize.mjs` matches fetched scripts to the build manifest and summarizes medians and ranges. Retain the matching build while summarizing a phase.

## Changes and verification

Implementation and after measurements follow this baseline checkpoint.
