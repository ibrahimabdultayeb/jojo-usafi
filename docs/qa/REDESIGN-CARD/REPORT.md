# Product cards · 24 December 2026

## Published photos · 24 December follow-up

**At 390px the 750ML Multix bottle grew from about 64px to 98px tall.** The two-across cards still measure 234.75px on the phone. The old page centred a small white square because it didn't recognise the published filename. The new page measures the pack inside the square. The 5LT can and the bottle now share a base line, with room for the stock tag.

| Before · published files with the old code | After · same files and local stock |
|---|---|
| ![The shop with the smaller fallback](published/before-shop-en.png) | ![The centred packs fill the available space](published/after-shop-en.png) |

| More pictures at 390px | Before | After |
|---|---|---|
| Shop · Kiswahili | [Before](published/before-shop-sw.png) | [After](published/after-shop-sw.png) |
| List | [Before](published/before-list-en.png) | [After](published/after-list-en.png) |
| Home shelf | [Before](published/before-home-en.png) | [After](published/after-home-en.png) |
| Goes Well With | [Before](published/before-related-en.png) | [After](published/after-related-en.png) |
| Product page · English | [Before](published/before-detail-en.png) | [After](published/after-detail-en.png) |
| Product page · Kiswahili | [Before](published/before-detail-sw.png) | [After](published/after-detail-sw.png) |

These are local browser captures at 2×, with the exact public photos and paths. English uses Chromium and Kiswahili uses WebKit. The before pictures reproduce the live issue at the merged base `440c3a80`. Prices, ordering and inventory come from local data. The after pictures use the local production build. I checked both sets visually, including the tops of the caps, the handles, the bottoms and the clearance beside the tag.

### File identity and replacements

