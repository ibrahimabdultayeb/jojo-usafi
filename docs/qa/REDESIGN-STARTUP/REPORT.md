# Storefront start-up JavaScript

## Outcome

Shop used 232 KiB before a saved Add, down 34.1% from 353 KiB. Its median was 6.32 s, 0.58 s sooner than 6.90 s. A 1.5 s gain would require 5.40 s. Home and Product cleared the script target, and their saved Adds improved by 0.96 s and 0.79 s. Checkout reduced script by 24.2%. Shop's median blocking before Add went from 797 to 987 ms.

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

## Cold browser results

Values are medians. Parentheses give the full minimum–maximum range. Eight fresh sessions per page, build and browser include two per language and cart-size combination. All byte figures below are KiB of compressed script bodies.

### Chromium, slow-phone profile

| Page | Before, s | After, s | Earlier, s | JS before action, before → after | Reduction |
|---|---:|---:|---:|---:|---:|
| home | 5.60 (5.09–5.86) | 4.64 (4.20–5.02) | 0.96 | 325 → 179 | 45.0% |
| shop | 6.90 (6.11–8.42) | 6.32 (5.92–6.63) | 0.58 | 353 → 232 | 34.1% |
| product | 4.35 (3.91–4.80) | 3.56 (3.02–4.28) | 0.79 | 333 → 183 | 45.0% |
| cart | 3.78 (3.35–4.01) | 2.79 (2.74–3.31) | 0.99 | 335 → 191 | 42.9% |
| checkout | 4.22 (3.83–4.37) | 3.48 (3.41–3.83) | 0.74 | 387 → 293 | 24.2% |

### WebKit, native CPU and network

| Page | Before, s | After, s | Earlier, s | JS before action, before → after | Reduction |
|---|---:|---:|---:|---:|---:|
| home | 1.34 (1.24–1.69) | 1.26 (1.18–1.88) | 0.08 | 343 → 179 | 47.9% |
| shop | 1.17 (1.12–1.80) | 1.12 (1.00–1.19) | 0.05 | 365 → 232 | 36.3% |
| product | 0.88 (0.54–1.35) | 0.79 (0.55–1.24) | 0.09 | 343 → 183 | 46.7% |
| cart | 0.99 (0.92–1.01) | 0.70 (0.39–1.03) | 0.29 | 374 → 191 | 48.8% |
| checkout | 1.03 (0.43–1.22) | 0.99 (0.44–1.08) | 0.04 | 393 → 293 | 25.4% |

### Download and hydration detail

Chromium medians. The route and outside-route totals cover the longer observation window. The last column sums unexpected layout-shift entries over that window.

| Page | Route JS before → after | Outside route before → after | RSC requests before → after | Blocking ms before → after | Longest task ms before → after | Layout shift before → after |
|---|---:|---:|---:|---:|---:|---:|
| home | 325 → 179 | 18 → 0 | 5 → 0 | 781 → 822 | 427 → 447 | 0.0038 → 0.0034 |
| shop | 338 → 218 | 27 → 14 | 6 → 0 | 797 → 987 | 254 → 293 | 0.0027 → 0.0029 |
| product | 318 → 169 | 25 → 14 | 4 → 1 | 452 → 818 | 232 → 342 | 0.0082 → 0.0081 |
| cart | 317 → 173 | 28 → 18 | 4 → 0 | 319 → 454 | 212 → 288 | 0.0370 → 0.0342 |
| checkout | 368 → 275 | 25 → 18 | 3 → 0 | 568 → 766 | 273 → 301 | 0.0476 → 0.0476 |

### Shop by language and saved cart

Chromium seconds, two runs per cell. The overall Shop metric pools all eight.

| Language | Cart lines | Before median (range) | After median (range) |
|---|---:|---:|---:|
| EN | 0 | 6.77 (6.52–7.02) | 6.14 (5.92–6.36) |
| EN | 20 | 7.66 (6.89–8.42) | 6.25 (6.08–6.42) |
| SW | 0 | 7.06 (6.11–8.01) | 6.35 (6.27–6.43) |
| SW | 20 | 6.78 (6.64–6.91) | 6.42 (6.21–6.63) |

## Shared changes

The language roots pass their own customer dictionary through the existing server response. That moves about 7 KiB compressed per language into HTML/React data. It avoids downloading separate English, Kiswahili and staff dictionaries in the common client runtime. The chooser still shows both language names and prompts. Width reservations and provider-free recovery retain their small bilingual label set. Staff consumers still have the complete dictionaries.

The staff list now imports its Motion row renderer through a staff entry. The storefront list keeps its entrance, and Rubber Segment still uses its original Motion values, springs and drag handling. The inline working Lattice renders only its visible 3×3 orbit, with the original 108 ms steps and 864 ms cycle. The full status loader still handles completion and error transitions.

The drawer visibility state has its own subscription so that opening a drawer does not invalidate the shelf's cart quantities. Closed steppers mount their hidden quantity controls on first use and retain them for the closing animation.

