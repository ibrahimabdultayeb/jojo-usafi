# Redesign journey · 23 December 2026

## Verdict (final run on the release candidate `4f597f65`)

**Ready to release, after one 10-minute check on a real iPhone.** No must-fix items were found in the code.

**Must-fix items: none.**
- The previous must-fix ("1500…" on the size button) is resolved: 0 cut at every size, per-row choice, language and browser.
- Chromium had no failures in the full run.
- WebKit had no failures once its journeys could finish (on a fresh server: 8 of 8 journeys clean, 0 dead taps).
- Panels and landing: 526 of 526 (WebKit) and 518 of 518 (Chromium).
- 3,183 cards met every card rule; 102 of 102 quantity-bar hand tests were clean.
- All 23 local orders are accounted for, and each offline test made exactly one.

**The one check before go-live: link taps in Safari on an iPhone.**
- In the test WebKit, 16 link taps did nothing during the full run (View Cart in the drawer, Contact in the menu, a Home category tile, Checkout on the cart page; phone and tablet sizes only).
- The same probe gives the same result on the previous round's code (8 of 48), and **0 of 36** on a fresh rebuild of this release. So it is not caused by this release, but it is still unexplained.
- **On a real iPhone:** open Home, wait 5 seconds, tap a category tile; in the Cart, wait 5 seconds, tap Checkout; open the menu and tap Contact. Repeat each about 5 times.
- If any tap does nothing on the device, treat it as a must-fix and hold the release. If all work, release.

**Minor items (do not block release):**
1. **Laptop pages keep the old look** in places: navy "Track This Order" and laptop "Add To Cart", the navy laptop cart-drawer Checkout, and laptop product and cart prices in Manrope instead of Archivo (`OrderReceived.tsx`, cart view, laptop product page).
2. **Small layout shift on laptop Home in Kiswahili** (0.03, under the 0.1 limit) at 1024 and 1920 (`src/components/home/Showroom.tsx`).
3. **Turning an iPad across 1024 with search open ends the search**, as it becomes the laptop field. This is existing design.
4. **Reminder:** the local database has a test announcement, "PROOF DRAFT — Free delivery mxtrh21l". Make sure the live announcement setting is not test text.

## Final run on the release candidate

**Version tested:** `setup/granular-workspace-2026-12-09`, merged as a fast-forward to **`4f597f65`** (`4f597f652a1d61f00300262c736b972bfe885eda`, "Record compact title regression, 360px comparisons and local results"). It includes:
- the lock and landing fixes;
- QA's rotation rewrite;
- Frontend's card size and name/type fixes;
- brand names on receipts;
- the delivery hint;
- the Escape fix.

No dependency changes since the last round. One production build on 127.0.0.1:3403 against the local Supabase. Port 3000 untouched; no live site, push, deploy or migration.

### 1. Full journey suite

[`tests/qa/redesign-journey.mjs`](../../../tests/qa/redesign-journey.mjs) covered all 10 sizes in Chromium and WebKit, both languages (every journey switches language midway), every extra scenario, and the exact "…" measure: **47 runs, 541 screens, 24 minutes.**

| | Chromium | WebKit |
|---|---|---|
| Failures | **none** | only the dead-tap cascades (section 3) and 9 lock false alarms (below) |
| Cut text ("…" exact), size button, placeholders | none | none |
| Card rules on 3,183 cards; 73 hand tests (0 → 1 → 2, size change, remembered per size, back to 0, every frame) | all pass, 73 of 73 clean | all pass |
| 44px targets, one bottom bar, sideways scroll, "TSh", native select, old search in header | clean | clean |
| Console errors | none from the site | none from the site |

**Warnings only:**
- **Small layout shift on laptop Home, Kiswahili** (0.03, under the 0.1 limit) at 1024 and 1920. Known minor; unchanged.
- **One test-machine socket warning.**
- **WebKit at exactly 1024 wide** gets the tablet layout, because the Windows classic scrollbar counts (known platform note).

**Suite faults fixed in this round** (in [`redesign-journey.mjs`](../../../tests/qa/redesign-journey.mjs)):
- *Page behind a pop-up is not locked:* 9 flags, all at WebKit laptop widths. The quick heuristic only recognised a lock with hidden overflow. Since the fixes round, WebKit keeps a classic scrollbar and holds the page instead. The real test, a mouse wheel over the page, ran in all 9 cases and the page did not move. The heuristic now recognises the kept-scrollbar lock (confirmed in the 1024 re-run: no flag).
- *Next page:* this step now confirms its tap by address, like every other link.

**Earlier findings now fixed on this version** (checked by the suite on every screen):
- the size button reads "1500ML" everywhere (the must-fix, 0 cut);
- the Kiswahili delivery hint fits;
- receipts show the brand;
- Escape closes a card's size list in Safari on a laptop (no flag on any WebKit 1024–1920 screen);
- the compact card's product type is no longer cut at 360 in Kiswahili.

### 2. Panels and landing (`check-fixes.mjs`) and the size-button sweep

