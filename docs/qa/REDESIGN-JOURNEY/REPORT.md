# Redesign journey · 23 December 2026

Setup `setup/granular-workspace-2026-12-09` merged first (fast-forward to `184f9c93`). Local only: local Supabase, production build on 127.0.0.1:3403, stopped at the end. No live site, push, deploy or migration.

> Note: the brief says the photo swipe and Add bar are now in `brain/ANIMATIONS.md`; the merged setup's copy of that file does not list them yet (the product-page row still covers only the cross-fade and gentle scroll).

## Part A · The size cross-fade is now seen

**Problem (measured on the merged setup, `tools/fade-overlap.mjs`):** tapping a size far below the photo on a phone, the new photo cross-faded from about 120 to 340ms while **0% of the photo was on screen**; the gentle scroll only arrived by 770–800ms. Two causes:
1. the scroll started only after the new size's page had mounted;
2. the page has `scroll-behavior: smooth`, so the glide's plain per-frame `scrollTo` restarted the browser's own smooth scroll each frame and held the page still until a second attempt.

**Fix (product page only):**
- The approved glide (same curve, 380–700ms) now starts from the tap itself, in `variant-switch.ts`, and carries on across the page change. Each step lands instantly, so the glide's own curve does the smoothing.
- The new photo waits until at least half of it is on screen (never longer than 0.9s), then cross-fades exactly as before. A swipe, a fresh load or a photo already in view are unchanged. Reduced motion is instant. Files: `ProductVariants.tsx`, `variant-switch.ts`, `ProductHeroPhoto.tsx`.

