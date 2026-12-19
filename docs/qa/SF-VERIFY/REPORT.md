# SF-VERIFY · Combined storefront

**28 PASS · 2 FAIL** across the 30 Owner items. Items 27 and 29 need attention. The 1440×1200 Surfex result determines item 27. Its smaller sizes remain **pending rework** and are excluded from the count.

Source was the Owner's read-only "Jojo Usafi User Website Audit — New.txt" in Documents/Skydive. The short excerpts below follow the original numbering. Tested the combined setup branch at a4856ff4bf4abbe67dcfc3af6fe2920f2edb5c17 with label-only commits c652cdc and 8db2112.

## Item 20 recheck · PASS

I reran the original Laundry Care, Kitchen and Washroom sequence in EN and SW at 390×844 and 1440×900 on combined commit 8f73a663e69ac87815c2071a2f8a587884ac3f14, including 46d93ae. A fresh npm run build and Next production server used local Docker on port 54321. Chromium ran at local speed without request delays. Server PID 70232 stopped after testing. The other 29 item results carry forward.

The loader and its animated copy reached opacity 1 while both labels reached 0. The spinner stayed within the clicked button. Full-opacity samples spanned 967–1,018 ms with normal fades and 988–1,016 ms with reduced motion and instantaneous swaps. No width change, stray sort indicator, stuck loader or console error occurred. The category URL changed in 34–62 ms for single clicks. No request outlasted the minimum interval, so the longer-request path remains unobserved.

Eight additional Laundry Care → Kitchen pairs were 150–169 ms apart. Only one category held a loader per frame. Kitchen won in the URL and selected button, then both labels returned. The [recheck results](item20-recheck.json) supersede the original fast-click failures in assertions.json. The [original trial](fast-en390x844.json) is retained for comparison.

Frame logs named recheck20-*.json record elapsed ms, selected index, loader indices, sort indicator count, outside indicator count, query and one array per tested button. Each array records width, label and loader opacity, their overlay equivalents and spinner containment. A null loader means it was absent. Times use the first and last consecutive fully opaque frames.

## Where the experience falls short

- **27 · Surfex.** With reduced motion and the section fully on screen, Expand Video shrank 1280×720 to 1425×120 in both languages. The stage itself collapsed from 1114.8 to 120 px. The video was playing at 1.44 s. Closing restored 1280×720. The Owner wants the enlarged video to cover the original section. Compare [before](repeat-en1440x1200r-before.jpg) and [after](repeat-en1440x1200r-after.jpg).
- **29 · Ordering progress.** At 1440×900, scrollY 7349, the line wrapper began at y=891.34 but the painted 2 px track began at 900.34. Progress was already 3.53%. At scrollY 7350 the first visible fraction had 3.93% progress. The wrapper starts 9 px above the painted track. Both languages showed the early start at 768, 1440×800 and 1440×900. At 390 the vertical track starts at the wrapper edge. All sizes reached 100% by the blue band.

## Browser checks

Every row covers English and Kiswahili. **B** covers 390×844 and 1440×900. **S** adds 768×1024 and 1440×800. **T** is 1440×1200 only. **M** means normal and system reduced motion. Unmarked rows use normal motion. Links give representative evidence. Matching files use en or sw, width×height and a trailing r for reduced motion.

