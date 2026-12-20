# Round 4 · Phone Browsing

The local setup branch at `46db2ab1` was the integrated baseline. I built it before editing and compared it with `ae7c87c3`. I used local Supabase at 127.0.0.1:54321, production builds and Chromium touch emulation. I dismissed the language prompt and kept the proof banner in the measurements. No database reset, push or deployment.

## Shop at 360 — Pass

Filter & Sort moved from y=278 to 212. Both first-row titles moved from y=580–620 to y=514–554, leaving 30 px above the dock. The two prices and plus controls align when scrolled into view. Below 390 px the basic Home / Shop trail is hidden because Home is also in the dock. Longer category trails remain. The heading, description and count remain visible.

The shared cards still shorten long product types. The scent is visible on both cards. The separate card work is outside this change.

## Short landscape — Pass

On the Multix listing at 844×390 the sticky area now ends at y=120 instead of 172. The removable chip and counted filter button share a row at y=71–115. The two cards below use horizontal layouts on short landscape phones. At the same 8 px gap below the toolbar, the first row now fits at y=128–282. Previously the cards ran from 180 to 747. Both plus controls are 44 px high. The shared card component and its stylesheet were left alone.

## Product photos — Pass

The full photo is still the zoom button. A magnifier and the existing Zoom Photo or Kuza Picha label make the action visible on phones. The landscape label has its own space beside the pack. Portrait tablet keeps its existing tap-to-zoom layout.

The 360 layout places the photo beside the product details. In the 750ML comparison the blue bottle spans 118 px vertically, up from 77 px. I measured the blue rows through the centre of the saved images, excluding the label. The 14 current 750ML catalogue photos are 800 px squares with white margins of at least 9% on each edge. Only this size and image geometry get the 1.16× crop. The original photo remains available in zoom. Check the margins again if replacement photography uses a tighter crop.

Both Multix Blue Fresh options retained their prices of TSh 41,200 and TSh 9,800. On 360 the last option moved up from 556.2 in EN and 536.2 in SW to 515 in both languages. The other tested sizes kept their clearance.

|Touch size|Bottom of options|Top of Add|Clearance|Sampled frames EN / SW|
|---|---:|---:|---:|---:|
|360×640|515|575 sticky|60|106 / 106|
|390×844|730.3|779 sticky|48.7|106 / 106|
|412×915|725.4|745.4 inline|20|106 / 106|
|844×390|293.2|325 sticky|31.8|106 / 105|
|768×1024|703|723 inline|20|106 / 105|
|390×844 reduced motion|730.3|779 sticky|48.7|102 / 103|

## Touch checks

In all 12 runs the removable chip stayed in the toolbar at 72 scroll positions and cleared the brand in one tap. I opened the 5LT page, tapped 750ML, checked the URL change, opened zoom and closed it. Zoom covered the bottom slot in every run. Across 1,263 animation frames there were zero simultaneous bottom bars and zero duplicate Add rows. Four scrolls per run alternated between y=1350 and the centred inline action, sampling for 430 ms after each.

A separate layout sweep inserted the built product sections for 93 multi-size pages per language into a browser at 360, 390, 412 and 844. All 744 combinations fit with no horizontal overflow. The lowest option edges were 539, 730.3, 753 and 293.2 px respectively. These were layout checks. Direct navigation and taps used Multix.

## Linked screenshots