The first six Shop cards hydrate with the shelf. Later server-rendered cards have independent React boundaries. Their first cart snapshot matches the server while React attaches, even if the cart was already restored. The server puts a small click listener ahead of the controls. It records taps on a busy Add by button, then hands them to the normal stock-limited cart action. That action owns persistence and the existing quantity animation. A tap alone never counts as a successful Add.

The shared menu/cart dialog, close control, history, focus, scroll lock and sliding layers remain available at open. Pointer approach, touch or focus starts loading the original GSAP reveal. The cart body loads on cart intent. The header and late rows share one GSAP clock with the original 370 ms lead-in, 26 px travel, 540 ms ease and 80 ms stagger capped at the seventh item. An opening can show the loader, and a failed body download offers Retry and a full Cart link. A stalled reveal releases hidden links after 1.39 s. Closed language choosers skip their modal effects. Default shared links prefetch on user intent. Explicit prefetch settings continue to work.

## First drawer opening

A fresh touch-enabled Chromium context opened each panel on Shop at 360 × 640, 150 ms latency, 1.6 Mbps and 4× CPU. The panel had never opened. The test waited for an enabled product control, fonts and 700 ms, then sent a real touchscreen tap. Native dialog open time starts at pointerdown. The frame window starts when the dialog opens and covers at least 800 ms. Transition fps samples the moving panel separately. These are main-thread animation-frame readings on an emulated phone.

| Language | Cart lines | First panel | Tap to native dialog, ms | Full window, fps | Panel transition, fps | Longest frame, ms |
|---|---:|---|---:|---:|---:|---:|
| EN | 0 | menu | 344 | 54.3 | 56 | 66.7 |
| EN | 0 | cart | 311 | 56.2 | 56.1 | 50 |
| EN | 20 | menu | 296 | 58.6 | 58.7 | 33.4 |
| EN | 20 | cart | 431 | 22.4 | 21.3 | 333.4 |
| SW | 0 | menu | 477 | 55.5 | 56.1 | 66.7 |
| SW | 0 | cart | 375 | 51.7 | 52.2 | 116.7 |
| SW | 20 | menu | 472 | 54 | 54.8 | 83.3 |
| SW | 20 | cart | 379 | 14.9 | 13.3 | 416.6 |

The first menu and empty cart cleared 50 fps in each language. The cold 20-line cart reached 22.4 fps in English and 14.9 fps in Kiswahili. It renders real photos, quantity controls and links for the saved lines during the entrance. Passing the existing mobile breakpoint avoids a second render of the whole list. Batching the GSAP item updates avoids reading each row's transform. Further deferral of offscreen rows needs a design for immediate keyboard access, focus when removing an item, scrollbar extent, and reversed or interrupted entrances. The cart body offers a loader on first open. Each of the four delayed and failed chunk cases showed Retry and a localized full-cart link, recovered the correct line count and released the scroll lock after Back.

The separate 390 px Home pacing test used its existing two-line cart and 4× CPU. First menu and cart transitions measured 57 and 53 fps. Across six openings they ranged from 53 to 60 fps. The longest first-cart frame was 116.7 ms.

## Time to a saved Shop Add

In a separate instrumented English empty-cart run, Add markup appeared at 2.42 s, the last script completed at 4.08 s, the control enabled at 5.27 s and the saved quantity was observed at 5.55 s. Instrumentation changes timing. The release comparison uses all eight uninstrumented cold runs. This diagnostic leaves about 1.19 s between the last script and the enabled control. The route still hydrates its toolbar and 24-card first batch and restores cart state. The V8 profile in [profile-shop.json](profile-shop.json) includes React and webpack execution plus browser program and idle time. These samples cannot assign every blocking millisecond to a component.

The remaining gap to the Shop target is 0.92 s. The local Next runtime, current-route hydration and stock-checked restoration still precede a saved update. The Shop and layout owners can now measure the first shelf and filter boundaries together on the combined payload and family grid.

## Layout and early taps

The zero-shift gate remains open. Typical Shop shift was small (median 0.0027 before and 0.0029 after). Checkout had the same 0.0476 median in both eight-run datasets. A separate 20-line diagnostic recorded 0.1884 on Checkout as the main region moved twice and 0.0753 on Cart as the cart photo links moved. The mobile header's search opener also shifted on multiple routes. [Attribution with previous and current rectangles](layout.json)

Two actual touchscreen taps were sent to a busy Add while all external scripts were held. The test checked the queued count first, released the scripts, then required the exact SKU quantity and total saved cart to increase by two. All 24 combinations passed across Home, Shop and Product, EN/SW, empty/20-line carts and Chromium/WebKit. An initial WebKit Home run used screen coordinates taken before the shelf settled. The final test hit-tests the live control before each tap. [Early-input test](early-input.mjs)

Both full dictionaries deep-equal the baseline wording. For all ten route/language combinations, the active customer copy appeared in the document and the opposite dictionary and staff-catalogue markers were absent from the document and all observed and manifest scripts. Small bilingual display labels remain intentional. [Bundle verification](bundles.mjs)

## Verification and local shutdown

