# Shop review · 24 December 2026

## Phone layouts

**Shop opens with two products per row on phones.** Shoppers can switch to a list. A saved phone choice of three now resolves to two in the first HTML response. The other saved choices stay independent. With a saved 3/4/5, choosing the list and reloading gave 1/4/5.

| English · 390px, default | Kiswahili · 430px, list with keyboard focus |
| --- | --- |
| ![Two columns and the second button selected](phone24-en-grid.jpg) | ![List with the first button selected](phone24-sw-list.jpg) |

[320px in Kiswahili](phone24-sw-320.jpg) · [Keyboard focus at 390px](phone24-en-list.jpg) · [Last page at 360px](phone24-en-last.jpg) · [Kitchen filter](phone24-sw-filter.jpg)

**Landscape follows the existing width rules.** A 568×320 phone still has two buttons. At 844×390 the tablet controls fit on one line, offering 2/3/4 with three selected by default. At 1024 CSS pixels laptops offer 3/4/5. Windows WebKit with a classic scrollbar had 1016 CSS pixels in a 1024px window and showed tablet choices. Touch WebKit at 1024px showed laptop choices.

![Kiswahili tablet layout on a landscape phone](phone24-sw-landscape.jpg)

### What changed and what passed

- Removed the extra narrow-phone control, the phone-only three-column fallback and the compact phone branch. The labels use shared English and Kiswahili templates. Compact cards still need the short low-stock label on tablets and laptops. No FamilyCard files or mockups changed.
- [38 local browser runs](phone-layouts.json) covered Chromium and WebKit, both languages, 320, 360, 390, 430, 768, 820, 844×390, 1024 and 1440px, plus touch WebKit at 1024. With an old saved three and `?rows=3`, all 496 sampled phone frames before and during start-up showed two columns, two buttons and the second selected. The picker never moved or showed a blank segment. Targets measured 44×44px. The highlight glided 44px in each direction over 380ms and settled exactly on centre. Checked Tab, Enter, Space, button names and pressed states. No spoken screen-reader session.
- Switching, Next, product detail and Back, rotation, last page, filtering, single and empty results passed. Back restored the same products and scroll position. The last phone page showed 37–48 in six pairs. Kitchen showed nine products in five rows. With JavaScript disabled, the picker stayed hidden and paging, filter links and product visits worked. The [Shop journey](journey.mjs) reached 48 product groups and 95 product links per language and passed sorting and offline retry. No browser errors in the 38 runs.
- On a 390→768px resize with the height unchanged, WebKit sometimes sent the resize before the new layout was ready. Shop now listens for the layout change too. The product stayed centred in 10/10 repeats after the fix, up from 2/10. On page two, the same product also stayed visible through 390↔768px and 768↔1024px round trips with automatic page sizing.
- [Grid checks](grid.mjs) passed 142 cases across 15 widths, 686 rows and 2,046 card appearances. Typecheck, ESLint on `src`, translation checks (2,560 keys), Vitest (1,988 tests) and the production build passed. Local Supabase only. The wider journey script was updated and syntax-checked. Browser runs covered Shop and product visits.

## Merged Shop and product cards · 23 December 2026

**The median Add became available 0.30 s sooner in English and 0.66 s sooner in Kiswahili.** Both met the 4.90 s readiness target. Blocking did not consistently fall. English increased by 146 ms and Kiswahili fell by 33 ms. The ranges overlap. Other Node processes were active and the machine load varied. The 7.111 s Kiswahili visit is included.

| Build | KiB | Add enabled, s | Cart saved, s | Blocking, ms |
| --- | ---: | ---: | ---: | ---: |
| Main EN | 751 | 5.019 (4.728–5.508) | 5.306 (4.946–5.852) | 725 (512–1279) |
| Merged EN | 623 | 4.716 (4.033–4.996) | 5.056 (4.281–5.372) | 871 (585–1413) |
| Main SW | 752 | 5.528 (4.976–6.290) | 5.844 (5.224–6.657) | 1047 (439–1257) |
| Merged SW | 624 | 4.864 (4.234–7.111) | 5.219 (4.451–7.679) | 1014 (822–1849) |

Medians with minimum–maximum. [Main 0c9d48aa](setup-full-runs.json) and [combined 8565470c](combined-runs.json) used separate production builds, six cold visits per language per build. The [phone profile](profile.mjs) alternates EN/SW at 360×640, DPR 2, 4× CPU slowdown, 150 ms latency and 200,000/94,000 B/s down/up, starting with EP20-A09 in the cart. Times start at navigation. Each run tapped the first enabled Add and verified exactly one additional item in storage. Blocking sums the time beyond 50 ms in each long task starting before Add was enabled.