| Case (production build) | Before: glide · fade · photo on screen during fade | After |
|---|---|---|
| Phone 390, size tapped 420px down | 165–765ms · 131–348ms · **0%** | 115–432ms · 298–514ms · **≥67%** |
| Phone 320 | 152–801 · 117–334 · **0%** | 121–445 · 328–543 · **≥73%** |
| Phone 430 | 151–768 · 118–334 · **0%** | 104–426 · 295–510 · **≥69%** |
| Tablet 820 (photo pinned) | 488–685 · 123–336 · 100% | 119–435 · 152–367 · 100% |
| Laptop 1440, photo in view (today's case) | none · 130–346 · 91% | none · 119–335 · 91% (unchanged) |
| Laptop 1440, scrolled to the chips | 120–654 · 87–303 · 67% | 106–422 · 106–322 · 68% |
| Phone 390, reduced motion | instant | instant |

Never the page top (ends at the photo, 36px), no snap (largest scroll step 60px, smaller than before). Laptops: the usual case is identical, and the scrolled case now glides at its intended speed, so the fix is kept at every width. Product page checks still pass on this build: shopper 42/42, navigation 15/15.

![](part-a/size-tap-fade-and-glide-390.jpg)

Data: `part-a/before.json`, `part-a/after.json`, `part-a/motion-samples.json`.

## Part B · The start-to-finish suite

**`tests/qa/redesign-journey.mjs`** (one file) and `tests/qa/redesign-journey-summary.mjs` (groups findings). Run it locally:

```
. ./scripts/dev/Use-LocalSupabase.ps1
. ./tests/qa/local-server.ps1; Start-QaServer        # production build on 127.0.0.1:3403
node tests/qa/redesign-journey.mjs --workers=4        # every size, Chromium + WebKit (about 7 minutes)
node tests/qa/redesign-journey-summary.mjs docs/qa/REDESIGN-JOURNEY/run/results.json
Stop-QaServer
```

Options: `--browsers=`, `--sizes=`, `--only=journey,first-visit,back,refresh,rotation,offline,stock,full-cart,reduced,keyboard`, `--max-orders=`, `--out=`, `--trace`.

**Safety.** It refuses to start unless:
- the site is on 127.0.0.1;
- this shell points at the local database;
- the running build's security header names only the local database.

Every request to any other host is blocked, and analytics posts are answered locally. It counts local orders before and after, and lists any order its own shoppers ("Journey Shopper", "Offline Shopper", "Refresh Shopper") saved without Order Received showing. This is reliable even though every copy of the project shares the one local database.

**The journey, by touch below 1024px and mouse on laptops.** Home, category tile, Shop, products per row, next page, filter, add from a card, change size, product page, quantity and Add, menu, then **switch language** (Menu → Language on touch, header EN/SW on laptops), search and add, cart drawer, cart, checkout with a wrong phone number then the correction, place the order, Order Received, Track Order, Contact. Each size starts in alternating languages, so every screen is seen in English and Kiswahili.

**The extra scenarios:**
- first visit with the language pop-up;
- Back through eight pages, including Back closing the menu and the zoom;
- refresh on the shop, the product page and checkout;
- rotation upright → sideways → upright on five pages;
- connection lost on the shop and while placing an order (exactly one order after reconnecting);
- sold-out and low-stock products;
- a full cart (16 lines) on 320, 390 and 1440;
- reduced motion;
- keyboard only.

**On every screen**, also scrolled to the end:
- one bottom bar, and nothing covered by it;
- no sideways scroll, no clipped or "…" text;
- 44px tap targets, measured by where a tap actually lands;
- numbers and icons centred within 0.5px;
- no visible native select, no "TSh";
- the page behind pop-ups locked;
- no console errors, no layout shift (Chromium; WebKit has no measure for it);
- an inventory of main-button and price styles.

All ten sizes (320x568, 360x800, 390x844, 430x932, 844x390, 768x1024, 820x1180, 1024x768, 1440x900, 1920x1080), in Chromium and WebKit.

### Today's run (merged setup + Part A, production build)

| Run | Runs · screens | Local orders placed and confirmed |
|---|---|---|
| Full suite (`run/`) | 48 · 400 in 6.7 min | 22 placed, 17 confirmed (see below) |
| Laptop journeys + keyboard, after fixing the suite (`run-laptops/`) | 7 · 108 | 6 placed, 6 confirmed |
| Phone journeys, after fixing my bar (`run-phones/`) | 6 · 102 | 6 placed, 6 confirmed |

All 34 orders are local (JU-000053 to JU-000086, names above). 4 more came from my debugging runs (JU-000049 to 052). No other worker placed local orders during the runs.

**The 5 unconfirmed orders were the suite's fault, not the site's.** On laptops checkout is one page, and the suite pressed its only button (Place Order) while it believed it was pressing "Continue". The site saved the order correctly. The suite now follows the one-page flow, and the laptop re-run confirmed 6 of 6.

Suite fixes found by running it:
- labels count as part of a checkbox's target;
- corner count badges are not centring targets;
- mobile WebKit has no mouse wheel, so the pop-up lock is checked from the page's own lock there;
- on phones it scrolls up for Menu while the product Add bar holds the slot;
- Track Order may already show its result;
- the laptop flows (category links, header language switch, search suggestions, one-page checkout);
- socket errors from the test machine are kept separate from site errors.

**Waiting for the new Shop page (60 checks marked "pending", not failures):** today's `/shop` has no paging, no products-per-row choice and no size chips on cards, so "products per row", "next page" and "change size on a card" report *waiting* until Backend's Shop page merges.

### Genuine problems in merged pages (ranked)

| # | Problem | Where it happens (steps · sizes · language · browser) | File (owner's page, not changed here) | Evidence |
|---|---|---|---|---|
| 1 | **Search results cut product names with "…"** ("Chap Chap Lemon Fr…"). The design rule is that names are never cut. | Tap search, type "chap chap". 320, 360 and 390 · EN and SW · Chromium and WebKit | `src/components/layout/QuickProduct.tsx` (`strong.block.truncate`), used by `MobileSearch.tsx` | [390 SW](evidence/search-names-cut-390-sw.jpg) · [390 EN WebKit](evidence/search-names-cut-390-en-webkit.jpg) |
| 2 | **Header search field 42px tall and its clear (×) button 36×36**, under the 44px rule. | Any page after a search, so the × shows. 768, 820, 844×390 · EN and SW · both browsers | `src/components/layout/Header.tsx` (header search input and clear button) | [844×390 SW](evidence/header-search-small-844x390-sw.jpg) |
| 3 | **Checkout's finished-step summary cuts the shopper's own name and address** ("Journey Sh…", "Kariakoo (local) · Journey test str…"). | Checkout, details, Continue; then Delivery, Continue. 320, 360, 390, 768, 820 · EN and SW · both browsers | `src/views/CheckoutView.tsx` (done-step summary `truncate`) | [320 SW](evidence/checkout-summary-cut-320-sw.jpg) · [390 SW](evidence/checkout-address-cut-390-sw.jpg) |
| 4 | **Header search keeps the last query on later pages** ("chap chap" still in the box on Cart, Checkout and Order Received), which also keeps the small × on screen. | Search, then go on to checkout. 768, 820, 844×390, laptops · EN and SW | `src/components/layout/Header.tsx` | [768 EN](evidence/order-received-768-en.jpg) |
| 5 | **Header search placeholder cut** ("Search products…" ellipsis). | Any page. 360 · EN · both browsers | `src/components/layout/Header.tsx` | [360 EN](evidence/header-placeholder-cut-360-en.jpg) |
| 6 | **Uncaught console error in WebKit:** "ResizeObserver loop completed with undelivered notifications". | Checkout, enter a 4-digit phone, Continue. 820 · EN · WebKit | Checkout field error / area picker (`CheckoutView.tsx`, `GlideSelect.tsx`) | `run/results.json` |
| 7 | **Small layout shifts** (below the 0.1 limit). | Checkout delivery step 320 · SW (0.037, the help and error lines). Laptop Home 1024 · EN (0.029, header search form) | `CheckoutView.tsx`; `Header.tsx` | `run*/results.json` |
| 8 | **Laptop pages keep the old style.** Navy main buttons ("Track My Order" on Order Received, the product page's Add To Cart) and three other price type styles (cart page prices in Manrope 600, the old Goes Well With cards). Phones and tablets are consistent: Jojo blue, prices in Archivo 800. | 1024, 1440, 1920 · both languages | `OrderReceived.tsx`, `CartView.tsx`, laptop product page (unchanged by scope) | style inventory in `run/results.json` |

**Clean everywhere it was checked:**
- one bottom bar (sampled every frame on the product page as well);
- no sideways scroll; no "TSh"; no visible native select;
- the page behind every real pop-up stays locked (menu, cart drawer, search sheet, filter sheet, language pop-up, zoom);
- Back closes panels and the zoom;
- refresh keeps the cart and the checkout details;
- connection loss while placing an order creates exactly one order;
- sold out disabled; low stock stops at the stock;
- first-visit language pop-up; reduced motion; keyboard reaches cards, the cart drawer (focus moves in and returns) and the size chips.

**Observation (by design):** on phone product pages, while the Add bar shows, the dock with Menu and Cart steps aside, as in the approved mockup. A shopper scrolls up to get it back.

**Fixed on my product page while running the suite** (only that page was changed):
- the brand link is now 44px wide;
- the quantity typing box is back to 44px (the stepper had been narrowed to the mockup's 116px);
- the bottom bar never cuts the name ("Multix Lemon Fre…" at 320/360): it wraps, and the in-cart note steps aside below 390px.

Re-checked: centring 232/232 within 0.5px, phone journeys clean for the product page.

**Test-platform notes, not site bugs:**
- On plain-http localhost, WebKit applies the site's `upgrade-insecure-requests`, unlike Chromium, so the suite drops that one directive from local pages in WebKit. The live site is https.
- WebKit on Windows, at exactly 1024px, counts the reserved scrollbar gutter and shows the tablet layout. Safari on Mac and iPad uses overlay scrollbars.
- WebKit leaves links out of the Tab order by default, so the keyboard walk runs in Chromium.

### Checks
| Check | Result |
|---|---|
| Typecheck · translation check (2,563 keys) · unit tests | pass · pass · 1,885/1,885 |
| ESLint | 0 errors; 17 warnings, none in my files |
| Production build | pass (server stopped at the end) |