| # | Owner's words (short) | What I tested | Evidence files | Result | Notes |
|---|---|---|---|---|---|
|1|Animate the dropdowns|B M · toggle twice|[shop-en390x844.json](shop-en390x844.json) [panels-sw1440x900.json](panels-sw1440x900.json) [film-en1440x900-accordion.jpg](film-en1440x900-accordion.jpg)|PASS|Product Details traversed intermediate heights and opacity. All five passed the isolated component check. Reduced motion jumped to endpoints.|
|2|Customers can type the quantity|B M · type, minus, plus|[shop-en390x844.json](shop-en390x844.json) [shop-sw1440x900.json](shop-sw1440x900.json)|PASS|1 → 3 → 2 → 3. Left button, numeric input, right button. Cart received 3.|
|3|Keep the background glow on hover|B M · compare card boxes and shadows|[shop-en1440x900-glow.jpg](shop-en1440x900-glow.jpg) [shop-sw390x844.json](shop-sw390x844.json)|PASS|Shadow changed. Vertical delta 0 px.|
|4|Reduce the space|B · brand to name|[shop-en390x844-pdp.jpg](shop-en390x844-pdp.jpg) [shop-sw1440x900.json](shop-sw1440x900.json)|PASS|2 px gap, previously a 12 px margin.|
|5|Align the bottom of the product image|B · frame and delivery card|[shop-en1440x900.json](shop-en1440x900.json) [shop-sw390x844-pdp.jpg](shop-sw390x844-pdp.jpg)|PASS|Side-by-side bottoms both y=966.25 in EN. Zero delta in SW. At 390 the image stacks above the details.|
|6|First letter of each word in labels|B plus 768 and 1920 · route scan|[final-en390x844.json](final-en390x844.json) [final-sw1440x900.json](final-sw1440x900.json) [all-en1440x900.json](all-en1440x900.json) [all-sw390x844.json](all-sw390x844.json)|PASS|Price & Size and Delivery & Payment present. Scope below.|
|7|A scrollbar briefly appears|B M · sample every opening frame|[film-en1440x900-search.jpg](film-en1440x900-search.jpg) [nav-sw390x844.json](nav-sw390x844.json)|PASS|337 mounted dropdown frames. Zero overflow and scrollbar gutters on scrollable descendants.|
|8|Keep the circular background visible|B M · rest, hover and cart|[nav-en390x844.json](nav-en390x844.json)|PASS|Menu #DBEAFE → #B7D6FF. Cart #0A1B3D.|
|9|Horizontal scrollbar … below the categories|B M · hover all six links|[nav-sw1440x900.json](nav-sw1440x900.json)|PASS|Zero horizontal overflow, overflow-x hidden.|
|10|Top left, beside the Close control|B · inspect drawer|[nav-en390x844-menu.jpg](nav-en390x844-menu.jpg) [nav-sw1440x900-menu.jpg](nav-sw1440x900-menu.jpg)|PASS|Brand mark and wordmark occupy the left side.|
|11|Capitalize … category titles|B · inspect each link|[nav-sw390x844.json](nav-sw390x844.json) [nav-en1440x900-menu.jpg](nav-en1440x900-menu.jpg)|PASS|All six rendered menu labels checked.|
|12|Highlight the language section|B · computed background|[nav-en390x844-menu.jpg](nav-en390x844-menu.jpg) [nav-en390x844.json](nav-en390x844.json)|PASS|Blue #234F94.|
|13|Category section a background color|B · computed background|[nav-sw390x844-menu.jpg](nav-sw390x844-menu.jpg)|PASS|Pale blue #EDF4FF.|
|14|Underline only the category words|B M · hover all links|[nav-en1440x900-menuhover.jpg](nav-en1440x900-menuhover.jpg) [nav-sw390x844.json](nav-sw390x844.json)|PASS|Transparent row, underlined text span, no extended rectangle.|
|15|Same forward animation repeats|B M · enter and leave|[film-en1440x900-menuIn.jpg](film-en1440x900-menuIn.jpg) [film-en1440x900-menuOut.jpg](film-en1440x900-menuOut.jpg) [nav-sw390x844.json](nav-sw390x844.json)|PASS|Both sweeps move right and up to approximately (+24, −24) SVG units. Static with reduced motion.|
|16|Keep the menu open|B M · switch both directions|[nav-en390x844-switched.jpg](nav-en390x844-switched.jpg) [nav-sw1440x900-switched.jpg](nav-sw1440x900-switched.jpg)|PASS|Destination locale loaded with menu expanded and category links visible.|
|17|Restore the previous scroll position|B M · open 16th card, Back|[shop-en390x844-before.jpg](shop-en390x844-before.jpg) [shop-en390x844-back.jpg](shop-en390x844-back.jpg) [shop-sw1440x900.json](shop-sw1440x900.json)|PASS|Returned to y=3057 at 390 and y=1705 at 1440. Card top unchanged.|
|18|Remove … animation from normal buttons|B plus 768 and 1920 · inspect star tracks|[final-en390x844.json](final-en390x844.json) [final-sw1440x900.json](final-sw1440x900.json)|PASS|Only the hero shopping CTA retains StarBorder.|
|19|Rectangular outline … when closing the cart|B M · empty and populated|[film-en1440x900-close.jpg](film-en1440x900-close.jpg) [cart-sw390x844.json](cart-sw390x844.json) [nav-en1440x900.json](nav-en1440x900.json)|PASS|No outline style or shadow on Close during exit.|
|20|For about a second, replace the label|B M · independent real-speed recheck of 46d93ae|[All trials](item20-recheck.json) [EN frames](recheck20-en1440x900.json) [SW phone](recheck20-sw390x844-full.jpg) [Reduced](recheck20-sw1440x900r.json)|PASS|12/12 normal clicks and 12/12 reduced clicks. Full opacity 967–1,018 ms. Width unchanged, labels restored and sort clear. Latest selection won 8/8 rapid switches.|
|21|Larger … links, not buttons|B M · inspect and hover breadcrumb|[shop-en1440x900.json](shop-en1440x900.json) [shop-sw390x844.json](shop-sw390x844.json)|PASS|15 px vs former 12 px. Real anchors, zero buttons. Slate to blue.|
|22|Replace the old Multix can|B · verify decoded asset and Git blob|[final-en1440x900-home.jpg](final-en1440x900-home.jpg) [nav-en390x844.json](nav-en390x844.json)|PASS|737 px source. Git blob e5c8052a0de492f54d2e87ca74beb8240201374d matches approved v5 cutout commit ee00b61.|
|23|Circular at rest … smoothly grow out|B M · all three cues, enter and leave|[edge-en1440x900.json](edge-en1440x900.json) [film-en1440x900-enter.jpg](film-en1440x900-enter.jpg) [film-en1440x900-leave.jpg](film-en1440x900-leave.jpg)|PASS|30/36 px exposed circle. Centres within 0.5 px. Localised text fades in. Both arrow sweeps move forward.|
|24|Better color scheme|S M · computed backgrounds|[scroll-en1440x900.json](scroll-en1440x900.json) [strip-sw390x844-cards.jpg](strip-sw390x844-cards.jpg)|PASS|Five colours including amber, lavender and rose.|
|25|Five cards … slides and tilts|S M · scroll through stops|[strip-en1440x900-cards.jpg](strip-en1440x900-cards.jpg) [scroll-sw768x1024.json](scroll-sw768x1024.json)|PASS|Five distinct decoded pictures. Active index 0 → 4 without swipes. Outgoing translation and Y rotation, incoming card settles. Reduced mode lists cards.|
|26|Keep it in place … pause briefly|S M · pin to release|[strip-en390x844-rail.jpg](strip-en390x844-rail.jpg) [scroll-sw1440x800.json](scroll-sw1440x800.json)|PASS|End reached after 500–1127 px horizontal travel. Still pinned after another 100 px, then released. No visible scrollbar. Reduced mode uses a horizontal row.|
|27|Expand … cover the whole section|T M · click, scrub, hold|[strip-en1440x1200-video.jpg](strip-en1440x1200-video.jpg) [video-sw1440x1200.json](video-sw1440x1200.json) [repeat-sw1440x1200r.json](repeat-sw1440x1200r.json)|FAIL|Normal mode 1329×748 → 1425×1122. Centred text near the end stayed pinned for at least 550 more scroll pixels. Reduced mode collapsed. Other sizes pending rework.|
|28|Remove this section|S M · section order and headings|[scroll-en390x844.json](scroll-en390x844.json) [scroll-sw1440x900.json](scroll-sw1440x900.json)|PASS|No Three Moments section in either language.|
|29|Delay the start until the progress line is visible|S M · track edge and closing band|[edge-en1440x900.json](edge-en1440x900.json) [edge-sw768x1024.json](edge-sw768x1024.json) [strip-en1440x900-line.jpg](strip-en1440x900-line.jpg)|FAIL|Progress starts before the horizontal track appears. Final step active by the band. Reduced mode has static steps.|
|30|Remove the text "No account or card details needed…"|S M · read ordering copy|[scroll-en1440x800.json](scroll-en1440x800.json) [scroll-sw390x844.json](scroll-sw390x844.json)|PASS|Removed in both languages.|

