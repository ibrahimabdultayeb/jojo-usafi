# MOB-UX R1 — product page on phones: price and Add on the first screen, sticky Add bar, P2 items

Spec: `docs/qa/MOB-UX-R1-REVIEW/REPORT.md` (P1-1 and the PDP part of P2). Local production build, port 3006, local Docker DB (untouched), cart only in the browser. Chromium with touch emulation, 3× DPR. Devices 360×640, 390×844, 390×734, 412×915, 844×390, 768×1024; EN and SW; normal and reduced motion; products single size, multi size, sold out, long name, low stock.

## What was built (all below 1024 px; the bar and the first-screen compaction below 640 px)

| Item | Result |
|---|---|
| (a) Breadcrumb | On phones the trail is replaced by one 44 px "‹ Housekeeping" back link (category, or Shop) with an accessible name "Back To Housekeeping". Tablets and desktop keep the full trail. |
| (b) Photo frame | Capped at `max(32svh, 13rem)`, contained and centred, full width. Brand, name and price are on the first screen on every phone size tested (below), the size chips too at 390×844 and 412×915. Phone size thumbnails are hidden (the size buttons right below carry the same prices and switch with the same cross-fade); tablets and desktop keep them. Tighter spacing under the back link, name 27 px, "genuine stock" and card margins slightly smaller. |
| (c) Sticky Add bar | 64 px + safe area, white, top shadow, `z-50`. Left: price (with live total when the stepper is above 1: "TSh 20,800 · 750ML × 2"), pack size under it. Right: 48 px pill "Add To Cart" that glides to "View Cart · N item(s)" and the left side then shows the cart subtotal and item count. Sold out: disabled "Out Of Stock". It appears only while the inline Add row is off screen (IntersectionObserver with margins for the header and the bar itself), slides in/out in 260 ms, and claims the "pdp-add" slot with `useBottomBarSlot` only while visible (`--bottom-bar-h` = 64, body gets matching bottom padding; the old "View Cart" pill is hidden while the slot is claimed so only one bar is ever shown). Size switch keeps the bar mounted state across the page change (no blink) and updates price/size. |
| Photo zoom (P2) | Tap the photo (phones and tablets): full-screen viewer with pinch, pan, double-tap 2.5×, 48 px close button (safe-area aware), Escape and the phone Back button close it, focus is trapped/restored, body scroll locked; no transitions under reduced motion. |
| "Goes Well With" rail (P2) | On phones a horizontal snap rail, 2.28 cards in view (card 159 px of 390), edge-to-edge scrolling, scrollbar hidden. |
| Delivery & Payment (P2) | On phones a 2-line summary (the approved "Lipa ukipokea — pay when it arrives" + "Delivering across selected Dar es Salaam areas") and a "Details" button (44 px) that opens the full card in place; 172 px → 308 px. From 640 px up it is the full card exactly as before. |
| New labels (EN / SW, Title Case) | Zoom Photo / Kuza Picha · Close Photo / Funga Picha · Details / Maelezo · Hide Details / Ficha Maelezo · Back To {category} / Rudi Kwenye {category}. |

Files: `ProductView.tsx`, `AddToCartControl.tsx`, new `PdpAddBar.tsx`, `PhotoZoom.tsx`, `PdpDeliveryCard.tsx`, `pdp-mobile.css`, dictionaries, test `pdp-phone.test.ts`.

## Laptop is unchanged — pixel diff

Baseline taken on the merged build before any change of mine: single, multi, sold out, long name and low stock × 1024, 1280, 1440, 1920, English, full page: **0 differing pixels in all 20 views**, run twice (after the main change and again after the last layout tweak). The zoom button, bar, summary and rail rules are all hidden/scoped below the desktop breakpoint (a test enforces that `pdp-mobile.css` contains only media-query rules).

## First-screen measurements (before → after; Y = visible without scrolling)

