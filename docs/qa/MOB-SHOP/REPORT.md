# Mobile shop review

Local Chromium, base `e802edf`. Each row covers both listed heights, English and Kiswahili, motion on and reduced. Scores use the mobile plan's deductions out of ten. Separate interaction samples are listed below.

## Device scores before → after

| Width × heights | Breadcrumbs | Title / intro | Filters | Brand / sort | Grid and cards | Cart | Results count | Loading / empty | Back / end |
|---|---|---|---|---|---|---|---|---|---|
| 320 × 568/458 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 6 → 10 | 9 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 360 × 640/530 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 9 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 375 × 667/557 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 9 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 390 × 844/734 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 412 × 915/805 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 430 × 932/822 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 844 × 390/280 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 768 × 1024/914 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |
| 820 × 1180/1070 | 9 → 10 | 10 → 10 | 9 → 10 | 10 → 10 | 8 → 10 | 7 → 10 | 9 → 10 | 10 / 9 → 10 / 10 | 10 → 10 |

## Findings and changes

- Breadcrumb links measured 36 px high. Result counts were 12 px.
- The category strip already scrolled, with 44 px buttons and stable loading widths. Extra space below the strip separated it from sort. The edge cue depended on support for scroll timelines. Sort and brand controls already fit.
- At 320 px seven of 95 cards clipped content. Brand and pack could not wrap. Small metadata and uneven card heights affected the grid. The first cart button and stepper targets measured 42 px high. At 390 px and above adding the first item increased row height by 36 px. The 120 px quantity control exceeded the 104 px content area at 320 px but stayed inside the card border.
- The empty panel spent 128 px on vertical padding alone, especially costly in landscape. No page-level horizontal overflow. The grid renders all results without pagination.

### Changes below 1024 px

- `src/views/ShopView.tsx` increases shop breadcrumb targets to at least 44 × 44 px, brings the introduction closer to the controls and makes the result count 14 px. The empty panel now has 28 px padding above and below.
- `src/components/shop/ShopControls.tsx` and `src/components/ui/FilterTabs.{css,tsx}` reduce gaps, let the chip wrap and supply edge fades where scroll timelines are unavailable. The existing sort list fits even the 280 px landscape viewport. Its 94 px scrolling window accommodates the four 44 px options.
- `src/components/product/ProductCard.tsx`, `ProductGrid.tsx` and the card section of `AddToCartControl.tsx` wrap pack information, keep product names at two or three lines and align card heights. The price sits above the cart action so expansion does not shift the row. At 320 px two 138 px cards each allow 120 px for the stepper. The existing product-page stock rule and translations supply a 14 px note on low-stock cards.
- No admin, homepage shelf container, detail-page picker, sort logic, scrolling or catalogue changes.

## Desktop comparison

Changed RGB pixels in full viewport screenshots, EN, reduced motion, desktop scale 1×. The serial comparison used the unchanged source archived from `e802edf` and the finished build, identical local data, Chromium with a single raster thread, loaded fonts and decoded visible images. No crops, masks or tolerance.

| Viewport | Default | Laundry | Multix | Lemon | Empty |
|---|---|---|---|---|---|
| 1280 × 800 | 0 | 0 | 0 | 0 | 0 |
| 1440 × 900 | 0 | 0 | 0 | 0 | 0 |
| 1920 × 1080 | 0 | 0 | 0 | 0 | 0 |

[Serial baseline](serial-before.json) · [Serial comparison and RGB hashes](serial-after.json) · [Original capture history](desktop.json)

The original concurrent run against screenshots taken before editing had 12 exact matches. Search at 1280 differed by 8 pixels and default and category at 1440 by 9 each. Search and default matched on recapture. Category varied even on repeated captures of the same build. The untouched source rebuilt for serial capture reproduced the same 9-pixel variation against the original category baseline and matched the finished build exactly. All original and serial comparisons are recorded. Use the `serial-` JPEG pairs for the controlled run.

## Evidence and verification

- [Before measurements](before.json) and [after measurements](after.json) cover 9 viewports × 2 heights × 2 languages × 2 motion settings. Playwright Chromium used mobile touch emulation at 3× on phones including landscape and 2× on tablets. The remembered language was set in browser storage. JPEGs use CSS resolution. No authenticated session, hosted database, orders or payments.
- All 72 final default grids had 95 equal-height cards, four low-stock notes, zero detected clipping, contained image styling, no page overflow and no height shift on add. Add and increment worked in all 72. The empty search also fit all 72. Shorter heights simulate visible browser bars.
- [Before](before-flow.json) and [after](after-flow.json) include 18 separate flows, one height per width in each language, EN reduced and SW normal. Each opened Multix, tapped the second filter, measured the busy state and restored label, opened sort by touch, chose name with End and Enter, reached the last card, opened a product and returned with Back. All 18 restored to within 0 px. Image requests were delayed 850 ms for these flows.
- [Touch samples](touch.json) cover 320, 390, 768 and 844 px. Swiping moved overflowing strips and changed the fades. All tabs fit at 844 px. Shared actions on six custom homepage shelf cards and three related product cards measured 44 px high without card overflow. The homepage uses its own markup.
- Screenshots use `before` or `after`, width, height, language and motion (0 normal, 1 reduced) followed by state. 0 is default, 1 laundry, 2 Multix, 3 lemon, 4 empty. Flow images omit the motion field. [320 before](before-320-568-sw-0-cart.jpg) · [320 after](after-320-568-sw-0-cart.jpg) · [Low stock](after-320-stock.jpg) · [Filter pending](after-320-458-sw-loading.jpg) · [Short landscape sort](after-844-280-sw-sort.jpg) · [Tablet empty](after-820-1180-sw-0-4.jpg).
- Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (851 keys), `npm test --silent`, `npm run build` and source diff whitespace checks.
- Scores are rubric judgments from geometry, screenshots and sampled interactions. Physical device safe areas, Safari fallback fades and touch smoothness on real hardware remain for the combined device review. No deployment.