[Main trace](setup-full-en-network.json) · [English](combined-en-network.json) · [Kiswahili](combined-sw-network.json). Transfer fell **128 KiB per visit**. Product photos went from 293.85 to 160.77 KiB in English. Script rose about 2 KiB and CSS about 4 KiB. No product pages were prefetched. Card activation caused no movement. Small initial page shifts remained around the header and text as fonts settled (median CLS 0.00170 EN and 0.00182 SW).

### Which card work stayed

Shop uses **one observer**. It prioritises the first row and activates photos and size pickers within 144px of the screen or on focus or pointer entry. The shorter card puts six of twelve photos within reach on the test phone. Every Add bar stays in the HTML from the start, including far down the page. The filter sheet loads its choices on intent and small screens get category links while the draggable tabs load.

Setup’s `ProductGrid` uses independent React boundaries. Shop calls `FamilyCard` directly. In a separate trial I applied the same boundaries to Shop beyond the priority row, with no observer. Median blocking was 811 ms EN and 740 ms SW, versus 485 ms and 373 ms with the observer. The trial loaded twelve original photos. I kept the observer alone in Shop and left ProductGrid unchanged. [Boundaries](merged-react-runs.json) · [Observer](merged-shop-runs.json) · [Initial setup](merged-main-runs.json). The two initial archive builds emitted a smaller shared stylesheet. The main comparison above uses fresh builds with the documentation sources available to both CSS builds.

**Integration fixes** · Kept main’s chips, Glide Select, full-width bar, visible product binding, queued taps, server snapshot, no-script links and storefront dictionaries. The newly mounted bin and count had skipped the first entrance. CSS now supplies the existing closed state on first Add. The original 100 ms delay, 200 ms entrance, 300 ms plus glide and reduced motion passed. Shop now holds the reading position until the replacement page arrives. This fixed a 520 ms delayed turn from 24 products to 12. No resized photos were applied.

[Production motion frames](quantity-motion.png) · The top row opens and the bottom closes. Frames are 75 ms apart.

![First Add and removal on the merged Shop](quantity-motion.png)

### Verification

- [Shop grid](measurements.json) · 148 checks in both languages at 15 widths, including each density, last page, single result, sold out, low stock and saved cart. Activation moved cards and bars **0px**. Worst spread within a row was **0.029px** across 710 rows. [Kitchen and chips](en-filtered.jpg) · [Three columns and pickers](en-360-last.jpg) · [Laptop](en-1440-density.jpg)
- [Early input](../REDESIGN-STARTUP/early-input.mjs) · 24/24 in Chromium and WebKit, both languages, empty and 20-line carts. [Lower-row taps](early-row.mjs) · 4/4. Two busy taps on the same far-down bar saved two of the correct size without replacing that button.
- [Card checks](../REDESIGN-CARD/REPORT.md) · 6,912 cards per browser in the local development fixture. Worst alignment difference 0.016px Chromium and 0.5px WebKit. All 95 packs in each of three layouts passed in Chromium. Control tests passed 12/12, including keyboard and reduced motion. The development checks preceded the last setup merge. The final production build passed all 116 Shop combinations, including the updated Kiswahili low-stock wording. Temporary test copies used port 3404.
- [Shop journey](journey.mjs) · 48 families, 95 size destinations and photos available per language without JavaScript. [Response checks](payload.json) · 12/12. Paging, category, sort, brand, Kitchen, retry, Back (7/7), panel and language tests (20/20), scroll lock (4/4), rotation (28/28) and both delayed rotations passed. The rotation check observes the rendered Shop grid and sticky button while the page size changes. It still checks the same product, scroll position and draft.
- Typecheck, ESLint on `src`, 2,560 translation keys, 1,940 Vitest tests and the production build passed. All tests used local Supabase, isolated browser carts and loopback. Port 3404 stopped. No push, deployment, storage changes or migration.

<details>
<summary>Earlier Shop speed and redesign checks</summary>

## Earlier Shop speed follow-up

**The median enabled Add met the 4.90 s target in both sets.** Against the old 6.40 s baseline, the combined improvement was 1.55 s in English and 1.56 s in Kiswahili. Individual runs went above 4.90 s. All 24 taps saved exactly one additional item. Storage confirmation took about 5.06 s from navigation.

| Language and set | KiB | Add enabled, s | Cart saved, s |
| --- | ---: | ---: | ---: |
| EN · first six | 793 | 4.794 (4.752–4.999) | 4.967 (4.909–5.229) |
| EN · repeat six | 793 | 4.872 (4.654–5.015) | 5.112 (4.873–5.300) |
| **EN · all 12** | **793** | **4.854 (4.654–5.015)** | **5.063 (4.873–5.300)** |
| SW · first six | 796 | 4.797 (4.756–4.888) | 4.968 (4.907–5.091) |
| SW · repeat six | 796 | 4.873 (4.806–4.952) | 5.143 (5.046–5.393) |
| **SW · all 12** | **796** | **4.842 (4.756–4.952)** | **5.054 (4.907–5.393)** |