| Device (multi size product) | Before: brand / name / price / chips / Add | After: brand / name / price / chips / Add |
|---|---|---|
| 390×844 | Y / Y / N / N / N | **Y / Y / Y / Y** / Add via bar |
| 412×915 | Y / Y / N / N / N | **Y / Y / Y / Y / Y** (inline row visible, bar hidden) |
| 390×734 (browser bar) | N / N / N / N / N | **Y / Y / Y** / N / Add via bar |
| 360×640 | N / N / N / N / N | **Y / Y** / price + Add in the bar (card price just under it) / chips N |
| 844×390 landscape, 768×1024 tablet | unchanged layout (two columns) | unchanged (bar not used ≥ 640 px; slot not claimed) |

Single-size, sold-out, long-name and low-stock products give the same picture (see `docs/qa/MOB-UX-R1-PDP/pdpm-before.txt` / `pdpm-after.txt` in the repo's tmp copy summarised here); the sold-out bar shows the price and a disabled "Out Of Stock".
Not met: the size chips on 360×640 and on 390×734 are still below the fold (the bar shows the price and one-tap Add there, and the chips are a short scroll away).

## Behaviour checks (390×844, English, Swahili, reduced motion)

- Bar visible on arrival → hides when the inline row is on screen (slot released, body padding 0) → returns after scrolling past it: all three states checked in EN, SW and reduced motion.
- Stepper 2 → bar shows "TSh 20,800 · 750ML × 2"; Add from the bar → "View Cart · 2 items" with subtotal "TSh 20,800 · 2 items"; size switch to 5LT → bar updates to "TSh 42,000 · 5LT".
- Zoom: opens, double-tap gives `scale(2.5)`, closes with Escape, with the phone Back button (URL stays on the product) and with the close button; same in reduced motion.
- Size switch: 8/8 switches in reduced motion (EN) and 8/8 in normal motion (SW) with **0 blank frames** and no white frames; add-to-cart width glide unchanged (0 reversals, no shift below, CLS ≤ 0.0009).
- No page errors in any run; no sideways scroll.

## Rating (rubric from the plan; before 7.2)

| Criterion | Before | After | Why |
|---|---|---|---|
| 1 First impression | 6 | 8 | Product, brand, name and price in one glance; photo smaller (by design) |
| 2 Hierarchy / next step | 6 | 9 | Price and the Add action always visible |
| 3 Navigation | 7 | 8 | One-line back link; trail kept on tablet/desktop |
| 4 Thumb-friendliness | 5 | 9 | Add bar in the thumb zone, 48 px pill, 44 px targets |
| 5 Readability | 8 | 9 | 14 px minimum kept, clearer price block |
| 6 Product presentation | 9 | 9 | Zoom added; phone photo is smaller than before |
| 7 Path to purchase | 6 | 9 | Add / View Cart one tap away at any scroll position |
| 8 Feedback | 8 | 9 | Bar glide, live total, sticky View Cart |
| 9 Consistency | 8 | 8 | Uses the bottom-bar contract; the legacy dock is hidden while the bar owns the slot |
| 10 Performance feel | 9 | 9 | No layout shift, smooth switching kept |
| **PDP** | **7.2** | **8.7** | |

Below the ≥ 9 target by 0.3: the size chips are not on the first screen at 360×640 / 390×734, the phone photo is deliberately small (about 270 px at 390×844), and the sticky bar was verified here with the legacy cart pill, not yet with the new navigation dock (built in parallel) — after that merges, re-check that the dock hides/returns around the bar. This rating is my own; the independent rating is the next step in the plan.

## Evidence (this folder)
`before-*-first.jpg` / `after-*-first.jpg` (first screens at 360×640, 390×844, 390×734, 844×390, multi and sold-out), `after-390x844-en-first-screen`, `-row-in-view`, `-bar-scrolled`, `-bar-in-cart`, `-zoom-open`, `-zoom-2x`, `-delivery-collapsed`, `-related-rail`. All under 150 KB.

Checks: `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check`, `npm test --silent` (1033 passed), `npm run build` — pass.

## Reconcile with main (`setup/granular-workspace-2026-12-09` at `fe061c4d`: SHOP, NAV dock, HOME-A)

**Conflict.** One file, `src/components/product/AddToCartControl.tsx`, and only in its import lines. The two sides changed different components in it: SHOP changed `AddToCartControl` (the product-card control: `firstAdd`, the one-time "Added To Cart · View" pill via `createPortal`, `mobile-card.css`), and this branch changed `AddToCartButton` (the PDP inline row: `rowRef` as the IntersectionObserver target on `.pdp-add-row` / the sold-out button, `addFromBar`, and the two `<PdpAddBar … />` mounts). Both bodies auto-merged. The imports were resolved as the union (`./mobile-card.css`, `createPortal`, `useEffect`, plus `RefObject` and `PdpAddBar`), and a stray `; ;` from this branch was tidied onto its own line. No other file conflicted (the EN/SW dictionaries auto-merged; `i18n:check` 882 keys in sync). Merge commit `5b40daa3`.

**Contract fit.** `PdpAddBar` claims `"pdp-add"` (64 px) with `useBottomBarSlot` only while visible. The NAV dock claims `"dock"` (56 px) and is shown only by `html[data-bottom-bar="dock"]`, and `claimBottomBar` hands the slot back to `"dock"` when the bar releases it. NAV's `.jojo-storefront` padding and this branch's `body` padding target the same element with the same value, so nothing doubles. The older `html[data-bottom-bar="pdp-add"] [data-qa="mobile-dock"] { display: none }` rule is now redundant but harmless, and was kept.

**Integrated dock check.** Production build against the local Supabase (`127.0.0.1:54321`; nothing reset). Chromium with touch, product `multix-multipurpose-detergent-lemon-fresh-5lt`. Runs: 390×844 EN, 390×844 SW, 360×640 EN, 360×640 SW, plus 390×844 EN with reduced motion. All five runs gave the same result:

| Check | Result (all 5 runs) |
|---|---|
| (a) inline Add row in view | `data-bottom-bar="dock"`, `--bottom-bar-h` 56 px, dock shown, sticky bar hidden — **pass** |
| (b) scrolled past the row | `data-bottom-bar="pdp-add"`, 64 px, sticky bar shown, dock `display: none` — **pass** |
| (c) scrolled back up to the row | slot back to `"dock"`, dock shown, bar hidden; same again after closing the drawer and zoom — **pass** |
| (d) nothing covered | Page bottom (bar owns the slot): last footer line ends 21 px above the bar top (758 vs 779 at 844; 554 vs 575 at 640). Row with the dock: row bottom 478 / 376 vs dock top 788 / 584. Body padding follows the owner (64 / 56) — **pass** |
| (e) overlays above both | Cart drawer (native modal `<dialog>`, top layer, z-60 in CSS) and photo zoom (`z-60`) are the topmost element at the bottom edge, both over the sticky bar and over the dock: 20/20 — **pass** |

Note: on arrival at both phone sizes the inline row starts below the fold, so the sticky bar (not the dock) owns the slot on the first screen. The dock appears once the row is in view. NAV's own hide-on-scroll-down is unchanged. No page errors in any run.

**Shop card feedback (390×844, EN, /shop).** Tapping a card's "+" turns the card into the quantity stepper, and the one-time "Added To Cart · View" pill appears 12 px above the dock (pill bottom 776, dock top 788, 44 px tall); the dock's cart badge shows 1 — **pass**.

**Laptop parity vs main HEAD `fe061c4d`.** Both builds use the local DB. Screenshots are full page, EN, with the language chooser answered and every image loaded. Product page and /shop at 1280×800, 1440×900 and 1920×1080: **0 changed pixels in 6/6 views** (byte-identical PNGs). Each side was also captured twice to confirm the capture is stable: 0/6 differences.

**Checks after the merge.** `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check`, `npm test --silent` (1033 passed), `npm run build`: all pass.

**New evidence (this folder, each < 150 KB).** `reconcile-390x844-en-a-row-dock.jpg`, `-b-bar.jpg`, `-d-bottom.jpg`, `-e-cart-over-bar.jpg`, `-e-zoom.jpg`, `-shop-card-added.jpg`.

This closes the open item in the rating note above (the bar is now verified with the new navigation dock).
