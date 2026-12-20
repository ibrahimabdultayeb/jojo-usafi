# Mobile storefront Round 2 · Bottom bars

The baseline is the local setup branch at `83792d725929b8e86418a731ba0f077a224e334c`, merged before edits. There was no local `main` ref. This is the integrated R1 code named in the handoff. No comparison used stale origin/main or 2abeebc.

Both production builds used local Supabase at `127.0.0.1:54321`. I ran `npx next start -p 3003 -H 127.0.0.1` because another listener held the wildcard address. Each server's build ID matched the local build. Browser checks used anonymous Chromium sessions with language preference set, real catalogue data, and browser-local cart state. No order submission, database reset or authenticated QA.

## What failed on R1

- At 360 and 390 the two Multix prices ended at y=757 and 799. The sticky bar started at 575 and 779. At 844×390 inline Add started at 723 without a fallback.
- In four scrolls per size, EN showed both bars in 30/106 sampled frames on each phone. The root still named the hidden dock after Shop scroll. Menu, search, zoom and cart all covered Add without a covered state.
- The Shop arrow crossed card controls in 14 of 53 positions at 360 and 13 of 53 at 390. The phone footer ended 56 px early.

## 1. Handoff — PASS

The dock releases its claim on scroll-down. Shop at y=2300 had no owner and a computed height of 0 px in EN and SW. A page bar wins over a returning dock. Add and the dock switch in one paint without an outgoing animation. The inline row must be at least 99% visible inside the header and bottom margins before Add gives way.

With [menu](390-menu.jpg), [search](390-search-toggle.jpg), [photo zoom](390-zoom.jpg) and [cart](390-cart.jpg), the root retained the reserved Add slot, set `data-bottom-bar-covered` and hid Add with CSS visibility. This explicit state is documented in `bottom-bar.ts`.

Normal-motion Chromium touch emulation. Four instant scrolls alternating between y=1350 and the inline row centered, sampling rendered rectangles and visibility every animation frame for 430 ms per scroll. Both surfaces were observed individually in each run.

|Phone|Language|Frames|Both visible|Owner mismatches|
|---|---|---:|---:|---:|
|360×640|EN|105|0|0|
|360×640|SW|105|0|0|
|390×844|EN|106|0|0|
|390×844|SW|106|0|0|

## 2. Sizes and prices — PASS

Multix Blue Fresh 5LT retained TSh 41,200 and 750ML retained TSh 9,800. Both price labels fit with no horizontal overflow. Measurements in CSS pixels from the top of the viewport.

|Touch viewport|PDP evidence|Lowest option edge EN / SW|First-screen action|
|---|---|---:|---|
|360×640|[EN](360-en-pdp.jpg) · [SW](360-sw-pdp.jpg)|556.2 / 536.2|Sticky at 575|
|390×844|[EN](390-en-pdp.jpg) · [SW](390-sw-pdp.jpg)|730.3 / 730.3|Sticky at 779|
|412×915|[EN](412-en-pdp.jpg) · [SW](412-sw-pdp.jpg)|725.4 / 725.4|Inline at 745.4|
|844×390|[EN](844-en-pdp.jpg) · [SW](844-sw-pdp.jpg)|703 / 703|Sticky at 325|
|768×1024|[EN](768-en-pdp.jpg) · [SW](768-sw-pdp.jpg)|703 / 703|Inline at 723|

Additional layout test using the built SW information sections from all 93 multi-size pages in the same browser shell. All 186 width/product combinations fit above the bar without horizontal overflow. Direct page loads confirmed the [lowest 360 option](360-sw-chap-chap-dishwashing-liquid-lime-fresh-5lt.jpg) at 560.2, the [longest title](390-sw-ozone-liquid-laundry-detergent-ocean-breeze-1500ml.jpg) at 730.3 on 390, and [three sizes](360-sw-zaptic-antiseptic-100ml.jpg) at 508.6 on 360.

## 3. Short landscape — PASS

At 844×390 the 152×48 button began at y=334. Tapping it changed the cart to one item in both languages. On the portrait tablet the inline row was visible with no fixed bar.

## 4. Shop — PASS

The 44×44 return button now sits at the start of the sticky toolbar. At [360](360-shop.jpg) and [390](390-shop.jpg), 53 offsets each from 1900 through 3200 in 25 px steps gave 106 hittable targets and zero intersections with card controls. Enter returned to y=0 at both widths with reduced motion. The toolbar ended at y=112 and the arrow at 108 in both languages at 390.

## 5. Homepage end — PASS

The dark footer contains the reserve so hiding the dock cannot shorten the page and trigger a false upward scroll. At the end of all ten Home runs the slot was empty, height 0 px, and the footer ended within 0.5 px of the viewport edge. The last phone pixel sampled was #071530.