| Check | Result |
|---|---|
| Cold navigations | 80 before and 80 after, eight per page and engine in each build. [Before runs](before.jsonl) · [After runs](after.jsonl) · [Before spread and route chunks](before-summary.json) · [After spread and route chunks](after-summary.json) |
| Back and scroll lock | 60/60 Back cases and 4/4 scroll-lock cases passed. Tests covered the appropriate menu, cart, search, filters, photo viewer, locale and history behavior across phone, landscape, tablet and desktop. |
| Approved motion | All 16 browser/language/width combinations passed at least once. The two complete runs passed 15/16 and 14/16. Three WebKit exit checks collected fewer than five frames. All three passed separately with the original assertions. Reduced motion, ordered layers, item stagger, horizontal travel, arrow timing, focus and control sizes were checked. |
| TypeScript and ESLint | Typecheck passed. ESLint reported zero errors and 17 warnings. The final test-runner edits also passed a targeted lint check. |
| Translations and unit tests | 2,547 keys matched. All 1,837 unit tests in 169 files passed with two workers and the original five-second timeout. The first default-concurrency run timed out in three file-scanning tests. |
| Production build and isolation | The production build passed after loading the loopback Supabase configuration. Browser requests were limited to the local application and database. Port 3402 was stopped and its listener was checked. All commits are local. |

[Case results and frame-file index](checks.json) · [First drawer openings](drawer-opens.json) · [WebKit 1440 SW frames](frames-webkit-sw-1440.csv) · [WebKit 768 EN frames](frames-webkit-en-768.csv) · [WebKit 768 SW frames](frames-webkit-sw-768.csv)

To reproduce, load `scripts/dev/Use-LocalSupabase.ps1`, build the selected revision and start it on loopback port 3402. Run the saved cold measurement and summary scripts against the matching production manifest. The regression adapter runs the existing Back, scroll and motion tests at that port. The benchmark seed lives in each isolated browser context. The checkout check stops at an enabled action.

## Handoff to the route owners

| Owner | Recommended next change | What to verify |
|---|---|---|
| QA, Home and Showroom | Pass the active Showroom copy through its locale root. Server-render static panels and attach the interactive bottle, Need carousel and shelf controls separately. | First shelf Add, desktop scroll animation, touch rail and first heading position. |
| Backend, Shop | Keep visible Add independent of filter initialization and closed filter content. Split the filter body on first intent and measure the family pager's actual first visible row. The measured grid has 24 products in its first batch. | Direct entry, early taps, deep links, Back/Forward, closed and open filters, focus after paging. |
| SEO Researcher, Product | Load the zoom viewer and full-image gestures on thumbnail intent. Keep the main image, deep links, stock note, size switch and Add available. | First zoom, size cross-fade, sticky Add and active image dimensions. |
| Frontend, Header/menu/search | Keep header buttons, native opening layers and keyboard focus eager. Split menu content and search suggestions at intent and check anchor and badge dimensions while the cart restores. | First touch with an empty cache, Back, focus return, scroll lock, both languages and a saved cart. |
| Content, Track Order and Contact | Keep route copy and form HTML on the server. Load secondary interactive states on demand. Neither route was part of the five-page timing matrix. | Submission, recovery and language switching. |
| Cart and Checkout owners | Reserve a consistent initial body and bottom-bar slot for empty and restored carts. Defer the delivery TimeWheel, receipt and recovery UI until the relevant step. The time picker imports Motion. | 20-line restore, quote/update errors, first enabled action, step history and the approved entrance effects. |

The baseline report was committed in `3539c166` before the first application change. The final measured application revision is `043c1833`. The comparison holds setup at `ca777460` for both builds. Frontend's payload revision `42e75be4` was reviewed separately. Its cart API can accept a visible product during restore. During integration, preserve that argument in both queued and ordinary Add paths and replay the early-input tests. The measured setup predates that merge. Move newer customer strings from `dictionaries/en.ts` and `sw.ts` into the respective `storefront-*.ts` files when resolving concurrent copy edits, including Track Order stage and issue-report wording. All timings here apply to the fixed local setup and this branch.

### Integration after the measurements

Setup advanced to `3a05d883` while the checks ran, including Frontend's payload merge. A local merge-tree check found six content conflicts. The timed branch still uses the initial setup. Its measurements do not estimate the combined release.

| Shared files | Behavior to preserve when integrating |
|---|---|
| `src/lib/cart.tsx` | Combine the stable quantity-control subscription with the new visible-product Add, storage-ready flag, asynchronous SKU-detail status and retry. |
| `src/components/product/AddToCartControl.tsx` and `FamilyCard.tsx` | Bind the displayed product in both ordinary and queued Adds. Retain the server snapshot for delayed steppers and the no-JavaScript size links. |
| `src/components/cart/CartDrawer.tsx` | Keep the shell and history eager. Move the newer saved-line loading/error/retry states into the lazy body alongside empty and populated states. Keep module retry separate from catalogue retry. |
| `src/lib/i18n/dictionaries/en.ts` and `sw.ts` | Transfer new customer wording to the corresponding storefront module. Retain staff-only wording in the complete dictionaries and run the parity check against the integrated setup. |

The combined branch needs its own saved-Add and delayed-restore checks, including a visible product that has not yet been fetched for the saved cart.