|Size and language|Shop|Brand|5LT|750ML|
|---|---|---|---|---|
|Before 360 EN|[View](before-360-en-shop.jpg)|[View](before-360-en-brand.jpg)|[View](before-360-en-pdp.jpg)|[View](before-360-en-variant.jpg)|
|Before 360 SW|[View](before-360-sw-shop.jpg)|[View](before-360-sw-brand.jpg)|[View](before-360-sw-pdp.jpg)|[View](before-360-sw-variant.jpg)|
|Before 844 EN|[View](before-844-en-shop.jpg)|[View](before-844-en-brand.jpg)|[View](before-844-en-pdp.jpg)|[View](before-844-en-variant.jpg)|
|Before 844 SW|[View](before-844-sw-shop.jpg)|[View](before-844-sw-brand.jpg)|[View](before-844-sw-pdp.jpg)|[View](before-844-sw-variant.jpg)|
|360 EN|[View](360-en-shop.jpg)|[View](360-en-brand.jpg)|[View](360-en-pdp.jpg)|[View](360-en-variant.jpg)|
|360 SW|[View](360-sw-shop.jpg)|[View](360-sw-brand.jpg)|[View](360-sw-pdp.jpg)|[View](360-sw-variant.jpg)|
|390 EN|[View](390-en-shop.jpg)|[View](390-en-brand.jpg)|[View](390-en-pdp.jpg)|[View](390-en-variant.jpg)|
|390 SW|[View](390-sw-shop.jpg)|[View](390-sw-brand.jpg)|[View](390-sw-pdp.jpg)|[View](390-sw-variant.jpg)|
|412 EN|[View](412-en-shop.jpg)|[View](412-en-brand.jpg)|[View](412-en-pdp.jpg)|[View](412-en-variant.jpg)|
|412 SW|[View](412-sw-shop.jpg)|[View](412-sw-brand.jpg)|[View](412-sw-pdp.jpg)|[View](412-sw-variant.jpg)|
|844 EN|[View](844-en-shop.jpg)|[View](844-en-brand.jpg)|[View](844-en-pdp.jpg)|[View](844-en-variant.jpg)|
|844 SW|[View](844-sw-shop.jpg)|[View](844-sw-brand.jpg)|[View](844-sw-pdp.jpg)|[View](844-sw-variant.jpg)|
|768 EN|[View](768-en-shop.jpg)|[View](768-en-brand.jpg)|[View](768-en-pdp.jpg)|[View](768-en-variant.jpg)|
|768 SW|[View](768-sw-shop.jpg)|[View](768-sw-brand.jpg)|[View](768-sw-pdp.jpg)|[View](768-sw-variant.jpg)|
|390 reduced EN|[View](390-en-rm-shop.jpg)|[View](390-en-rm-brand.jpg)|[View](390-en-rm-pdp.jpg)|[View](390-en-rm-variant.jpg)|
|390 reduced SW|[View](390-sw-rm-shop.jpg)|[View](390-sw-rm-brand.jpg)|[View](390-sw-rm-pdp.jpg)|[View](390-sw-rm-variant.jpg)|

## Laptop comparison

**Pass after repeats.** I found no reproducible new differences across Home, Shop, product, open drawer, Checkout and Contact. The supplied runner tested 18 English cases at 1280, 1440 and 1920, plus two Swahili cases at 1440. A separate run tested all six English pages at 1024. [Full counts and controls](parity.json)

```text
node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 46db2ab1 3003 3097 .r4b/base
```

The first pass flagged differences. Here is how I checked them.

- All non-Home viewport comparisons matched, including settled captures. The 1280 Shop full-page difference of 2,005,076 pixels also occurred on the candidate's own repeat. The targeted full-page rerun matched exactly.
- Home has moving content. At 1280, 1440 and 1920 the full-page counts were 2,037, 1,386 and 728, all zero stable. Suppressing animations and transitions matched both full and viewport captures, including 1440 SW. At 1024 the runner counted eight residual pixels. With CSS animation suppressed the remaining motion was confined to rows 758–802. Reduced motion yielded zero full and viewport differences.
- The transitions-off control sometimes differed in the long Shop grid and drawer backdrop. As a separate check, I set both browser windows to the measured page height, waited 2.4 seconds and compared the full images twice, 900 ms apart. Shop and drawer matched on both builds and their own repeats at all four English widths. The same control matched for reduced-motion Home at 1024.
- Swahili Shop initially showed 6,122,364 different pixels in the full capture, with 539,087 left after the first repeat. The targeted rerun returned zero full and viewport differences. Its transitions-off capture still varied, but the fixed-height control and its repeats matched exactly.

## My before and after scores

These are my judgments of the three pages, not an independent site re-rating. I used the Round 3 criteria and gave each the same weight. Speed reflects local interactions. I did not simulate a slow network.

|Criterion|Shop|Category and brand|Product|
|---|---:|---:|---:|
|First impression|8 → 9|8 → 9|8 → 9|
|Hierarchy|9 → 9|9 → 9|9 → 9|
|Navigation and findability|9 → 9|9 → 9|8 → 9|
|Thumb reach|9 → 9|8 → 9|9 → 9|
|Readability|8 → 8|8 → 9|9 → 9|
|Product presentation|9 → 9|8 → 9|8 → 9|
|Purchase path|9 → 9|9 → 9|9 → 9|
|Feedback and delight|9 → 9|8 → 8|9 → 9|
|Consistency and polish|8 → 9|9 → 9|9 → 9|
|Perceived performance|8 → 8|8 → 8|9 → 9|
|**Mean**|**8.6 → 8.8**|**8.4 → 8.8**|**8.7 → 9.0**|

Seeing both scents together helps Shop, but the shortened product type still costs readability. Landscape browsing gains a complete row and a reachable brand control. I left feedback and speed unchanged. On product pages the larger bottle and visible zoom label make close inspection easier without losing the prices.

## Checks

All five passed. TypeScript and quiet ESLint reported no errors. English and Swahili matched across 906 keys. All 1,043 tests in 106 files passed and the production build completed. Existing warnings remain. All 64 linked JPEGs are below 150 KB. The largest is 77,455 bytes.
