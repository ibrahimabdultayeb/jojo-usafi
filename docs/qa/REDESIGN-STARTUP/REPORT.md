# Storefront start-up JavaScript

## Hydration investigation · 23 December 2026

Compared `413fa9fa` with merged setup `0c9d48aa`. Three causes produced the same React warning.

- **All seven pages during screenshot capture.** [The capture script](../../content/sw-review/capture-shopper-shots.mjs#L193) (`a8e4d10d`, merged in `0c9d48aa`) forces images to load eagerly. Running that line before hydration changed both logo `<img loading="lazy">` elements and lazy product photos on both revisions. Changing only `loading` reproduced it. Hiding the dev badge alone did not. Clean visits kept both logos lazy. Image and capture code unchanged.
- **Shop under reduced motion.** `a3eee0c5` predates `413fa9fa`. Production left `data-reduced="true"` missing on the category `div.rubber-segment[role=radiogroup]` in all eight reduced-motion cases. CSS still stopped transitions. `12381c27` matches the server snapshot through hydration, then tracks device changes.
- **Intermittent IDs after the start-up merge `3e8c87bd`.** `bbd6a9bd` put the early Add script before the locale provider. When that provider arrived late, React could generate different IDs for footer buttons and panels (`aria-controls`, `id`), product descriptions and form labels. Seen across Home, Shop, Product, Checkout and Contact. Production silently kept mismatched IDs in 4/21 delayed-script runs. Moving the listener inside the providers, still before every Add, reduced this to 0/21 (`6aa88ca0`). No suppression.

**Final checks.** Extension-free Chromium, signed out, loopback Supabase. Home, Shop, Ozone White Breeze 1500ml, Cart, Checkout, Track Order and Contact × EN/SW × 390/1440px × empty/two units of EP20-A09 × both motion settings passed 112/112 in development and 112/112 in production. No hydration-driven rebuild or flash observed. Server nodes stayed attached during delayed hydration. Keyboard filtering passed 16/16 and [early taps](early-input.mjs) passed 24/24 in Chromium and WebKit. One extra interaction run hit a network buffer error. All 16 Contact repeats passed. [Regression](hydration.mjs) passed in both builds. Typecheck, ESLint on src and the regression, i18n, Vitest (1,939) and build (228 pages) passed.

**QA handoff.** Empty Checkout showed the form for 147–157 ms before cart restoration, and 750–803 ms with scripts held for 700 ms. This post-hydration branch is unchanged since `413fa9fa`. In `CheckoutView.tsx` read `storageReady: cartStorageReady` from `useCart()`. After confirmation and recovery, before the empty branch, return `<WorkspaceLoader label={t.common.loading} />` while `!storageReady || !cartStorageReady`. Keep lookup failures and retry reachable. Left to QA.

## Combined with main

**Adds saved sooner on all three pages.** Shop saved 0.72 s sooner and used 34.2% less JavaScript by Add. Blocking increased on Shop and Product. The corrected 20-line drawer opened about a second sooner with frame rates comparable to main.

### What changed on 23 December 2026

I merged setup `413fa9fa56ba1eed2462d0b079e68fcac61c2189` into `4a16f560` and committed `e92a70fe` after typecheck. The final application revision is `0bdf940c`. The earlier comparison with `ca777460` below is historical.

| Conflicts | Resolution |
|---|---|
| `src/lib/cart.tsx` | Opening or closing the drawer leaves the quantity controls subscribed to the same cart value. A displayed product can be added as soon as storage is ready. The saved lines still have asynchronous SKU lookup, status and retry. |
| `AddToCartControl.tsx`, `FamilyCard.tsx` | Both normal and queued Adds use the displayed pack. A delayed stepper first uses its server snapshot. The saved count can then appear while other packs load. Size choices start as deep links. The merge kept the product visit event and main’s quantity input handling. No card styling changes. |
| `CartDrawer.tsx` | The shell, close button and history are eager. The lazy `CartContents.tsx` holds saved-line progress, failure, retry, empty and populated states. It withholds partial totals. Retrying the script download and retrying the product lookup are separate actions. |
| `en.ts`, `sw.ts` | Customer wording from setup went into `storefront-en.ts` and `storefront-sw.ts`. Staff changes stayed in the full dictionaries. Shop paging, the Home shelf and Product suggestions now read the active locale. The existing bilingual offline lookup message uses shared labels so Track Order can recover without either full dictionary. |

The 12-family phone page, product size data, menu and search tiles and `/api/shelf` merged automatically. No product decision was needed. The card redesign in progress elsewhere was excluded.

### First opening with 20 saved lines

Main rendered the list before showing the dialog. The first merge often showed the shell sooner and mounted the list during the entrance. This made the moving drawer less smooth. In `d02b52ab`, once more than six lines have resolved, the cart requests the two lazy modules together. Six is the existing item stagger cap. When the modules are ready, the rows mount with the dialog. A slow download can still show the loader. This trades some background downloading for fewer stalls during motion. The list, styles, layers and animation timings are unchanged.

I measured six fresh Shop sessions per language on main and six on the final build, in two sets of three. I reversed the build order for the second set. The interim merge had three sessions per language. Each used the same touch, seed, throttling, font wait and 700 ms pause as the earlier first-open test. The updated selector targets the active family grid. Each run checked all 20 lines, Back and scroll unlock. FPS covers the full window of at least 800 ms **after** the dialog opens. Tap delay is separate. These are browser animation-frame samples on a shared machine.

| Build | Language | Full window fps, median (range) | Transition fps, median | Tap to dialog, ms, median (range) | Longest frame, median ms |
|---|---|---:|---:|---:|---:|
| Main | EN | 58.85 (49.5–60.0) | 59.35 | 1,360.5 (920–2,925) | 33.3 |
| Merge before fix | EN | 49.9 (36.1–52.4) | 48.5 | 181 (171–184) | 133.3 |
| Combined | EN | 58.5 (52.4–59.6) | 60 | 312 (219–723) | 33.4 |
| Main | SW | 57.8 (54.8–60.2) | 58.7 | 1,417 (998–1,811) | 41.65 |
| Merge before fix | SW | 48.3 (47.4–51.0) | 47.2 | 201 (133–223) | 133.3 |
| Combined | SW | 59.9 (54.7–61.0) | 60 | 296 (189–667) | 18.45 |

The initial merge was worse in both languages. After the fix, the full-window median was 0.35 fps lower in EN and 2.1 fps higher in SW than main. The ranges overlap in both languages, so I would call the frame rates comparable. The dialog appeared about a second sooner in both languages. The older 22.4 and 14.9 fps readings came from the previous Shop and a single run per language. The comparison here uses the current Shop on both sides.

[Main](main-drawer-opens.json) · [Main repeat](main-repeat-drawer-opens.json) · [Before fix](merged-before-fix-drawer-opens.json) · [Combined](combined-drawer-opens.json) · [Combined repeat](combined-repeat-drawer-opens.json) · [Frame sampler](drawers.mjs)

### Cold Add saved on Home, Shop and Product

I built plain setup from a local Git archive inside the worktree. It used the same installed dependencies, production build command and loopback Supabase as the combined branch. Both ran alone on 127.0.0.1 port 3402. No external browser requests were allowed in the test contexts. Measurements alternated in blocks of 12 navigations, main then combined in round one, combined then main in round two. Each block covers all three pages in EN and SW with empty and 20-line carts. Every navigation used a fresh Chromium context at 360 × 640, DPR 2, 150 ms latency, 200,000 bytes/s down, 94,000 up and 4× CPU slowdown.

The clock starts at navigation and stops after clicking an enabled Add and observing exactly one more unit in local storage. Blocking sums the duration above 50 ms for each long task starting before that observation. JS counts compressed script bodies that finished by then. Each timing column shows the median and full range across eight runs. Figures are rounded after computing medians.

| Page | Main, seconds | Combined, seconds | Earlier, seconds | Main JS, KiB | Combined JS, KiB | JS reduction |
|---|---:|---:|---:|---:|---:|---:|
| Home | 4.72 (4.28–5.52) | 3.60 (3.50–3.74) | 1.12 | 329 (329–329) | 182 (182–182) | 44.6% |
| Shop | 5.93 (5.53–6.31) | 5.21 (4.99–5.88) | 0.72 | 355 (355–357) | 234 (234–234) | 34.2% |
| Product | 4.20 (3.89–4.42) | 3.39 (3.24–3.60) | 0.82 | 338 (338–338) | 192 (192–192) | 43.1% |

| Page | Main blocking, ms | Combined blocking, ms | Change, ms | Main longest task, ms | Combined longest task, ms |
|---|---:|---:|---:|---:|---:|
| Home | 802 (393–1,287) | 621 (515–1,008) | −181 | 486.5 (267–674) | 382 (325–465) |
| Shop | 492.5 (278–1,581) | 649.5 (393–1,031) | +157 | 319 (215–892) | 312.5 (262–527) |
| Product | 259 (188–398) | 476.5 (402–615) | +217.5 | 153.5 (134–231) | 268 (214–321) |

**Blocking still increased on Shop and Product.** The Product ranges did not overlap. Shop’s blocking varied widely and even its saved-Add ranges overlapped. Both rounds showed earlier median Adds on each page, but this shared computer was noisy. The exact gains may vary. On Shop the median improvement was 0.78 s short of the earlier 1.5 s goal. The CPU follow-up should start with Product and use a trace to attribute the long tasks. The long-task observer alone cannot identify a particular component.

[Main runs](main.jsonl) · [Combined runs](combined.jsonl) · [Main summary](main-summary.json) · [Combined summary](combined-summary.json) · [Measurement](measure.mjs) · [Summary and coverage checks](summarize.mjs) · [Dictionary comparison](bundles.mjs)

### Verification

| Check | Result on the combined code |
|---|---|
| Local production build | `npm run build` completed all 228 static pages. Dynamic Shop and the local shelf API also ran in the browser checks. |
| Offline checks | `npm run typecheck`, ESLint on `src` and the changed diagnostics, and `npm run i18n:check` passed. The translation check covered 2,560 keys. `npm test -- --maxWorkers=2` passed all 1,927 tests across 179 files. |
| Copy | `node docs/qa/REDESIGN-STARTUP/bundles.mjs combined --words-only` deep-compared both complete dictionaries against the exact setup commit and checked the customer subtrees. Zero differences. The combined bundle check passed all 12 route/language pairs for Home, Shop, Product, Cart, Checkout and Track Order. The active-language marker appeared in the HTML, and staff and opposite-language markers were absent from the HTML and manifest scripts. For the three timed routes it also checked the scripts observed during navigation. |
| Early input | 24/24 across Chromium and WebKit, both languages, three pages and empty or 20-line carts. Two touchscreen taps in the emulated browser queued with scripts held, then exactly two units added to the intended SKU and overall cart. |
| Saved product off the current page | 4/4 across both engines and languages. On page one the test followed a size link without JavaScript and verified 12 cards. It seeded a visible line and page-two SKU `EP02-A06`, held the lookup, checked the visible quantity, queued an Add and made an ordinary Add. A slow response and simulated 503 showed neither a false empty state nor a partial total. Catalogue retry restored all four lines and the correct off-page link. Back unlocked scrolling. |
| Delayed and failed cart body | 4/4 in Chromium, EN and SW, empty and 20 lines. A held download showed the loader. Aborting it showed the full-cart link and the module retry. Retry restored the right row count. Back closed the drawer and released the lock. |
| Back | 60/60. Home, Shop and Product in both languages and browsers at 320, 390, 844 landscape, 768 and 1440 px. Checks included history traversal, panel swaps, focus return, scroll position, locale changes and cart contents. |
| Scroll lock | 4/4 across Chromium and WebKit, EN and SW, including wheel, keyboard, drag and Escape. |
| Approved motion | 16/16 in one run across Chromium and WebKit, EN and SW, at 320, 390, 768 and 1440 px. The suite recorded 4,217 frame samples for the drawers and arrows. The suite checked layer order, horizontal entry and exit, stagger, touch and keyboard operation, target sizes, focus and reduced motion. |

[Browser cases and frame counts](combined-checks.json) · [Module failures](retry-drawer-opens.json) · [Saved-line test](saved-restore.mjs) · [Early taps](early-input.mjs) · [Back, scroll and motion adapter](regressions.mjs)

The route move initially left stale Next-generated types. I regenerated them and ran the final typecheck after the build finished. Two isolated component fixtures now supply the locale hook. The tests still log a React warning about the test link’s `prefetch` prop and a Vite configuration advisory. The archived main build used this worktree’s dependencies. Next reported the nested lockfile and selected the worktree root for tracing. Browser checks ran signed out with local data and test-only network faults. WebKit used the existing loopback HTTP exception for the upgrade directive. No new screenshot audit, authenticated workflow, order creation, hosted database, push or deployment. Port 3402 was stopped after testing.

### Reproducing the comparison

Dot-source `scripts/dev/Use-LocalSupabase.ps1` in the local PowerShell session. Check the loopback URL before building or serving either revision. Use the scripts here with the working directory of the matching build, one server at a time. For a fresh run copy the measurement scripts into an empty directory within this project because `measure.mjs` resumes existing JSONL rows. Resolve each script path from the selected build directory. The commands below use the phase name `main` or `combined`.

- `node drawers.mjs <phase>` and `node drawers.mjs <phase> --repeat` record separate sets. `node drawers.mjs retry` holds and aborts the cart-body script.
- On combined, run `node early-input.mjs`, `node saved-restore.mjs` and `node regressions.mjs <suite>` with `back`, `scroll` and `motion`.
- `node measure.mjs <phase> <round>` takes round 0 or 1. Run `node summarize.mjs <phase>` with that build’s manifest, or add `--saved-routes` to recheck the saved data. `node bundles.mjs combined` checks dictionary equality and the combined build’s language markers.


The sections below preserve the earlier experiment and its integration notes for comparison.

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