|Home|EN / SW|Footer EN / SW|Shop By Need clearance in both languages|
|---|---|---|---|
|360|[EN](360-en-home.jpg) · [SW](360-sw-home.jpg)|[EN](360-en-end.jpg) · [SW](360-sw-end.jpg)|[8 px](360-en-need.jpg)|
|390|[EN](390-en-home.jpg) · [SW](390-sw-home.jpg)|[EN](390-en-end.jpg) · [SW](390-sw-end.jpg)|[16.9 px](390-en-need.jpg)|
|412|[EN](412-en-home.jpg) · [SW](412-sw-home.jpg)|[EN](412-en-end.jpg) · [SW](412-sw-end.jpg)|[18.1 px](412-en-need.jpg)|
|844|[EN](844-en-home.jpg) · [SW](844-sw-home.jpg)|[EN](844-en-end.jpg) · [SW](844-sw-end.jpg)|No dock|
|768|[EN](768-en-home.jpg) · [SW](768-sw-home.jpg)|[EN](768-en-end.jpg) · [SW](768-sw-end.jpg)|No dock|

## EN laptop parity

The comparison used native-size lossless Chromium screenshots with reduced motion and screenshot animations disabled. Counts are different RGB pixels at zero tolerance before JPG compression. The table uses the last paired captures, including the cached Shop and drawer run. A cell links the viewport first and the full page second. The drawer was over Shop with one real product in the browser cart, retained for Checkout and Contact.

|Viewport|Home|Shop|PDP|Drawer|Checkout|Contact|
|---|---|---|---|---|---|---|
|1280×800|[0](1280-home-view.jpg) / [0](1280-home-full.jpg)|[0](1280-shop-view-cache.jpg) / [0](1280-shop-full-cache.jpg)|[0](1280-pdp-view.jpg) / [0](1280-pdp-full.jpg)|[0](1280-drawer-view-cache.jpg) / [1,720,483](1280-drawer-full-cache.jpg)|[0](1280-checkout-view.jpg) / [0](1280-checkout-full.jpg)|[0](1280-contact-view.jpg) / [0](1280-contact-full.jpg)|
|1440×900|[0](1440-home-view.jpg) / [0](1440-home-full.jpg)|[0](1440-shop-view-cache.jpg) / [0](1440-shop-full-cache.jpg)|[0](1440-pdp-view.jpg) / [0](1440-pdp-full.jpg)|[0](1440-drawer-view-cache.jpg) / [0](1440-drawer-full-cache.jpg)|[0](1440-checkout-view.jpg) / [0](1440-checkout-full.jpg)|[0](1440-contact-view.jpg) / [0](1440-contact-full.jpg)|
|1920×1080|[0](1920-home-view.jpg) / [0](1920-home-full.jpg)|[0](1920-shop-view-cache.jpg) / [0](1920-shop-full-cache.jpg)|[0](1920-pdp-view.jpg) / [0](1920-pdp-full.jpg)|[0](1920-drawer-view-cache.jpg) / [0](1920-drawer-full-cache.jpg)|[0](1920-checkout-view.jpg) / [0](1920-checkout-full.jpg)|[0](1920-contact-view.jpg) / [0](1920-contact-full.jpg)|


### Repeated full-page captures

The first run differed on three full pages (Shop 1280, 2,704,062 pixels, drawer 1280, 1,671,181 pixels, drawer 1920, 66,102 pixels). Repeats of the same build changed offscreen product photos, with some captures showing empty card backgrounds. No viewport capture differed.

I rebuilt the exact R1 source and the changed source, requested eager loading and scrolled through every Shop row on both before returning to y=0. The Shop DOM reported 97 images, none missing or pending. The following are full-page differences against that R1 control. Column order within each group is 1280 / 1440 / 1920. No pixels were masked, discounted or subtracted.

|Capture method|Shop|Open drawer|
|---|---|---|
|Scrolled, parallel widths|0 / 3,542,491 / 0|0 / 0 / 3,626,870|
|Serial widths with extra render|2,654,760 / 257,507 / 8|0 / 0 / 0|
|Synchronous decode before opening drawer|0 / 0 / 0|0 / 3,156,375 / 0|
|Decode before each screenshot|0 / 0 / 0|0 / [3,220,687](1440-drawer-full-settled.jpg) / 0|
|Warm browser cache and decode before each shot|0 / 0 / 0|[1,720,483](1280-drawer-full-cache.jpg) / 0 / 0|

**Strict laptop gate remains open.** All 18 viewport pairs matched. The final set matched 17 of 18 full pages. The 1280 drawer difference starts at y=5673, below the 800 px viewport. All 18 full pages matched at least once, including the [1280 drawer matching repeat](1280-drawer-full.jpg) against [R1](1280-drawer-full-r1.jpg). The repeat evidence does not establish a consistent laptop layout change. It also does not establish a repeatable zero-difference run. The separate laptop investigation should include offscreen image rendering. Default-motion laptop animation timing was not assessed here.

## Code checks

Source commit `96a4f765`. All five passed with local configuration.

|Command|Result|
|---|---|
|`npx tsc --noEmit`|Pass|
|`npx eslint src --quiet`|Pass|
|`npm run i18n:check`|Pass, 899 keys|
|`npm test --silent`|Pass, 1,039 tests across 105 files including two new ownership tests|
|`npm run build`|Pass, 224 pages generated. Existing lint warnings remain.|

The first concurrent typecheck encountered missing generated Next files. A separate run passed. Screenshots and browser measurements are emulation evidence. No physical-device testing, live authenticated checkout, independent re-rating, push or deployment. Next step is the independent mobile re-rating.