One public GET of [Shop](https://jojo-usafi.vercel.app/shop?per=48) listed 48 families and 95 sizes. I fetched each public WebP once, sequentially, into a temporary directory outside Git. The 50 smaller files measure 800 × 800 and the other 45 measure 1024 × 1024. No further hosted requests were needed. No keys, sign-in, hosted database access or hosted changes were involved.

All 95 eight-character codes matched the first eight hex digits of the file's SHA-256. **A different file is not guaranteed to get a different eight-character code.** Short prefixes can collide. The [current uploader](../../../src/lib/admin/media-actions.ts) hashes the contents to check for duplicates. Its [path builder](../../../src/lib/admin/media.ts) uses a 14-digit UTC timestamp and uploads disallow overwrite. The older catalogue importer uses a different, unversioned naming scheme.

- The [offline builder](../../../scripts/build-card-frames.mjs) verifies filenames and checksums, trims against white at threshold 8, then records the measured rectangle. Runtime matching requires the exact bucket path, SKU directory, lowercase SKU stem, eight-character code, extension and dimensions. The two original local path formats still work.
- 32 published measurements match local ones. The remaining 63 need just 18 extra rectangles. Minified JSON grew from 3,436 to 6,052 bytes, or **729 to 1,790 bytes gzipped**. These are data-only figures. No photo data, full URLs or full checksums are in that table.
- An unfamiliar name, changed code or changed dimensions gets a centred, uncropped photo using the full safe area. The tag keeps its own space above it. Uneven white margins inside an unknown image can only be corrected once measured. A same-path, same-dimension overwrite outside the uploader would be invisible to the browser.
- **Suggestion for future uploads.** On approval, measure the final encoded file on the server, validate its bounds, and store them with the immutable asset and full checksum. Return only the current file's measurements. Keep the fallback until the checks succeed. No upload or database changes were made.

### Image quality and transfer

For each density I scrolled through the same 12 products in a fresh 390 × 844 phone context with local Next image optimisation enabled. [The delivery check](delivery.mjs) compares decoded response widths with the rendered **whole file** width times screen density, capped by the original. Each run fetched 12 images. After the fix both engines chose the smallest sufficient candidate every time. The figures count image response bodies only. CDN results can vary.

| Engine | Screen | Before, bytes | After, bytes | Saved | New width |
|---|---:|---:|---:|---:|---:|
| Chromium · AVIF | 1× | 23,466 | 19,997 | 14.8% | 128px |
| Chromium · AVIF | 2× | 57,373 | 39,147 | 31.8% | 256px |
| Chromium · AVIF | 3× | 82,037 | 62,804 | 23.4% | 384px |
| WebKit · WebP | 1× | 37,920 | 23,032 | 39.3% | 128px |
| WebKit · WebP | 2× | 105,056 | 63,500 | 39.6% | 256px |
| WebKit · WebP | 3× | 152,898 | 115,456 | 24.5% | 384px |

The first two eager photos now get a larger size hint. The other ten used to request copies sized for a much wider box. Correcting those requests more than offsets the increase. See the per-product results for Chromium [before](published/before-chromium.json) and [after](published/after-chromium.json), and WebKit [before](published/before-webkit.json) and [after](published/after-webkit.json).

On the phone product page both engines returned 384px at 1× and 768px at 2× for the Multix 750ML and 5LT views. At 3× both received the full originals. The 750ML source has 800px available for a 365px slot, so it cannot supply a true 3× detail image. No request can recover detail beyond the original.

### Verification

The two regression cases in `b0ad6b32` returned an undefined frame on the old implementation for `EP01-A06/ep01-a06-primary-03388e45.webp` and `EP01-A02/ep01-a02-primary-718067d3.webp`. Both passed after the change. The tests also cover the full map and reject unknown versions, dimensions and paths.

- [Alignment](alignment.mjs) independently measured the copied originals. Each engine and language checked 2,710 distinct tracks covering every integer viewport from 320 through 1920px, including fractional rounding and 0–16px scrollbars. Each track used all 95 packs and six tag cases (none, sold out, 2, 4 or 99 left, best seller). **6,178,800 comparisons, maximum centre error 0.024px rounded up, minimum gap 1.447px.** These are conservative rectangles around the visible packs.
- With the fixture switched off, I confirmed that the local catalogue returned all 95 original `primary.webp` paths. The same track sweep in both languages and both engines passed another 6,178,800 comparisons. The worst centre error was below 0.024px and the closest tag was 1.18px away.
- Full rows at 20 widths through 3440px included size switches, local stock, quantity and long-price stress cases. Row heights, pack edges and text alignment passed. Moving the offsets into layout fixed a half-pixel WebKit rounding difference between sizes without relaxing the checks. List photos stay centred in their own left area. The real Shop controls passed all 72 combinations at 320, 390, 430, 768, 1024, 1440 and 1920px. Phone choices are one and two. The paging implementation is unchanged.
- Product-page checks used all 95 images at 320, 390, 430, 640, 768, 820, 844 landscape, 1023, 1024, 1440 and 1920px. They measured every slide on phones and tablets and opened each SKU directly on desktop. At 1023px, WebKit used to round a 475.5px gallery twice on the third slide. The new offset uses the gallery width directly. With motion enabled, switching by keyboard from EP20-A02 to EP20-A09 kept the pack within 0.016px in both engines. See [the three-size tablet gallery](published/after-tablet-1023.png).
- Home and Goes Well With use the shared card below 1024px. On desktop, Home uses its existing separate cutouts. I checked that layout and image loading through 1920px. The [desktop product photo](published/after-desktop-1440.png) keeps its padded size with a horizontal correction. [Desktop recommendations](published/after-related-1440.png) reserve the same badge clearance on every tile.
- I also substituted a timestamped name for the 5LT Multix size in a local browser response. Both browsers switched to the full centred fallback with no stale frame, zero file-centre error, a 1px gap to a test “99 left” tag and the same 234.75px card height.
- The [photo fixture](photo-fixture.mjs) serves only local originals and GETs from four public local catalogue views. Run the builder with `--published <product-media-directory> --check` to recheck the complete snapshot. Without a snapshot, `--check` checks local photos and retains the recorded public bounds. Keep the app at 127.0.0.1 port 3405 and point the app and checks to the fixture at port 3406. When changing sources, confirm the catalogue cache has refreshed and all 95 URLs use the intended origin. The checks reject a stale source. Run alignment with unoptimised originals in development. Use an optimised local build for [placements](placements.mjs) and delivery. Browser arguments are `chromium` and `webkit`, with optional `en` or `sw` for placements and a required `after` for the delivery comparison.
- Typecheck, ESLint on src, 2,560 translation keys, all 1,998 tests in 182 files and the production build passed. These were local Playwright checks and screenshots. No physical devices or authenticated sessions were used.

## Centred packs with stock tags

*Earlier review using the local photos, before the change to phone column choices.*

**At 390px, the sold-out 5LT pack was 28.52px to the right of centre.** The tag occupied a column and the pack sat in the middle of what remained. The [owner screenshot](../../design/mobile-redesign/review/owner-24dec-shop-not-centred.png) shows this in the phone Shop on the right.

| Before | After |
|---|---|
| ![At 390px tagged packs sit to the right](centering/before-390-regular-en.png) | ![At 390px the packs share a centre line](centering/after-390-regular-en.png) |

The pictures use the local catalogue in the development card review, with a sold-out bottle, low-stock packs and a regular 5LT pack grouped together. The local quantities differ from the owner's shop. The layout, stock values and pack sizes match within each pair.

### Three options

1. [Short tags alone](centering/short-only-320.png) left too little room for “Sold Out” beside the widest jerrycan at 320px.
2. [A strip above every photo](centering/strip-everywhere-390.png) kept the corner clear but made the 390px bottles unnecessarily small.
3. **Chosen** — [use the corner when it fits](centering/after-390-regular-en.png) and [reserve a slim strip when it doesn't](centering/after-320-regular-en.png). The small tag uses the existing “4 left” and “4 tu” translations. All cards of a given width and density use the same space, even without a tag. List cards keep the photo centred in their left column.

The change is shared by `FamilyCard.tsx` and `FamilyCard.module.css`. The existing measured frames already correct uneven margins. The most off-centre original would have been about 2.3px out at the largest photo height if centred by its file edges. No photo edits or changes to paging, names, prices, size controls, quantity bars or animations.

| More local comparisons | Before | After |
|---|---|---|
| 320px · two across · EN | [Before](centering/before-320-regular-en.png) | [After](centering/after-320-regular-en.png) |
| 390px · two across · SW | [Before](centering/before-390-regular-sw.png) | [After](centering/after-390-regular-sw.png) |
| 390px · list · EN | [Before](centering/before-390-list-en.png) | [After](centering/after-390-list-en.png) |
| 390px · list · SW | [Before](centering/before-390-list-sw.png) | [After](centering/after-390-list-sw.png) |
| 768px · four across · SW | [Before](centering/before-768-compact-sw.png) | [After](centering/after-768-compact-sw.png) |
| 1024px · five across · EN | [Before](centering/before-1024-compact-en.png) | [After](centering/after-1024-compact-en.png) |
| 1440px · four across · EN | [Before](centering/before-1440-regular-en.png) | [After](centering/after-1440-regular-en.png) |

I inspected all eight pairs. A separate pixel comparison found zero changes outside the photo regions. The two-across cards at 390px measured 232.25px in Chromium and 234.75px in WebKit with the mobile viewport. The list stayed 133px tall.

### Reproduction and regression checks

The setup branch fast-forwarded to `54e0a32b`. At `ffcb8c87`, with the old CSS still in place, `node docs/qa/REDESIGN-CARD/alignment.mjs chromium en 390` exited 1. The first real “Sold Out” example was EP02-B02, off centre by 28.5156px. Removing a tag also changed the photo height in a list. The shared card fix is `3395d577`. The additional width sweep and comparisons are in `d99a6782`.

[Alignment checks](alignment.mjs) read and trim the 95 local originals independently with the catalogue's white-background threshold of 8. They project each visible bounding box through the decoded image's actual position and scale. A tag must have positive separation from the entire bounding box, a stricter test than checking the irregular outline. Each pack's horizontal centre must be within 1 CSS pixel of the card centre or the list's left photo centre.

| Check in both languages | Chromium | WebKit |
|---|---:|---:|
| Full-card photo checks | 163,584 | 163,584 |
| Largest horizontal error, including width sweep | 0.008px | 0.264px |
| Smallest tag clearance, including width sweep | 1.190px | 0.949px |
| Largest edge error from the shared vertical fit in the sweep | 0.015px | 0.295px |

- **Full cards.** All 48 families and 95 selected sizes, English and Kiswahili, at 320, 359, 360, 375, 381, 382, 390, 430, 599, 600, 768, 820, 844, 1023, 1024, 1180, 1320, 1440, 1920 and 3440 CSS pixels. The test checks row heights, pack tops and bottoms, size changes, clipping, text, prices and controls. It includes the old phone three-column option still in this branch, tablet and laptop compact layouts, and extra list examples. Backend owns the phone option change.
- **Stock coverage.** In addition to actual local stock, the test temporarily exchanges just the tag in the browser. Each size gets no tag, sold out, low counts of 2, 4 and 99, and the best-seller case. The existing high-price and saved-quantity fixture runs separately. Nothing writes inventory.
- **Between screens.** Every integer viewport from 320 to 1920 maps to its possible column widths with 0–16px scrollbar space and fractional rounding in both directions. The browser reuses decoded images and tags in an isolated photo area at 3,076 distinct density and width combinations per language. That gives 1,753,320 comparisons per browser and language. These are container measurements, separate from the 20 full viewport runs.
- **Controls.** A local copy of `controls.mjs` with extra image measurements passed all 12 browser, language and density combinations at 390px. Keyboard, touch, size switching, quantities 0, 1 and 5, reduced motion and the existing 300ms spring were exercised. The image position and dimensions stayed fixed when quantity changed.

Run with local Supabase and the development app on `127.0.0.1:3405`. Use `node docs/qa/REDESIGN-CARD/alignment.mjs chromium` and the equivalent `webkit` command. For the width sweep alone, append `en --tracks` or `sw --tracks`. Full viewport and width results above include separate passes of those checks.

### Local build and storefront

| Shop at 390px | Home shelf at 390px | Goes Well With at 390px |
|---|---|---|
| ![Tagged and untagged 5LT packs](centering/shop-local-390.png) | ![Home shelf](centering/shelf-local-390.png) | ![Goes Well With](centering/related-local-390.png) |

On the local build of `d99a6782`, Playwright switched the actual Shop controls in both browsers and languages. All 80 first-row checks passed across 320, 390, 430, 768, 1024, 1440 and 1920px. The script also measured the first two shared cards on Home and Goes Well With at 390 and 768px. At 1440px these two sections use separate desktop components. I checked that their images loaded and the mobile cards were hidden. Those desktop components stayed unchanged.

An earlier Chromium pass reported a 1px difference in the price position at 3440px. The full rerun passed with the same 0.5px movement limit and unchanged price styling. WebKit initially interrupted a desktop image decode during a source change. Waiting for the selected source to load before decoding fixed the check. No pack or tag failures remained.

| Local gate on the shared card change | Result |
|---|---|
| `npm run typecheck` | Passed |
| `eslint src` | Passed |
| `npm run i18n:check` | 2,560 keys passed |
| `npm test -- --maxWorkers=2` | 1,984 tests passed across 181 files |
| `npm run build` | All 228 pages generated |

Vitest logged the Vite configuration warning and a Home mock link's non-boolean `prefetch` warning. Windows Playwright and local Supabase only. No physical device or authenticated checkout was tested. Port 3405 was stopped and 3000 kept its original process. No live-site requests, migration, push or deployment.

## Earlier card work · 23 December 2026

## Compact names and types

**Car Wash Shampoo now fits in full.** The three-column card stays 180px tall at 390px. The brand and long type share two lines within the existing 28px. Photos, prices, sizes and quantity bars kept their positions.

| Kiswahili Shop at 360px | Before | After |
|---|---|---|
| Simba and Bubbles | ![Clipped Car Wash Shampoo](name-fit/before-chromium-360-9.png) | ![Full Car Wash Shampoo](name-fit/after-chromium-360-9.png) |
| Krystal | [Clipped](name-fit/before-chromium-360-36.png) | [Window & Glass Cleaner](name-fit/after-chromium-360-36.png) |
| Zero Stain | [Clipped](name-fit/before-chromium-360-39.png) | [Acidic Tile & Grout Cleaner](name-fit/after-chromium-360-39.png) |

The other six essential types fit unchanged on Drainex, Soapy Soaker, Greez Off, Surfex, Zaptic and Lumira. Bubbles Limette & Aloevera now uses 28px instead of 30px. Pixel differences in 55 Shop screenshot pairs stayed within the name area.

| More comparisons | Before | After |
|---|---|---|
| WebKit 360px | [Simba](name-fit/before-webkit-360-9.png) | [Simba](name-fit/after-webkit-360-9.png) |
| WebKit 390px | [Zero Stain](name-fit/before-webkit-390-39.png) | [Zero Stain](name-fit/after-webkit-390-39.png) |
| Chromium 1024px, five across | [Zero Stain](name-fit/before-chromium-1024-40.png) | [Zero Stain](name-fit/after-chromium-1024-40.png) |

The old check skipped compact names and rounded heights. [alignment.mjs](alignment.mjs) now measures unclamped copies at the rendered width, checking fractional line widths, line limits and full heights. At `a2226e8c`, both `node docs/qa/REDESIGN-CARD/alignment.mjs chromium sw 360` and its WebKit equivalent exited 1 on the four cards above. Simba needed 96.92px in 94px.

After setup `f082589b`, fix `3ad0237f` passed in both browsers and languages across all 48 families, 95 sizes and every density at 320, 360, 375, 390, 430, 768, 820, 844 × 390, 1024, 1180, 1440 and 1920px. Local Playwright checks covered 35 Shop layouts, Home, Goes Well With and [search](name-fit/search-webkit.png). TypeScript, ESLint on src, 2,560 translation keys, 1,948 unit tests and the 228-page build passed. Local Supabase only.

## Size labels in Shop and related cards

**All seven affected families now show 1500ML in full.** At 12px, the label needs 42.1875 CSS pixels. The old button left 42px. The new one provides 46.1875px in the same card. It keeps the price at the right edge as the selected size changes.

| 820px, three across | Chromium, English |
|---|---|
| Before | ![Ozone cards showing 1500 followed by an ellipsis](size-fit/before-chromium-en-820.png) |
| After | ![Both Ozone cards showing the complete 1500ML label](size-fit/after-chromium-en-820.png) |

| Other Shop captures | Before | After |
|---|---|---|
| 1440px, four across, WebKit, Kiswahili | [Clipped](size-fit/before-webkit-sw-1440.png) | [Full label](size-fit/after-webkit-sw-1440.png) |
| 844 × 390, three across, WebKit, English | [Clipped](size-fit/before-webkit-en-844.png) | [Full label](size-fit/after-webkit-en-844.png) |
| 360px, three across, Chromium, English | [Original](size-fit/before-chromium-en-360.png) | [More room](size-fit/after-chromium-en-360.png) |
| 430px, three across, Chromium, Kiswahili | [Original](size-fit/before-chromium-sw-430.png) | [More room](size-fit/after-chromium-sw-430.png) |

These are screenshots of the local Shop with 48 families on one page. Visual inspection and a pixel comparison of all five pairs found changes only in the size controls. The prices, small TZS labels, card heights and quantity bars matched.

### How the check caught it

The previous whole-pixel comparison missed a 0.1875px overflow. WebKit can report the width of text after truncation. [alignment.mjs](alignment.mjs) now puts an unconstrained copy beside each label, measures its natural width with `getBoundingClientRect()` and compares it to the actual content box after padding and borders. Every picker must have at least 3px spare for **every** option at each price in its family. Both chips and single-size text must fit, and each chip must be fully inside its group.

Setup merged at `9eb3e171`. On the original CSS the regression test at `036eab83` exited 1 for `node docs/qa/REDESIGN-CARD/alignment.mjs chromium en 820` and `node docs/qa/REDESIGN-CARD/alignment.mjs webkit sw 1440`. The final batched check also failed on that CSS for seven families at two and three across on the tablet and three and four across on the laptop. Each failure reported 42.1875px needed and 42px available.

[FamilyCard.module.css](../../../src/components/product/FamilyCard.module.css) now lets Glide Select's hidden option labels size the button. They share a grid cell and include 4px of extra width, or 3px on the narrowest cards. The button cannot shrink when the price changes. Narrow cards use less space around the chevron. No shared Glide Select code, price styles or bar styles changed.

### Local verification at `cdd79d9f`

Both `node docs/qa/REDESIGN-CARD/alignment.mjs chromium` and `node docs/qa/REDESIGN-CARD/alignment.mjs webkit` passed in English and Kiswahili. The development review page used local stock and a separate existing TZS 888,888 fixture with quantity 99. The script changes actual selections once per pass and resizes those cards across each layout.

| Viewports in CSS pixels | Shop columns |
|---|---|
| 320 | 1, 2 |
| 360, 390, 430 | 1, 2, 3 |
| 768, 820, 844 × 390 | 2, 3, 4 |
| 1024, 1180, 1440, 1920 | 3, 4, 5 |

Each browser covered 40 layouts including eight extra review grids, two languages and two stock/price scenarios. Each grid covered 48 families and 95 distinct SKUs. That gives **15,200 size checks per browser**, with a minimum of 3px spare in the picker. No single-size or chip label overflowed. The largest within-row difference was 0.015625px in Chromium and 0.5px in WebKit. Size changes stayed within the 0.5px tolerance for control edges, price alignment, card height and bar geometry.

[Controls](controls.mjs) passed all 12 combinations of browser, language and card style, including keyboard selection, repeated taps, saved quantities and reduced motion. The motion capture used a temporary copy of the script with its output redirected to preserve the earlier sheet.

### Checks on the local production build

The Shop check used `/shop?per=48` and the actual density buttons. Both browsers and both languages covered all 32 width and column combinations above. Each combination showed the requested column count and all 95 SKUs. The check activated deferred cards, checked the labels against the catalogue, then compared the size, price and quantity bar geometry across selections. [Recorded measurements](size-fit/measurements.json) include the original failures and the smallest spare width in each layout.

| Placement | Picture and result |
|---|---|
| Home shelf | [Ozone at 820px](size-fit/placement-home.png) shows the full pack label. All six families and their 12 sizes were checked below 1024px. |
| Goes Well With | [Tashu at 820px](size-fit/choice-related.png) shows 1500ML after a keyboard selection. The White Breeze product page supplied two related families and four sizes. |
| Shop | [Ozone at 1440px](size-fit/choice-shop.png) shows the higher-priced 5LT pack after a keyboard selection. |
| Search | [Ozone at 390px](size-fit/placement-search.png) shows 1500ML in the result text. Desktop search shows the size in each product link. |
| Surfex | [The 390px row](size-fit/placement-surfex.png) shows 500ML. The buy row only appears below 1024px. |

These extra checks used temporary Playwright scripts. Home and Goes Well With use FamilyCard below 1024px and separate desktop layouts from 1024px. Search and Surfex have their own text and share the quantity control. The pictures in this table are Kiswahili captures from Chromium. In both engines and languages, pressing Enter, Home or End, then Enter to switch and switch back on Shop and Goes Well With preserved focus and gave identical measurements for the button, price right edge, card height and quantity bar.

The extra checks used the page's `sw-TZ` language tag and the canonical `/sw` route. Windows WebKit's desktop viewport showed a different density at the 360px boundary. The final storefront run used the project's WebKit mobile emulation and asserted the rendered column count. A fixed delay also sampled four columns during a change to five at 1920px. The repeat run waited for the requested count. On the WebKit shelf, measurements taken across viewport changes included horizontal scrolling. Rechecking both selections before resizing kept the comparison within the same viewport.

The local build generated all 228 pages. TypeScript (`tsc --noEmit`), `eslint src`, `node scripts/i18n-check.mjs` (2,560 keys), `vitest run --maxWorkers=2` (1,939 tests across 180 files) and `npm run build` passed. Vitest logged warnings about Vite configuration and a Home mock link's `prefetch` prop. Webpack noted two large cache strings.

Only the loopback app and local Supabase were used. These are Playwright checks on Windows. No physical device, authenticated workflow, migration, push or deployment was involved. Port 3405 was stopped and 3000 was left alone.

## Earlier card redesign

**At 390px the two-column card is about 68px shorter.** The pack has its own space. A single line pairs the size with the price. The blue quantity bar spans the inner width below it. Adding or removing an item keeps the row still.

![Before and after at 390px, including a saved quantity of two](before-after-390.png)

| Layout at 390px | Before | After | Height saved |
|---|---:|---:|---:|
| [Two across](final-regular.png) | [300px](original-regular.png) | 232.25px | 67.75px |
| [Three across](final-compact.png) | [189px](original-compact.png) | 180px | 9px |
| [One across](final-list.png) | [146px](original-list.png) | 133px | 13px |

These are the same Multix cards in Chromium on the local review page. The list keeps its photo on the left. All three layouts show the selected pack and quantity independently.

## Choosing the layout

![Three trials at 390px on the development page](layouts-390.png)

I chose **C with a blue outline on the selected chip**. Two short sizes stay visible and one tap away. A gave the unselected chip as much emphasis as the selected one. B needed an extra tap on wide cards and cut off 750ML in the narrow trial.

1. [First pass](round1-regular.png) put the bar below the price and removed the reserved area beneath the pack.
2. [Second pass](round2-compact.png) tightened the type, shortened the size control and balanced the spaces around the price.
3. [Third pass](round3-regular.png) kept the longest name intact and separated the size and quantity tap areas.
4. [Fourth pass](round4-compact.png) aligned the picker text across browsers. The final pass shortened the regular photo frame slightly for WebKit and gave long labels more space.

The choice of chips or Glide Select uses the available width and the whole family’s labels and prices. The control stays the same as each size is selected. Three sizes and long labels use the picker. The compact three-column phone view prioritises the name over the secondary type. The link keeps the full accessible name. Regular and list cards let the name wrap in full.

## Quantity and motion

![Opening across the top and closing below, sampled every 75ms](motion-390.png)

Each row reads from left to right at 0, 75, 150, 225 and 300ms. The top row opens and the bottom closes. These are Chromium screenshots taken by pausing the actual CSS transitions. On the 156px bar, the plus starts 78px from the left edge and settles at 134px. It returns to 78px at zero. The card stays 232.25px tall.

The 34px painted bar sits inside a 44px touch area. The plus and its button remain mounted. The plus slides with `cubic-bezier(0.34,1.45,0.64,1)` over 300ms while blue eases to a pale tint. After 100ms the bin and number ease in from the left over 200ms. At two, minus replaces the bin. At zero the contents fade out in 100ms and slide back in 160ms while the plus returns to centre. Reduced motion removes the transition.

[Controls check](controls.mjs) exercised English and Kiswahili in Chromium and WebKit. Five consecutive taps at the same centre point added five. Five taps on the left returned to zero. Both chips and the picker preserved the quantity for each size. Enter, Space, Home, End and Escape, focus restoration, disabled controls, accessible names, quantity text and live updates were checked through the DOM. No physical screen reader was used.

| At 360px | Two across | Three across | List |
|---|---|---|---|
| Kiswahili low stock and sold out | [Pictures](stock-regular.png) | [Pictures](stock-compact.png) | [Pictures](stock-list.png) |
| Development fixture at TZS 888,888 and quantity 99 | [Pictures](stress-regular.png) | [Pictures](stress-compact.png) | [Pictures](stress-list.png) |

## Catalogue coverage

[Alignment check](alignment.mjs) measured all 48 families in both languages at 320, 360, 390, 430, 768, 820, 1024, 1180, 1440 and 1920 CSS pixels. Each run included the available Shop column counts plus list examples, with both the local stock selection and the high-price fixture. Shop offers one or two across at 320px, adds three at 360px, offers two to four on tablets and three to five on laptops. A request for three at 320px uses two to preserve separate touch targets.

| Browser | Cards measured | Rows measured | Largest difference within a row |
|---|---:|---:|---:|
| Chromium | 6,912 | 2,912 | 0.016px |
| WebKit | 6,912 | 2,912 | 0.5px |

The test sampled card edges, name tops, the text baselines of size and amount, and bar tops. It checked 44px targets for overlap, price and size bounds, stock labels and the disabled sold-out state. The [pack check](sizes.mjs) selected every one of 95 SKUs in regular, compact and list cards in Chromium. Each card kept its height. A narrow list with 1500ML beside a six-digit amount needed less padding around the chevron.

The 13px name uses a 12px muted type. Most prices use 14–16px amounts and 9–10px TZS. Narrow cards use 11–12px amounts and tighter spacing where needed. The smallest cards prioritise space for a readable size and a separate 44px target. The 888,888 price and stock for quantity 99 come from a development-only fixture. They never enter the catalogue.

## In the local production build

The [storefront check](storefront.mjs) uses the Shop density buttons at all ten widths. The Shop screenshots show the first row in Chromium. Heights are CSS pixels, rounded in this table.

| Shop width | Cards per row | Height | Picture |
|---|---:|---:|---|
| 390 | 1 | 133 | [List](shop-390-1.png) |
| 390 | 2 | 232 | [Regular](shop-390-2.png) |
| 390 | 3 | 180 | [Compact](shop-390-3.png) |
| 1440 | 3 | 318 | [Three](shop-1440-3.png) |
| 1440 | 4 | 283 | [Four](shop-1440-4.png) |
| 1440 | 5 | 243 | [Five](shop-1440-5.png) |

At 390px, WebKit gives the grid 8px more usable width. The two-column card there measures 234.75px and the three-column card is 180px.

| The shared bar at quantity one | |
|---|---|
| Home shelf | ![Home shelf](use-home.png) |
| Goes Well With | ![Related products](use-related.png) |
| Search | ![Search result](use-search.png) |
| Surfex | ![Surfex row](use-surfex.png) |

These captures use the Kiswahili route at 390px. Catalogue names stay as entered. Home and related products retain their existing laptop layouts with a full-width quantity bar. Search and Surfex use a 120px bar next to or below the price.

## Verification and scope

The final Shop run passed 29 width and density combinations per browser and language, 116 in total. Home and Goes Well With passed at 390, 768 and 1440px. The mobile search and Surfex rows passed at 390 and 768px. Each tested bar opened and closed without moving. Screenshots show the design. The automated checks separately assert the measurements and interactions.

| Local check | Result |
|---|---|
| Typecheck | Passed |
| ESLint | 0 errors and 15 existing warnings outside the changed files |
| English and Kiswahili | 2,560 keys in sync |
| Unit tests | 1,927 passed in 179 files |
| Production build | Passed with 228 static pages generated. The development fixture returned 404. |

An early unit run saw the analytics test match the digits 712 in a randomly generated session ID. Both full reruns passed without changing that test. The Windows WebKit harness removes HTTP upgrade directives from loopback document responses so local assets can load. Site security headers are unchanged.

Work started from setup commit `413fa9fa`. All browser requests were restricted to the local app and local Supabase. The development and production servers ran in turn on 3405 and were stopped. Port 3000 was left alone. No physical devices, authenticated checkout, live storefront, push or deployment were involved.

For a repeat run, load `scripts/dev/Use-LocalSupabase.ps1` and serve the development app at `127.0.0.1:3405`. Run `alignment.mjs`, `sizes.mjs` and `controls.mjs` with Node. Run `storefront.mjs` against the local production build on the same port.

<details>
<summary>Earlier card review from before this redesign</summary>

[All three cards with quantities](quantity-controls.png) · [Before and after at 390px](compact-comparison.png) · [Stock states in Kiswahili](after-compact-360-sw.png)

Regular and list cards used to show a cart note after Add. All three now use the desktop quantity control. The blue plus stays under the thumb while the pill grows to the left. At one, a bin replaces minus. Removing the last item restores the plus. Each size remembers its own quantity. There is no extra cart note or pop-up.

## Motion

Each sheet shows three cards before opening, at 75, 170 and 300ms, then at 50 and 300ms while closing. English shows a regular stock item. Kiswahili shows low stock.

| Viewport | English | Kiswahili |
|---|---|---|
| 360px | [Frames](frames/stepper-360-en.png) | [Frames](frames/stepper-360-sw.png) |
| 390px | [Frames](frames/stepper-390-en.png) | [Frames](frames/stepper-390-sw.png) |
| 820px | [Frames](frames/stepper-820-en.png) | [Frames](frames/stepper-820-sw.png) |
| 1440px | [Frames](frames/stepper-1440-en.png) | [Frames](frames/stepper-1440-sw.png) |

The 300ms spring uses `cubic-bezier(0.34,1.45,0.64,1)`. The count and bin fade in after 100ms. On removal the count clears in 50ms, before the plus reaches it. The compact stock tag returns after 160ms. Reduced motion skips the spring. Only the card being operated animates.

The plus and minus each have a 44 × 44px target. The whole strip blocks taps through to the photo. Two and three column phone grids use the photo corner. The control fits beside the price on list cards from 316px wide and other tablet or laptop cards from 232px wide. Narrower cards use the photo.

## Grid

| Viewport | Columns | Compact card | Height ÷ width | Screenshots |
|---|---:|---:|---:|---|
| 320px | 2 | 140 × 218 | 1.56 | [Before](before-compact-320.png) · [After](after-compact-320.png) |
| 360px | 3 | 104 × 179 | 1.72 | [Before](before-compact-360.png) · [After](after-compact-360.png) |
| 390px | 3 | 114 × 192 | 1.68 | [Before](before-compact-390.png) · [After](after-compact-390.png) |
| 1440px | 5 | 184 × 263 | 1.43 | [Before](before-compact-1440.png) · [After](after-compact-1440.png) |

At 320px three columns would leave just 3px between the two targets for the quantity. The review grid uses two columns below 360px.

[Regular before](before-regular-390.png) · [Regular after](after-regular-390.png) · [List before](before-list-390.png) · [List after](after-list-390.png).

The first three rows at 390px save 231px. Compact names reserve two lines and use an ellipsis when necessary. The link retains the full name and size.

## Local checks

Merged setup through `0c58a227`. Code checkpoints `c3f8c251` and `e665a2cc`. Used `. ./scripts/dev/Use-LocalSupabase.ps1` and port 3402 with 48 real families and 95 sizes.

- `check.mjs` at 320, 360, 390, 430, 820, 1180 and 1440px, then `--touch` through 1180px. All three densities, EN and SW, defaults, low stock, sold out, mixed carts and stock limits. **14,976 measurements across 7,728 rows** including singletons. Maximum difference **0.029px** against 0.5px allowed across photos, pack bottoms, names, sizes, prices, buttons and card edges.
- `motion.mjs` captured 144 browser frames. One mounted pill, zero measured movement of cards, text or plus buttons during transitions and rapid taps. No bounce on saved-cart load or another card showing the same size. Adding from 98 reached 99 and disabled the plus.
- `interactions.mjs` passed keyboard focus, size changes, live-region text, stock limits, sold-out selection, reduced motion and all 95 product destinations without JavaScript in both languages.
- Typecheck, 2,547 translation keys, 1,824 unit tests, ESLint and the production build passed. All 17 lint warnings were outside the changed files. The Home test also logged a warning about `prefetch` on its mock link.
- Both local production requests to `/dev/family-card` (default and Kiswahili stock view) returned 404 with noindex and no card markup. Port 3402 stopped.

## Reuse

Home’s existing `AddToCartControl` inherits the pill. The development examples exercised that wrapper and standalone `CardStepper` controls for search and cart suggestions on one SKU. Search can pass its history callback as `onAdd`. Its current `QuickProduct` still uses its own button. Cart suggestions were tested as an example only. No FamilyCard placement on Shop or Home.

Local Chromium emulation only. No physical device, screen reader, authenticated checkout or analytics delivery check. No database writes, push or deployment.

</details>