## Regressions

- The live local home order was Hero, Brands, Shop By Need, Featured, Surfex, Why Jojo, How Ordering Works and Closing. All five switches hid and restored their intended sections in both languages. Featured controlled both the shelf and video. [Switch results](switches.json) cover 44 isolated Chromium renders at 390 and 1440 using the real settings resolver and HomeView, the repository fixture catalogue and simplified child controls. No admin sign-in or settings save was attempted.
- No horizontal overflow at 390×844, 768×1024, 1440×900 or 1920×1080. No unexpected console or page errors. The deliberate missing-page test produced the expected HTTP 404 in each route log.
- Maximum observed homepage layout shift sum excluding recent input was 0.03054 rounded up. This was a browser PerformanceObserver sanity check, not a Lighthouse run.
- [Quantity and cart](shop-en1440x900.json) and [populated checkout](cart-sw390x844.json) passed. The cart was edited only in browser contexts. No order submission, reset, seed, hosted database, deployment or push.

## Label fixes

- c652cdc updated src/components/home/showroom-copy.ts and src/lib/i18n/label-case.test.ts. Both locales now guard all five card tuples, hero labels, section labels, card position, shopping paths and video labels.
- 8db2112 updated src/lib/i18n/dictionaries/en.ts, sw.ts and title-case-keys.json for count labels and the recovery heading. The guard covers both dictionaries.
- Rechecked home, shop, product, cart, checkout, tracking, contact and missing-page templates. Inspected the filled cart and checkout separately. Chromium also fetched and parsed all 95 linked product pages in each language at 390 and 1440. These additional checks covered server HTML, not 380 separate interactive sessions. Descriptive sentences, customer input, product data and placeholders were excluded.
- The local product_content read returned zero rows. Product Details was interactive on the production build. [Five-panel fixture](panels-en390x844-isolated.jpg) exercised the same ProductAccordion, dictionary titles and production CSS in a separate browser mount with sample bodies. This verifies animation without claiming live guidance data.