Times are medians with minimum–maximum. [First six per language](after-runs.json) on **255e81d9** and [repeat six](repeat-runs.json) on **be2d4b9f** used the same storefront code, including setup **413fa9fa**. [Cold Chromium profile](profile.mjs) · Alternate EN/SW, fresh contexts at 360×640 and 2×, CPU slowed 4×, latency 150 ms, 200,000 B/s down and 94,000 B/s up. The cart started with one EP20-A09. Timing starts at navigation. Add timing ends when the first product’s Add button is enabled, as in the original audit. Cart saved verifies browser storage after a real tap. Transfer counts cover the tap and 1.5 seconds after load.

The [original one-off audit](speed.json) measured 7.13/7.24 s. A [two-run replay](before-runs.json) reproduced 975/978 KiB with medians of 6.60/6.43 s. Main-thread blocking before Add fell from 1,064/1,123 ms in the replay to 364/385 ms.

Two discarded experiments are recorded separately. The [pager import trial](pager-trial-runs.json) overlapped the startup worker’s change. [Extra scheduling](schedule-trial-runs.json) measured 5.03 s in each language and added complexity. Neither experiment is included in the table. The startup branch merged cleanly in a Git conflict check. Its shared changes are excluded from these measurements.

### Where the 975 KiB went

Transferred KiB in the first English trace of each build. [Original](before-en-network.json) · [Shop changes](after-en-network.json) · [Repeat](repeat-en-network.json) · [Kiswahili](repeat-sw-network.json)

| Request type | Original | Shop changes | Repeat |
| --- | ---: | ---: | ---: |
| JavaScript | 424.65 | 427.34 | 427.34 |
| Shop photos | 293.85 | 110.26 | 110.26 |
| CSS | 99.88 | 101.30 | 101.30 |
| Fonts | 60.33 | 60.33 | 60.33 |
| Logo and Home images | 40.20 | 40.20 | 40.20 |
| HTML including Shop data | 29.50 | 26.94 | 26.96 |
| Home and Contact prefetch data | 24.91 | 24.95 | 24.94 |
| Saved cart | 1.63 | 1.63 | 1.63 |
| **Total, rounded** | **975** | **793** | **793** |

**No product pages were prefetched.** Product links already disable prefetch. The shared navigation requested Home and Contact. Their code and images count in the respective rows. Total script grew by about 2.7 KiB. Photos account for the transfer savings.

### What changed

Shop prioritises the first row using screen width and saved columns. Four photos load initially at 360×640, down from twelve. Only Shop uses the new FamilyCard option to reserve space for distant photos and quantity controls. They activate within 144px of the screen, on focus or on pointer entry. Category links work while the small-screen tabs load. The filter sheet opens immediately and loads its choices on first intent, with retry. The approved animations, shared navigation and cart are unchanged.

### Smaller photos for approval

[Local image trial](photo-budget.json) · All 95 originals were 800×800. The phone displayed them at 121–127 CSS pixels, or 242–254 physical pixels at 2×. At WebP quality 85, 256px copies reduced the four initial files from 111,348 to 22,340 bytes (80%) and all twelve from 296,218 to 63,050 bytes (79%). The trial ran in memory. Timings above use originals.

1. Use the existing Sharp library locally to generate 256px and 384px versions. Preserve margins and inspect labels and edges.
2. After approval, backfill 95 originals and repeat on replacement. Verify versioned paths in the same bucket before publishing them. Preserve existing access rules.
3. Let Shop choose with `srcset` and the real frame width. Keep originals for larger screens, zoom and fallback. Recheck stock, size changes, alignment and speed.

**Cost** · No paid image service needed. The 190 extra objects add **1.37 MiB** to the current 2.32 MiB. No additional charge is expected within existing storage and traffic allowances. Hosted usage was not checked. No storage, upload or hosting changes were made.

### Regression checks

- [Grid](measurements.json) · 148 checks, 710 rows, 2,118 card appearances, both languages, all column counts at 15 widths. **0px** change when cards activated. Maximum misalignment **0.016px**. Small existing header and toolbar shifts remain. Page CLS was 0.00112 EN and 0.00124 SW, slightly below the replay.
- [First taps](intent.mjs) · Held back cart restoration and category code. The first enabled tap saved one item and the second brought it to two. Also passed Back during a delayed sheet load and retry after a failed download. Before the shared cart is ready, Add still shows its busy state.
- [Journeys](journey.mjs) and [responses](payload.json) · Paging, keyboard, filters, offline retry, Kitchen, saved size and price order passed. With scripts off, all 48 families kept photos and links to 95 sizes per language.
- Back 7/7, panel and language checks 20/20, scroll lock 4/4, rotation 28/28 and both delayed rotations passed. The full rotation, panel and lock suites ran on **255e81d9**. Its application code matches **be2d4b9f**. The only source difference is a Kitchen test that now checks the category row independently from sort links.
- Production build, typecheck, 2,560 translation keys and 1,928 tests passed. ESLint reported 15 existing warnings, zero errors. Local Supabase and isolated browser carts only. Port 3404 stopped. No hosted checks, migrations, push or deployment.

