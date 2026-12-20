# Round 4 mobile cards and cart

## What changed

**Shop and category.** The old heading fit its box but the type inside it lost words. At 360 px the baseline clipped 14 of 95 names. The phone layout now lets the type wrap to two lines and keeps the scent below it. The size stays above. Row heights follow the longer card in each pair. When a sold-out label or expanded stepper needs its own line, the neighbouring price moves up to match.

**Drawer.** On the original 360 × 640 screen the second price ended 44 px below the list in English and 62 px below it in Kiswahili. Both suggestions now fit above the pinned subtotal and checkout actions. The delivery note is shorter and the two links sit side by side. On short phones with two different cart items, use the labelled suggestion count to open both rows together.

**Cart.** The pinned bar shows the merchandise subtotal. The note explains that delivery is separate. A check mark, a highlighted count and an updated line price identify the affected item for 1.4 seconds. A status message announces the new quantity. Feedback uses no movement. The existing bottom-bar owner and 68 px reservation stay in place.

## My scores

These are my phone assessments using the Round 3 criteria. I used the independent review as the starting point and checked the baseline against the reported problems. These scores do not replace an independent rating. Each cell shows before → after. Each criterion has equal weight.

|Criterion|Shop|Category|Drawer|Cart|
|---|---|---|---|---|
|First impression|8 → 9|8 → 9|9 → 9|8 → 9|
|Hierarchy|9 → 9|9 → 9|9 → 9|9 → 9|
|Navigation and findability|9 → 9|9 → 9|9 → 9|9 → 9|
|Thumb reach|9 → 9|8 → 8|9 → 9|9 → 9|
|Readability|8 → 9|8 → 9|9 → 9|8 → 9|
|Product presentation|9 → 10|8 → 10|8 → 9|8 → 8|
|Purchase path|9 → 9|9 → 9|9 → 9|9 → 9|
|Feedback and delight|9 → 9|8 → 8|9 → 9|9 → 10|
|Consistency and polish|8 → 9|9 → 9|9 → 9|9 → 9|
|Perceived performance|8 → 8|8 → 8|9 → 9|9 → 9|
|**Mean**|**8.6 → 9.0**|**8.4 → 8.8**|**8.9 → 9.0**|**8.7 → 9.0**|

Full labels and aligned controls make comparisons easier. I still put Category below 9 because the sticky filters take up much of the landscape screen. On Cart the product photos remain small. Speed reflects local interaction without simulated network delays.

## Touch evidence

Chromium 153, touch emulation and device scale 1. Tested English and Kiswahili at 360 × 640, 390 × 844, 412 × 915, 844 × 390 and 768 × 1024. Repeated 390 × 844 with reduced motion. The tablet was a control because the assignment covers phones only.

- [360 Shop](360-en-shop.jpg) and [412 Category](412-sw-category.jpg). Loaded all four batches through the Shop page parameter. For each language and phone size I counted 95 unique product links, checked the inner type and size boxes, compared the visible split text to the full name and checked the height of the scent line. All 95 fit. Compared price and Add positions from each card bottom, including rows with a sold-out item.
- [Shelf](390-en-shelf.jpg), [related rail](360-en-related.jpg) and [search](360-sw-search.jpg). Checked shelf title overflow, related cards and a Laundry search. These checks cover the products shown on each surface. The full 95-product sweep was on Shop.
- [English drawer](360-en-drawer.jpg), [Kiswahili drawer](360-sw-drawer.jpg), [expanded suggestions](360-en-expanded.jpg) and [landscape](844-en-drawer.jpg). The last price cleared the list bottom by 62 px at 360 in both languages. Adding Lime Fresh changed the subtotal from TSh 41,200 to TSh 82,800. Opened the two-item disclosure and checked both prices and both Add buttons. Checkout stayed in place while the list scrolled.
- [Cart](390-en-cart.jpg) and [reduced motion](390-sw-rm-cart.jpg). Increased and decreased the first line of a four-item cart. Only that line showed a check. Its count stayed still. Scrolling to inline Checkout released the pinned bar.
- [Tablet control](768-sw-shop.jpg). All names fit. Four Shop rows still have different price heights beside sold-out items, as on the baseline. I did not change tablet styles.

Across 12,612 sampled browser frames, no two bottom bars were visible together. At 360 in both languages, keyboard Enter opened the suggestions, Tab reached a suggestion and Escape dismissed the drawer. Focus remained on the quantity button after Enter. The status text updated in each language. The targeted axe contrast check found no violations but returned an incomplete result, so this is not a full accessibility certification.

## Laptop comparison

**Zero reproducible new differences in 18 English cases and two additional Kiswahili cases.** The baseline was the main workspace's local setup revision `46db2ab1` immediately after the requested merge. There was no separate local main branch. I built that clean revision first and saved its build in a temporary local clone at that same revision. The final code was `1a060792`.

Ran `node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 46db2ab1 3001 32271 node_modules/r4base` by width with the runner's case filter. [Raw comparisons and repeat controls](parity.json) include full screenshots, viewport counts and repeat measurements.

First pass counts below are changed full-page pixels / pixels left after the runner's first repeat. PDP, Checkout and Contact each measured 0 / 0 at every requested width.

|Width|Home|Shop|Drawer|
|---|---|---|---|
|1280|1,587 / 0|1,139,825 / 0|1,188,794 / 0|
|1440|1,929 / 0|0 / 0|0 / 0|
|1920|1,822 / 1|0 / 0|0 / 0|
|1440 SW|1,492 / 2|0 / 0|Outside runner|

The raw runner flagged motion. Both Home residuals cleared in original-runner repeats. One 1440 Shop rerun retained 221,528 pixels, but the first pass and another rerun matched exactly. Grid and drawer captures also varied with transitions disabled. I ran a separate diagnostic with CSS motion suppressed from page load and repeated the transitions-off capture. These changes did not persist. The exact trigger for the intermittent grid capture remains uncertain. Separately, full-page Cart screenshots after increasing quantity matched twice at each of the three laptop widths.

## Checks and limits

All five checks passed on the final code. TypeScript and ESLint passed, both languages matched across 908 keys, all 1,043 tests passed and the production build generated 224 static pages with existing warnings.

Used local Supabase at 127.0.0.1:54321 and browser-local carts. Browser checks allowed only loopback GET requests. No authenticated checkout or order submission, push or deployment. Next, review the combined phone changes with the independent rater.