## Verification record

Both label checkpoints passed npx eslint src --quiet, npm run i18n:check (857 keys), npm test --silent (1,023 tests) and npm run build. The second npx tsc --noEmit initially caught a null check and key typing error in the temporary panel harness. After correcting that harness it passed. The first typecheck also passed. Fresh Next.js production servers ran sequentially on 127.0.0.1 port 3002 with the Docker API on 54321. Only owned PIDs 70944 and 70848 were stopped. Port 3002 refused connections afterward.

The first build supplied the interaction matrix. The second build supplied the final route and catalogue scans, repeat Surfex check, fast category trials, populated cart checks and filmstrips. [Assertions](assertions.json) contains the individual results. A false value identifies a failed measurement, not a separate audit item.

**Reading the evidence.** Film and strip JPEGs read left to right, then top to bottom. JSON frame pairs contain elapsed milliseconds and measured values. In fast trials the fields are button width, then label and indicator opacities for the original and overlay. Null means no indicator. Edge start rows give scrollY, wrapper top, painted track top, progress, section top and bottom, and whether the last step is upcoming. Repeat rows give scrollY, video readiness, playback time, then stage, video and toggle rectangles as x, y, width and height. All JPEGs are below 150,000 bytes.

Next, recheck item 29 after correction and item 27 after the responsive rework, including reduced motion at 1440×1200.
