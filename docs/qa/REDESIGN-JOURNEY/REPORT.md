# Redesign journey · 23 December 2026

## Combined version

*Run in progress — sections fill in as results arrive.*

### What was run
(pending)

### The new Shop and product card in the suite
The 60 "pending" checks now run for real, and more were added. In every journey:

- **Products per row:** every choice the screen offers (1–3 on phones, 1–2 at 320px, 2–4 on tablets, 3–5 on laptops). Each one checks that the first row really shows that many cards and that the cards match the "1–12 of 48" range. Every card on the page is measured as the page is scrolled, and one card's quantity bar is used by hand. Then the default comes back, and the suite checks the owner's 12 per page on phones and tablets and 24 on laptops.
- **Products per page:** opens the Glide Select, picks the next size, counts the cards, then restores it.
- **Next page:** the range moves on (13–24, or 25–48), the products change, and the shopper lands where the new products start.
- **Filter:** Filter sheet → a brand → "Show N" on phones and tablets; the sidebar's brand link on laptops. The results must change.
- **Change size on a card:** both kinds, chips and the one size button that opens Glide Select.

**Card rules, measured on every card on screen (any Shop screen):**
1. *Photo never covered:* the bar, size row and name never overlap the photo. Sampling 16 points over the photo must find only the photo (page chrome passing over a scrolled card is ignored).
2. *Size and price in one row:* the text centres are within 4px, side by side, inside the card.
3. *Chips, or one size button:*
   - never both;
   - chips must fit without scrolling and without cutting a label;
   - the size picker must be the Glide Select button.
4. *Full-width quantity bar:* the bar spans the card's inner width, sits below the price, is 44px tall and stays inside the card.
5. *Rows line up:* cards in a row have the same height, price row and bar position (within 1px).

**Quantity bar by hand** (one card per screen, both kinds), sampled every frame for any change in height:
1. 0 → 1, then 1 → 2 by tapping **the same point twice**.
2. Change size: the new size shows 0. Add one.
3. Back to the first size shows 2; the second shows 1 (**remembered per size**, checked against the saved cart).
4. Remove both, ending at 0, so the cart is left as it was.

At each step the card, the bar, the photo and the page below must not move by more than 0.5px.

**Also new:**
- a sold-out size chosen on a card must say so and disable Add;
- the header search must show no old query;
- placeholders must fit their field;
- the size list must close with Escape;
- every link tap is confirmed by the address it reaches (see "To check on a real iPhone").

### Earlier findings 1–7, rechecked
Each was rechecked twice: by the full suite on every screen, and by [`tools/recheck-evidence.mjs`](tools/recheck-evidence.mjs) at the exact size, language and browser where it was first seen. Results are in [`evidence-combined/recheck.json`](evidence-combined/recheck.json).

| # | Earlier finding | Now | Evidence |
|---|---|---|---|
| 1 | Search results cut names ("Chap Chap Lemon Fr…") | **Fixed.** All four Chap Chap names are whole, and nothing is cut on any search screen. | [320 SW](evidence-combined/1-search-names-320x568-sw-chromium.jpg) · [390 EN WebKit](evidence-combined/1-search-names-390x844-en-webkit.jpg) |
| 2 | Header search 42px tall, clear button 36×36 | **Fixed.** Field 44px tall, Clear 44×44 at 768. No small tap target anywhere in the run. | [768 EN](evidence-combined/2-header-search-768x1024-en-chromium.jpg) · [844×390 SW](evidence-combined/2-header-search-844x390-sw-webkit.jpg) |
| 3 | Checkout's finished-step summary cut name and address | **Fixed.** The summary uses the full width. Nothing is cut at 320 in Kiswahili, or anywhere else. | [320 SW Chromium](evidence-combined/3-checkout-summary-320x568-sw-chromium.jpg) · [WebKit](evidence-combined/3-checkout-summary-320x568-sw-webkit.jpg) |
| 4 | Header search kept "chap chap" on later pages | **Fixed.** The header is empty on Cart, Checkout and Order Received. The new check found no old query on any screen. | [Cart 768](evidence-combined/4-header-on-cart-768x1024-en-chromium.jpg) · [Checkout 844×390 SW](evidence-combined/4-header-on-checkout-844x390-sw-webkit.jpg) |
| 5 | Header placeholder cut at 360 | **Fixed.** "Search products..." fits exactly (118 of 118px) in both browsers. | [360 EN](evidence-combined/5-header-placeholder-360x800-en-webkit.jpg) |
| 6 | WebKit "ResizeObserver loop" console error (820 EN checkout) | **Fixed.** No console error in any WebKit checkout, including 820 in English after the wrong phone number. | [`findings-grouped.txt`](evidence-combined/findings-grouped.txt) (no console-error group) |
| 7 | Small layout shifts: checkout delivery 320 SW (0.037), laptop Home 1024 EN (0.029) | **Checkout fixed** (no shift above 0.02). **Laptop Home:** the header search form no longer moves. A different small shift remains in Kiswahili only, below the 0.1 limit: 1024 SW 0.031–0.032 (category links) and 1920 SW 0.032 (hero overlay text). Listed under Minor. | [`findings-grouped.txt`](evidence-combined/findings-grouped.txt) |

Earlier item 8 (laptop pages keep the old navy buttons and other price styles) was out of scope then and is unchanged. It is listed again under Minor.

### Must fix before release

**1. The size button cuts the pack size to "1500…" on tablets and laptops** (the owner's card rule: the size must be readable; DESIGN.md: never cut important business information).

- **Steps:** open Shop. On any card with three sizes (the Ozone, Krystal and other 1500ML families), read the size button next to the price. It shows "1500…" instead of "1500ML".
- **Where:** 7 of the 8 size buttons on the page, in both languages and both browsers, at every tablet and laptop size. This includes the default views: 3 per row on tablets, 4 per row on laptops.
  - Also cut: 2 per row on tablets; 3 per row on laptops; 2 and 3 per row on a landscape phone (844×390).
  - Fine: all phone sizes; 5 per row on laptops; 4 per row on tablets.
- **Why:** "1500ML" needs **42.19px** and the label gets **42.00px**, so the browser adds "…". The overflow is 0.2px: invisible to the eye in the layout, but enough to cut the text.
- **File:** `src/components/product/FamilyCard.module.css`. Cards 210px and wider set the size text to 12px, while `.details .picker` stays at `flex: 0 1 68px` (68px minus 26px padding leaves 42px). One more pixel for the button, or no "…" on this label, would fix it. Not changed here (not the product page).
- **Pictures:** [laptop 1440, Chromium](evidence-combined/size-button-before-1440x900-en-chromium.jpg) · [same in WebKit](evidence-combined/size-button-before-1440x900-en-webkit.jpg) · full sweep: [`size-button-sweep-chromium.json`](evidence-combined/size-button-sweep-chromium.json), [`size-button-sweep-webkit.json`](evidence-combined/size-button-sweep-webkit.json) (by [`tools/probe-size-label.mjs`](tools/probe-size-label.mjs)).

![The size button reads "1500…" on the default laptop Shop](evidence-combined/size-button-before-1440x900-en-chromium.jpg)

My first full run missed this. Its "…" check compared whole-pixel widths, so a 0.2px overflow rounded away; WebKit also reports the already-cut width. I found it by looking at the pictures. The suite now measures a free copy of the text against the exact box, and has a card rule for it ("size button cuts the size"); the final run below uses both.

### Minor
(pending)

### To check on a real iPhone
(pending)

### Clean everywhere it was checked
(pending)

### Checks
(pending)

---

## Earlier run (merged setup before the Shop, card and fixes)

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