| Check | WebKit | Chromium |
|---|---|---|
| [`check-fixes.mjs`](tools/check-fixes.mjs): panels (search, menu, cart at 9 sizes; locked, no jump or flip, close, Back, turning) and page-2 landing (title whole, range and products visible, focus moved, no ring after a tap, ring for the keyboard, Back, turning), EN and SW | **526 / 526** | **518 / 518** |
| WebKit 768: turning on page 2 while reading near the top (the case that failed on every build last round) | **passes**, reading at 300px and at 420px (52 / 52 each, EN and SW) | – |
| [Size-button sweep](tools/probe-size-label.mjs): 29 size × per-row settings × EN and SW, exact width | **0 cut** | **0 cut** |

QA's rotation rewrite fixed the WebKit 768 turn. Frontend's card fix removed every "1500…".

Evidence: [`check-fixes-webkit-panels-landing.json`](evidence-final/check-fixes-webkit-panels-landing.json) · [`chromium`](evidence-final/check-fixes-chromium-panels-landing.json) · [`768 run`](evidence-final/check-fixes-webkit-768-read-at-420.json) · [`size-button-sweep-webkit.json`](evidence-final/size-button-sweep-webkit.json) · [`chromium`](evidence-final/size-button-sweep-chromium.json)

### 3. WebKit link taps

The suite confirms every link tap by the address it reaches. If nothing happens within 8 seconds, it records a dead tap and taps once more.

**In the full run: 16 dead taps, all in WebKit at phone and tablet sizes** (none at 1024 or wider, none in Chromium). Most stayed dead after the second tap, so those journeys stopped before checkout.

| Link | Dead taps (size) |
|---|---|
| View Cart in the cart drawer | 5 (320, 390, 430, 768, 844×390) |
| Contact in the menu | 6 (320, 390, 430, 768, 820, 844×390) |
| Home category tile | 3 (320, 820, 844×390) |
| Checkout on the cart page | 2 (360, 820) |

In addition, "Next page" failed 5 times with WebKit's "Navigation canceled by policy check". That step still waited for the browser's own navigation; the same suite fix as for links applies.

**Is it this release's code? No.** Same machine, quiet, same probe ([`probe-webkit-links.mjs`](tools/probe-webkit-links.mjs)): phone 390, page left still 3 seconds, then a Home tile or the cart's Checkout, 12 taps per round:

| Build | Dead taps |
|---|---|
| Release candidate `4f597f65`, the server the full run used | 9 of 24 (7 of 12 after 3 s, 2 of 12 after 0.6 s) |
| Previous round's code `eeef8592` (built temporarily) | 8 of 48 (4, 0, 1, 3) |
| Release candidate `4f597f65`, fresh rebuild | **0 of 36** |

In every dead tap the app's link handler never took the click (`prevented=false`) and WebKit did not follow the link: the same signature as item A of the Combined round. The Accessibility & Performance worker saw 0 of 356 on earlier builds ([their report](../REDESIGN-LINK-TAPS/REPORT.md)). So this WebKit-on-Windows behaviour comes and goes with the browser or server session, not with the code. It is still unexplained, and a real iPhone remains the deciding test (see the verdict).

The seven cut-short WebKit journeys (320, 360, 390, 430, 844×390, 768, 820), plus 1024, were re-run on the fresh server. **All 8 completed with 0 dead taps and 0 failures**: 207 screens, every link confirmed by its address, checkout through Order Received, Track Order and Contact at every phone and tablet size. 1,046 cards were measured and 29 of 29 hand tests were clean.

### 4. Local orders

**23 local orders, JU-000226 to JU-000248, all placed by the suite's own shoppers** (21 "Journey Shopper", 2 "Offline Shopper"). No other order appeared, and nothing was placed anywhere but the local database ([`orders.txt`](evidence-final/orders.txt)).

| Run | Local orders | Confirmed on screen | Saved without Order Received |
|---|---|---|---|
| Full suite | 487 → 502: 15 | 15 | none |
| WebKit re-run on a fresh server | 502 → 510: 8 | 8 | none |

Fewer than the 22 of a complete run, because the dead taps stopped seven WebKit journeys before checkout. Their re-run placed those orders.

**Each offline test made exactly one order:** JU-000234 (Chromium) and JU-000238 (WebKit), counted by the offline shopper's name.

### 5. As a shopper: the pictures

I looked through the run's pictures (phone and laptop, both languages, both browsers), plus a tablet set taken with [`tablet-pictures.mjs`](tools/tablet-pictures.mjs) at 820 and 768. Everything a shopper reads is whole and in place:

- **Phone:**
  - page 2 lands cleanly: title whole, "13 – 24 of 48", no box ([picture](evidence-final/pictures/phone-page-2-landing-390-en-webkit.jpg));
  - the receipt lists "Multix …", "Chap Chap …" and "Bubbles …" with their brands ([picture](evidence-final/pictures/phone-receipt-with-brands-390-sw-webkit.jpg));
  - a sold-out size says so and its Add is grey ([picture](evidence-final/pictures/phone-sold-out-card-390-en-webkit.jpg));
  - losing the connection while ordering shows a clear message and Try Again ([picture](evidence-final/pictures/phone-offline-order-390-en-webkit.jpg)).