## Original redesign verification

Local production build **cb01a11d**, including setup **3a05d883**. Both `/shop` and `/sw/shop` use the new Shop.

### What changed

- ShopView groups sizes, filters and sorts on the server. ShopGrid uses the approved FamilyCard and quantity control. The first page has 12 products below 1024px and 24 from 1024px. Five-column mode offers 10, 25 or 50 for complete rows.
- ShopControls and ShopSheet keep category, sort and brand together. The phone and tablet bar follows the header. Laptops have one category row and a sidebar. ShopPaging and ShopReturn preserve the reading position.
- [12 response checks](payload.json) found exactly 23 sizes for the first 12 products and 47 for the first 24, with no unrelated sizes in any response. The shared layout, catalogue context and cart match setup.
- With JavaScript disabled, four Shop pages exposed 48 products and links to all 95 sizes in each language. Clean pages have their own canonical addresses. Page one points to Shop. Search, filters, alternate sorts, page sizes and invalid pages use noindex and follow in production. Staging retains nofollow. The sitemap is unchanged.

### Side-by-side screenshots

Mockup on the left, local site on the right. The first pass corrected the active pill and sheet spacing. The second matched the row icons, category visibility and title spacing. The current header, local test banner, opening sizes and stock labels explain visible differences. The desktop mockup shows 12, while the requested default is 24.

[Phone](compare-390.webp) · [Filter & Sort](compare-filter.webp) · [Tablet](compare-820.webp) · [Laptop](compare-1440.webp)

![Phone comparison](compare-390.webp)

[Loading](loading.jpg) · [Kitchen and brand](en-filtered.jpg) · [No results](sw-empty.jpg) · [Offline retry](sw-offline.jpg) · [Last page](en-360-last.jpg) · [Five columns](en-1440-density.jpg) · [Landscape](sw-844-default.jpg) · [Wide screen](sw-1920-default.jpg)

### Browser checks and performance

[Grid measurements](measurements.json) passed 148 checks over 710 rows and 2,118 card appearances. The largest difference within any row was **0.016px** against a 0.5px limit, including photos, pack baselines, names, sizes, prices, Add centres and card edges. Counts included 520 in-cart, 160 low-stock and 30 sold-out appearances.

Both languages covered 320, 360, 390, 430, 844×390, 768, 820, 1023, 1024, 1180, 1280, 1440, 1920, 2560 and 3440 CSS pixels. We checked every available column count, last pages and a single sold-out result. At 1024 and 1440 we changed size, sorted Kitchen by price within a brand, reloaded and added the chosen size.

| [Slow phone test](speed.json) | Transferred | Add enabled | Cart change confirmed |
| --- | ---: | ---: | ---: |
| English | 975 KiB | 7.13 s | 7.71 s |
| Kiswahili | 978 KiB | 7.24 s | 7.70 s |

One cold Chromium visit per language, 360×640 at 2×, CPU slowed 4×, 150 ms latency, 200,000 B/s down and 94,000 B/s up. Timing starts at navigation with a saved cart item. Bytes include the tap and 1.5 seconds after load. The cart check reads browser storage.

### Verification and limits

- All 28 Shop rotation sequences passed, including preserving the draft and reading position. A 520 ms delay previously left the selected product offscreen. [Both delayed cases](rotation.mjs) passed after the fix. The combined Shop and Home suite finished **27/28**. The Home shelf moved offscreen at 820×1180 in English with reduced motion. That case passed in isolation. Home needs a separate review.
- Shop Back tests passed 7/7, panel and language checks 20/20 with zero measured drift, scroll lock 4/4. Chromium and WebKit used loopback only. WebKit’s existing test exception prevents an HTTPS upgrade on local HTTP. Keyboard paging, normal and reduced motion, delayed filters, offline retry and product-page Back passed in Chromium.
- Typecheck, 2,560 translation keys, 1,921 tests and the production build passed. ESLint found zero errors and 15 existing warnings outside Shop.
- The grid, payload, Back and lock checks ran on **788f0337**. After the rotation fix, we repeated the comparisons, Shop journey, rotation, timing, build and code checks on **cb01a11d**.
- Local Supabase only. The server on port 3404 is stopped. Browser carts were isolated fixtures. No customer orders, hosted checks, migrations, push or deployment. Review the screenshots before integrating.

</details>