- **Tablet:**
  - Shop at the default 3 per row shows "1500ML" in full ([picture](evidence-final/pictures/tablet-shop-820-sw-webkit.jpg));
  - the product page and cart are tidy ([product](evidence-final/pictures/tablet-product-820-en-chromium.jpg) · [cart](evidence-final/pictures/tablet-cart-768-en-webkit.jpg)).
- **Laptop:** at the default 4 per row, every size button reads "1500ML" ([picture](evidence-final/pictures/laptop-shop-4-per-row-1440-sw-webkit.jpg)). The cart drawer and the full cart look right.

**Not faults:**
- WebKit on Windows draws white button labels lighter than Chromium (same colours and weights).
- "Lipa ukipokea — pay when it arrives" in English is the site's deliberate bilingual tagline (in the English dictionary).
- The "PROOF DRAFT — Free delivery mxtrh21l" banner is test data in the **local** database, not code.

### Checks

| Check | Result |
|---|---|
| `npm run build` (local Supabase) | pass |
| `npm run typecheck` | pass |
| `npx eslint src` | 0 errors, 0 warnings |
| `npm run i18n:check` | pass, 2,560 keys in sync |
| `npx vitest run` | 1,948 / 1,948 in 180 files |

**Builds:**
- The full suite ran on one build of `4f597f65`.
- To test whether the dead taps came from this release's code, I built the previous round's code temporarily, then rebuilt `4f597f65` unchanged.
- The WebKit re-run, `check-fixes`, the sweep and the tablet pictures ran on that rebuild.

**Housekeeping:**
- No application code changed in this round; only the suite (two test fixes, section 1) and the report and tools.
- Raw run folders stay in the ignored `logs/`. Committed evidence is in [`evidence-final/`](evidence-final/).
- Port 3403 stopped, 3000 untouched; no push, deploy or migration.

---

## Fixes round: header search at 1024px and the Shop page-2 landing

`setup/granular-workspace-2026-12-09` merged first (fast-forward to `8ca5a194`, with QA's Cart/Checkout loading fixes). Local only: production builds on 127.0.0.1:3403 against the local Supabase; 3000 untouched; no push, deploy or migration. **No orders were placed this round** (the checks do not check out).

### 1. Minor item 4: the search sheet opened and closed at once (and menu and cart flipped the page)

**True cause: `src/lib/a11y/scroll-lock.ts`, not the header.**
- To lock the page, the lock turned off the reserved scrollbar space and hid the scrollbar, padding the page by the same amount.
- Chromium measures its width rules including the scrollbar, so nothing changed there.
- WebKit measures them without it. With an 8px classic scrollbar, a 1024px window measures 1016px. Locking made it measure 1024px.
- That switched **every** breakpoint behind the panel at once, not just the header's phone/tablet rule:
  - search stopped being a sheet and closed about 20ms after opening (10 of 10 tries);
  - with the menu or cart open, the page behind changed from the tablet to the laptop layout: the first product jumped from x=24 to x=288 as the sidebar appeared ([measurements](evidence-fixes/lock-width-1024.txt)).

Changing only `useMobileNavigation.ts` or `Header.tsx` would have left the CSS flipping behind every panel. Keeping the space reserved doesn't work either: in WebKit any `overflow: hidden` on the page removes the space, as measured in the same file.

**Fix (scroll-lock only).** When a classic scrollbar is present and the width rules exclude it (`matchMedia("(max-width: innerWidth − gutter/2)")`), the lock leaves the scrollbar and its space alone. It still blocks every way of scrolling:
- the existing wheel, touch and key guards;
- a drag on the scrollbar, which snaps back before it paints (only while the address is unchanged, so a page change during the lock is never pulled back).

Everywhere else (Chromium, Firefox, and overlay scrollbars on phones, iPads and Macs by default) the lock is exactly as before. One lock serves search, menu and cart, so all three are fixed together. Two new unit tests cover both paths ([`scroll-lock.test.ts`](../../../src/lib/a11y/scroll-lock.test.ts)).

| WebKit 1024×768, search box clicked 5 times per language | Before | After |
|---|---|---|
| Search sheet stays open | 0 of 10 | **10 of 10** ([log](evidence-fixes/search-1024-webkit-after.txt)) |
| Page behind while a panel is open | switches to the laptop layout | unchanged |

[Before: nothing opens](evidence-combined/search-did-not-open-1024x768-sw-webkit.jpg) · [After: sheet open with results, page locked behind](evidence-fixes/search-1024-webkit-after-sw.jpg)

### 2. iPhone item B: the landing after Next on Shop page 2

**Cause, in `ShopPaging.tsx`.** On phones the range row's own Next is hidden, so Next is always the bottom pager. That landing does two things:
- it moves focus to the range row, for screen readers;
- it scrolls the row under where the header and Shop bar would be once stuck.

The Shop bar sits below the title and was not yet stuck. So the page stopped 41px down, with the big title sliced by the frosted header (the faint "Bidhaa Zote" showing through). WebKit also treats focus moved by code after a tap as keyboard focus. That is why the site-wide `:focus-visible` box-shadow drew the blue box, a style rule [I traced](tools/probe-focus-rule.mjs); Chromium does not.

**Fix (`ShopPaging.tsx`, `paging.module.css`):**
- **Landing.** After the existing scroll, if any sticky bar would cover or slice the title, the page moves up just enough to show the title whole (8px below the bars), but only while the range row stays on screen. This is measured after the move, because on laptops the category row sits above the title (`order: -1`). If that ends between the very top and the point where the header sticks, it goes to the very top, so no sliver of the strip above the header shows.
- **Ring.** Focus still moves to the range row, so screen readers announce "13–24 of 48. Page 2 of 4". The ring is hidden only when the last input was a pointer (tap or click): the row gets `data-pointer` and `:focus-visible` there has no outline or shadow. A key press, or a keyboard landing, shows the ring.

| Phone 390, WebKit, Kiswahili | Before | After |
|---|---|---|
| Landing | ![before](evidence-fixes/landing-before/webkit-390x844-sw.jpg) | ![after](evidence-fixes/landing-webkit-390x844-sw.jpg) |

### Testing ([`tools/check-fixes.mjs`](tools/check-fixes.mjs), both browsers, both languages)

**Panels: WebKit 352 of 352, Chromium 344 of 344.**
- **What:** search, menu and cart on Shop scrolled down, at 320, 390, 844×390, 768, 820, 1024, 1030, 1440 and 1920.
- **Each panel must:**
  - stay open;
  - move nothing sideways and flip no breakpoint;
  - keep the page behind still against wheel, keys and a real drag on the classic scrollbar (20 drags, all in WebKit);
  - restore the page exactly on close;
  - close on Back without leaving the page;
  - cause no page errors.
- **Turning the screen** with the menu or search open (390, 820, 1024, both directions): it stays open, and the page is right afterwards with no leftover padding.
- **Results:** [`check-fixes-webkit-panels-landing.json`](evidence-fixes/check-fixes-webkit-panels-landing.json) · [`chromium`](evidence-fixes/check-fixes-chromium-panels-landing.json)

**Landing: Chromium 174 of 174, WebKit 172 of 174.**
- **What:** Next on the bottom pager (by tap or click), at 320, 390, 430, 844×390, 768, 820, 1024, 1440 and 1920; by keyboard (Enter) at 390, 1024 and 1440.
- **Each landing must:**
  - show the title whole, with no bar over it and nothing cut at the top;
  - keep the range row and new products on screen;
  - move focus to the results row;
  - show no ring after a tap or click, and a ring for the keyboard (a key press after a tap brings it back);
  - return to page 1 on Back;
  - cause no page errors.
- **Turning the screen on page 2** (phones and tablets) must keep the product being read on screen.
- **The 2 WebKit failures** are that turn at 768: the existing quirk below, identical without my changes.
- **Results:** [`check-fixes-webkit-landing.json`](evidence-fixes/check-fixes-webkit-landing.json) · [`chromium`](evidence-fixes/check-fixes-chromium-landing.json)
- **Before** (same probe, merged build): every phone landing in WebKit had focus-visible on the row, with the ring drawn ([`landing-before/`](evidence-fixes/landing-before/landing-tap.json)).

![After: laptop 1440, WebKit, page 2](evidence-fixes/landing-webkit-1440x900-en.jpg)

My first version of the check used Playwright's own tap, which scrolls a sticky button "into view" first, and that faked jumps. The check now taps where the control already is.

### Found while testing (not changed here)
- **Existing Shop reading-place quirk at WebKit 768.** Reading page 2 near its top in portrait (about 300px down), turning to landscape (24 per page) and back lands on page 1: the product being read is gone. It reproduces identically on the build **without** my changes (fails at 300px, passes at 420px on both; [A/B runs](evidence-fixes/rotation-768-ab.txt)). Chromium is fine. File: `src/components/shop/paging/rotation.ts` (Shop owner).
- **Turning an iPad across 1024 with search open ends the search.** Above 1024 it becomes the laptop's inline field. This is existing design, and the page is right afterwards.
- **Earlier phone layout (removed 24 Dec)** At 360 in Kiswahili with 3 per row, a compact card cut its essential product type ("Car Wash Sham…"), seen by the corrected "…" measure.
- **Correction to my previous round:** see the Combined version below (JU-000162, and 15 stray pictures now removed).

### Checks (fixes round)

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npx eslint src` | 0 errors, 0 warnings |
| `npm run i18n:check` | pass, 2,560 keys in sync |
| `npx vitest run` | 1,941 / 1,941 in 180 files (2 new scroll-lock tests) |
| `npm run build` (local Supabase) | pass |

- **Files changed:** `src/lib/a11y/scroll-lock.ts`, `src/lib/a11y/scroll-lock.test.ts`, `src/components/shop/paging/ShopPaging.tsx`, `src/components/shop/paging/paging.module.css`.
- **Not touched:** FamilyCard, checkout views, GlideSelect, link/loading code and admin.
- **Server:** port 3403 stopped. No orders by this suite this round: the 63 local orders since then are QA's and the 3404 worker's.
- **Full journey run:** not started, as asked.

## Combined version

`setup/granular-workspace-2026-12-09` merged first (fast-forward to `ea49dad6`): the new Shop with paging and products per row, the redesigned card, the rotation fix, start-up and hydration work, header search fixes, checkout fixes and the old-Shop cleanup. Local only: a production build on 127.0.0.1:3403 against the local Supabase, stopped at the end; port 3000 untouched; no push, deploy or migration.

**In short:** the combined version is clean almost everywhere, and my earlier findings 1–6 are fixed (7 mostly). There is **one must-fix:** on tablets and laptops the card's size button shows "1500…" instead of "1500ML". The minor items are listed below. Two WebKit behaviours need a real iPhone to confirm. The Cart/Checkout loading-state changes are still to come, and the final run waits for them and the must-fix.

### What was run

| Run | What | Result |
|---|---|---|
| Full suite | All 10 sizes × Chromium and WebKit, both languages (every journey switches language midway), every extra scenario. 47 runs, 593 screens, 21 min | 3,218 product cards measured; 73 quantity bars tested by hand |
| Re-run after suite fixes | 844×390 and 1024×768 journeys, offline, reduced motion, both browsers. 10 runs, 111 screens | 600 cards; 15 of 15 hand tests clean |
| Size-button sweep ([tool](tools/probe-size-label.mjs)) | Every size × every per-row choice (29 combinations) × both languages × both browsers, exact width measure | The must-fix below |
| Recheck of findings 1–7 ([tool](tools/recheck-evidence.mjs)) | Each at the size, language and browser where it was first seen | 1–6 fixed, 7 mostly |

The final full run with the exact "…" measure did not complete. I stopped its first launch after 4 journeys because its measure rounded and raised false alarms ("Search products..." needed 118.4px in a box I read as 118px). The corrected relaunch ended when my session paused. As you asked, I have not run it again; it waits for the must-fix and the Cart/Checkout changes. Raw run folders are not committed. The grouped findings and run totals are in [`evidence-combined/findings-grouped.txt`](evidence-combined/findings-grouped.txt) and [`runs.json`](evidence-combined/runs.json).

**Local orders, all accounted for** ([`tools/orders-since.mjs`](tools/orders-since.mjs)). Today's work created **44 orders, JU-000119 to JU-000162**: 37 by "Journey Shopper" and 7 by "Offline Shopper", the suite's own shoppers. No other order appeared during these runs. (JU-000087–118 are the checkout worker's, from before. JU-000163 is another worker's, from port 3404.)

> **Correction (fixes round):** I first reported 43 orders. The relaunched final run had not ended: a terminal glitch showed nothing when I checked. It went on to place JU-000162 at 16:46 UTC, confirmed on screen by its 320px journey. After I stopped the server, its remaining steps failed harmlessly. I found it and stopped it at the start of the next round, together with its browsers. It also wrote 15 failure pictures, which Granular's automatic commit `97fbc57f` saved into `combined-final/`. They are removed in the fixes round.

| Orders | From | Confirmed on screen |
|---|---|---|
| JU-000119–129 | trials while adapting the suite | yes (each trial's own count matched) |
| JU-000130–151 | full suite | 22 of 22; none saved without Order Received |
| JU-000152–157 | re-run | 6 of 6 |
| JU-000158–161 | the stopped final run: one per journey that finished before I stopped it | that run's end-of-run count was cut short |
| JU-000162 | the relaunched final run (see the correction) | yes, by its 320px journey |

Each offline test made exactly one order after reconnecting.

### The new Shop and product card in the suite
The 60 "pending" checks now run for real, and more were added. In every journey:

- **Products per row:** every choice the screen offers (1–2 below 600px, 2–4 on tablets and 3–5 on laptops). Each one checks that the first row really shows that many cards and that the cards match the "1–12 of 48" range. Every card on the page is measured as the page is scrolled, and one card's quantity bar is used by hand. Then the default comes back, and the suite checks the owner's 12 per page on phones and tablets and 24 on laptops.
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
   - the size picker must be the Glide Select button;
   - the size button shows the whole size, measured exactly (added during this round; see the must-fix).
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

**1. The card's size button shows "1500…" instead of "1500ML" on tablets and laptops.**
This breaks the owner's card rule (one size button opening Glide Select must show the size) and DESIGN.md ("do not truncate important business information"). The pack size is what a shopper chooses by.

- **Steps:**
  1. Open Shop (`/shop` or `/sw/shop`) on a tablet or laptop, at the default products per row.
  2. Find a card with three sizes, which uses the size button instead of chips: for example Ozone Ocean Breeze or Ozone White Breeze.
  3. Read the button beside the price: it says **"1500…"**.
  Opening it shows "1500ML" in the list, but the closed button never does.
- **Sizes:** every tablet and laptop size: 768×1024, 820×1180, 1024×768, 1440×900, 1920×1080, and a landscape phone (844×390).

  | Products per row | Phones | Tablets and landscape phone | Laptops |
  |---|---|---|---|
  | 1 | fine | – | – |
  | 2 | fine | **cut** | – |
  | 3 | fine at the time, removed on 24 Dec | **cut (tablet default)** | **cut** |
  | 4 | – | fine | **cut (laptop default)** |
  | 5 | – | – | fine |

  Phones (320–430 wide) are never affected: their cards are narrower, so a smaller type size is used. In test WebKit at exactly 1024 wide, 4 and 5 per row are also cut, because that window gets the tablet layout (scrollbar note below).
- **Browsers and languages:** Chromium and WebKit, English and Kiswahili, identically.
- **How often:** every time, on every load, deterministically. The sweep found 7 of the 8 size buttons on the page cut at each affected setting, in both languages. The 8th opens on a different size whose label fits. Three separate measurements on different runs gave the same numbers.
- **Cause:**
  - Cards 210px and wider set the size text to 12px semi-bold Manrope with −0.025em letter spacing. In that type, "1500ML" is **42.19px** wide.
  - The size button is `flex: 0 1 68px`, with 6px padding on the left and 20px on the right (the chevron). That leaves exactly **42.00px** for the label.
  - The label has `text-overflow: ellipsis`, so the browser swaps the last 0.19px for "…".
  - The card review measured row alignment and 44px targets, but not whether this label fits. My first full run also missed it: its "…" check rounded to whole pixels. I caught it by looking at the pictures.
- **File:** `src/components/product/FamilyCard.module.css`: `.details .picker { flex: 0 1 68px; … }` and `.picker [role=combobox] { padding: 0 20px 0 6px; … }`, used at `@container (min-width: 210px)`, where `.details` sets `font-size: 12px`. Giving the button one or two more pixels, or a slightly tighter padding at that width, would fix it. It must then be rechecked for "size and price in one row" with the widest price. Not changed here: it is not the product page.
- **Real Safari, or only the test browser?** **Real Safari too, and Chrome, Edge and Android tablets.**
  - The label is drawn in Manrope, the site's own downloaded font, which both browsers load ([`probe-label-font.mjs`](tools/probe-label-font.mjs)). Its glyph widths are the same on every device, so the text width does not depend on the platform.
  - Both engines measure exactly the same 42.19px against 42.00px, and both visibly show "1500…". Even the fallback system font, used before Manrope loads, is wider (44.03px before the letter spacing).
  - The shortfall (0.19px) is about 12 times the smallest step a browser lays text out in (1/64px). Rounding differences on a Mac or iPad cannot close it.
  - iPads use these widths (768–1180) and so get the tablet default, 3 per row: cut.
- **Pictures:**
  - [laptop 1440, Chromium](evidence-combined/size-button-before-1440x900-en-chromium.jpg)
  - [same in WebKit](evidence-combined/size-button-before-1440x900-en-webkit.jpg)
  - [whole laptop page with two cut buttons](evidence-combined/escape-size-list-1440x900-en-chromium.jpg)
  - full sweep: [`size-button-sweep-chromium.json`](evidence-combined/size-button-sweep-chromium.json), [`size-button-sweep-webkit.json`](evidence-combined/size-button-sweep-webkit.json)

![The size button reads "1500…" on the default laptop Shop](evidence-combined/size-button-before-1440x900-en-chromium.jpg)

**The suite now catches this:**
- its "…" check measures a free copy of the text against the exact (fractional) box;
- a new card rule, "size button cuts the size", flags it on every card.

In the four journeys the corrected suite completed before I stopped it, both flagged this at 768 and 844×390. To verify a fix quickly, without a full run: `node docs/qa/REDESIGN-JOURNEY/tools/probe-size-label.mjs chromium sweep` (and `webkit sweep`), against a local build on 3403. Every row should read 0 cut.

### Minor (ranked)

None of these is on the product page, so none was changed here.

| # | Problem | Steps · sizes · language · browser | File | Picture |
|---|---|---|---|---|
| 1 | **Kiswahili delivery-notes hint is cut** ("Rangi ya geti, ghorofa, muda mzuri wa kupiga…": "simu" is lost). It needs 367px; the field has 258–328px. | Checkout → Delivery, look at "Maelezo Ya Usafirishaji". 320, 360, 390, 768, 820, 844×390 · SW only · Chromium and WebKit · every time | `src/lib/i18n/dictionaries/storefront-sw.ts:354` (`notesPlaceholder`); the field is in `src/views/CheckoutView.tsx`. A shorter hint, or the hint as help text under the field, would fix it. | [320 SW](evidence-combined/placeholder-cut-320x568-sw-chromium.jpg) · [390 SW](evidence-combined/placeholder-cut-390x844-sw-chromium.jpg) |
| 2 | **Order Received lists items without their brand:** "Multipurpose Detergent Lemon Fresh" where the cart said "Multix Multipurpose Detergent Lemon Fresh". With several brands of the same product type, a shopper cannot tell which they bought. Already like this in my earlier run (not listed then). | Place any order. Every size · both languages · both browsers | `src/components/checkout/OrderReceived.tsx` ("What You Ordered" uses the product name without the brand) | [390 SW](evidence-combined/order-received-no-brand-390x844-sw-chromium.jpg) |
| 3 | **Safari on a Mac: Escape does not close a card's size list.** Safari does not focus a button that is clicked, so the key never reaches it. | Laptop Shop, click a size button, press Escape: the list stays open. Chromium closes it. 1024, 1440, 1920 · EN and SW · WebKit · every time. Phones and tablets have no Escape key; recorded only as a warning there. | `src/components/ui/GlideSelect.tsx:251–255` (Escape is handled only by the trigger's own key handler). Listening on the open list or on the document while open would fix it. | [WebKit: still open](evidence-combined/escape-size-list-1440x900-en-webkit.jpg) · [Chromium: closed](evidence-combined/escape-size-list-1440x900-en-chromium.jpg) |
| 4 | **[Fixed in the fixes round above; the true cause was the page lock.]** **Header search opens and closes at once** for a window width just above 1024px with a classic scrollbar. Opening search locks the page, which hides the scrollbar. In WebKit the page then counts as 1024 wide instead of 1016, so the "phone/tablet" rule switches off. The search stops being a sheet and closes about 20ms after opening. | Click the search box on any page. WebKit at 1024×768 (in tests it measures 1016): 10 of 10 tries in EN and SW, and the journey's search step failed there in both runs. Chromium at the same width opens normally: it counts the scrollbar in both states. | `src/lib/a11y/scroll-lock.ts` (hides the scrollbar), `src/components/layout/useMobileNavigation.ts` and `Header.tsx` (`sheet = mobile && searchOpen`). Keeping `mobile` fixed while the search is open, or a stable scrollbar gutter while locked, would fix it. | [nothing opened](evidence-combined/search-did-not-open-1024x768-sw-webkit.jpg) · [`probe-search-1024.mjs`](tools/probe-search-1024.mjs) records the open, close and widths |
| 5 | **Small layout shift on laptop Home, Kiswahili only** (0.031–0.032, under the 0.1 limit; my earlier 1024 EN shift from the search form is gone). | Load `/sw` at 1024×768 (category links and text) or 1920×1080 (hero overlay text) · SW · Chromium measures it | `src/components/home/Showroom.tsx`, `src/views/showroom.css` | [`findings-grouped.txt`](evidence-combined/findings-grouped.txt) |
| 6 | **Laptop pages keep the old style** (earlier item 8, unchanged, out of scope then): navy "Track This Order" and laptop "Add To Cart"; laptop product and cart prices in Manrope 600–900 instead of Archivo 800. | 1024, 1440, 1920 · both languages · both browsers | `src/components/checkout/OrderReceived.tsx`, the cart view, the laptop product page | style inventory in [`runs.json`](evidence-combined/runs.json) |

**Real Safari or test browser, for the WebKit items:**
- **#3 is real Safari behaviour:** macOS Safari does not focus buttons on click. It matters to keyboard users with a mouse on a Mac.
- **#4 affects real Safari on a Mac** only when macOS is set to always show scroll bars (or a mouse is plugged in with the "automatic" setting), and only for a window 1024–1039px wide. iPhones and iPads use overlay scrollbars and are not affected.

**Test-platform notes, not site faults:**
- WebKit on Windows gives a 1024px window the tablet layout, because it counts the classic scrollbar. That is why the per-row choices there were 2–4.
- WebKit cancels the browser's own page change when the app's router takes over ("canceled by policy check"). The suite now confirms each tap by the address it reaches.
- The banner "PROOF DRAFT — Free delivery mxtrh21l" on laptops is test data another worker left in the shared local database. It is not site code.

### To check on a real iPhone

I could not tell from the test browser whether these happen on a real device.

**A. Occasionally a link tap leads nowhere in WebKit after the page has sat still.** This would be must-fix if it happens on a real iPhone.

| How | Result |
|---|---|
| Probe ([`probe-webkit-links.mjs`](tools/probe-webkit-links.mjs)), phone 390, page left still 3–6s, then a tap on a Home category tile or on Checkout in the cart | **6 of 60 taps never navigated** (waited 20s): two rounds of 3/12, then three rounds of 0/12 |
| Same, after 0.3–1s | 0 of 24 |
| Chromium | 0 of 12 |
| The suite (every WebKit link tap confirmed by its address, 30 WebKit runs) | 0 |

In a dead tap, the browser delivers a normal click, but the app's link handler never takes it, and WebKit does not follow the link either. A working tap arrives in 0.3s. Pressing Enter on the same link always worked.

It came and went with machine load, while other workers were running. So I lean towards a quirk of WebKit on Windows, but I cannot rule out the merged start-up and hydration work.

**On an iPhone:** open Home, wait 5 seconds, tap a category tile. Then in the Cart, wait 5 seconds, tap Checkout. Repeat each 10 times.

**B. [Fixed in the fixes round above.] After Next on Shop page 2 (phone, WebKit):**
- the page lands with the big page title half-hidden behind the header, showing as a faint "Bidhaa Zote";
- a blue focus box appears around the "13–24 of 48" row.

Chromium lands cleanly. It is cosmetic. Whether real Safari shows the focus box after a tap depends on its focus-visible rules, which this build may not match. File: `src/components/shop/paging/ShopPaging.tsx` (moves focus to the results row on landing).

Pictures: [WebKit](evidence-combined/shop-page-2-title-3s-390x844-sw-webkit.jpg) · [Chromium](evidence-combined/shop-page-2-390x844-en-chromium.jpg)

### Clean everywhere it was checked

**The new Shop:**
- every per-row choice shows that many cards in the first row (10 sizes, both browsers);
- the default page size is right: 12 on phones and tablets, 24 on laptops;
- products per page uses the Glide Select (never a native select) and shows exactly that many cards;
- Next moves the range on (13–24 or 25–48), shows new products and lands at them;
- the filter sheet (phones and tablets) and sidebar brands (laptops) narrow the results.

[Per-page list](evidence-combined/per-page-open-390x844-sw-webkit.jpg) · [filter sheet](evidence-combined/filter-sheet-390x844-sw-webkit.jpg) · [laptop, 5 per row](evidence-combined/shop-5-per-row-1440x900-en-chromium.jpg)

**The product card** (3,818 card appearances measured; apart from the must-fix, no failure on any card):
- the photo is never covered;
- size and price always sit in one row, side by side, inside the card;
- chips or the size button, never both; chips always fit;
- the quantity bar is full width, below the price, 44px, inside the card;
- cards in a row line up within 1px.

**Quantity bar by hand:** 81 valid tests, all clean. The full run's 7 failures were all at 844×390, where the suite tapped a bar hidden under the dock; after the fix the re-run gave 15 of 15. In every test:
- two taps on the same point gave 1 then 2;
- a new size started at 0;
- each size remembered its own quantity (checked against the saved cart);
- the card, bar, photo and the page below moved 0px in every sampled frame, through 0, 1, 2 and back to 0.

A sold-out size chosen on a card says "Sold Out" and its Add is disabled.

[List card at 1](evidence-combined/card-at-1-list-390x844-en-chromium.jpg) · [two across](evidence-combined/card-at-1-regular-390x844-en-chromium.jpg) · [former phone layout with three across](evidence-combined/card-at-1-compact-picker-390x844-en-chromium.jpg) · [sold out](evidence-combined/card-sold-out-size-390x844-en-chromium.jpg)

**Everywhere else:**
- one bottom bar; no sideways scroll; no "TSh"; no visible native select;
- no tap target under 44px; no old search in the header; no clipped text except the items above;
- the page behind every pop-up stays locked; Back closes the menu and zoom;
- refresh keeps the Shop page, the per-row choice, the cart and checkout details;
- the first-visit language pop-up works; reduced motion is respected; the keyboard reaches cards, the cart drawer and sizes;
- a full cart (16 lines) works at 320, 390 and 1440;
- each connection loss while ordering made exactly one order;
- no site console errors.

**My product page:** all of its screens were clean at every size, in both languages and both browsers, so nothing needed fixing there this time.

**Suite faults found and fixed while running** (all in `tests/qa/redesign-journey.mjs`):
- **The new Shop:** the per-page number was read twice ("2424"); the filter needed the new sheet and sidebar; the size test picked a family whose other sizes were sold out; the sold-out check needed to choose the sold-out size first.
- **Tap targets:** a card's photo and name are one target (same page, at most 6px apart).
- **Dropdowns:** the per-page button holds a number beside a chevron, so it is not meant to be centred; a Glide Select must be seen to close.
- **Bars and screens:** on a landscape phone the bar is brought clear of the dock before tapping.
- **Offline and paging:** the browser's own "connection lost" messages while offline are ignored, and the offline order is counted by its own shopper; page 2 is allowed to arrive before the suite leaves it.
- **Measurements:** link taps are confirmed by address; "…" is measured exactly.

### Checks (combined version)

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npx eslint src` | 0 errors, 0 warnings |
| `npm run i18n:check` | pass, 2,560 keys, English and Kiswahili in sync |
| `npx vitest run` | 1,939 / 1,939 in 180 files |
| `npm run build` (local Supabase) | pass, 228 pages |

My server on 3403 is stopped; 3000 was not touched. Nothing in `src` was changed in this round.

**Suite usage is as in Part B below.** Two additions:
- the summary tool also lists "info" lines (a card kind not on that screen, e.g. no chip cards at 320);
- the result totals now include cards measured, hand tests and any dead link taps.

**For the short rerun after the Cart/Checkout loading-state changes and the size-button fix:**
1. Run the size sweep (one command per browser).
2. Then run the full suite: `node tests/qa/redesign-journey.mjs --workers=4`, about 25 minutes.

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
