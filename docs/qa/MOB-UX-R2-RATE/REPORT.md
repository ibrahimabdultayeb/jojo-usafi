# Round 2 mobile UX re-rating

**8.15 → 8.38 / 10. Search reaches 9.0.** The biggest improvement is the purchase flow. The largest regression is the brand label covering the first card’s name. Contact still provides no direct way to ask a pre-sale question.

## Scores

[Round 1](../MOB-UX-R1-RATE/REPORT.md) → Round 2. Each of the 120 judgments has equal weight. The final column averages all ten criteria. The site mean uses unrounded values.

1. First impression
2. Hierarchy
3. Navigation and findability
4. Thumb reach
5. Readability
6. Product presentation
7. Purchase path
8. Feedback and delight
9. Consistency and polish
10. Perceived performance

|Page and evidence|1|2|3|4|5|6|7|8|9|10|Mean|
|---|---|---|---|---|---|---|---|---|---|---|---|
|[Home](390-en-home.jpg)|9→9|9→9|9→9|8→8|8→8|8→8|8→8|9→9|8→9|7→7|**8.3→8.4**|
|[Shop](390-en-shop.jpg)|8→8|8→8|9→9|8→9|8→8|8→8|8→8|8→9|8→8|8→8|**8.1→8.3**|
|[Category / brand](390-en-category.jpg)|8→8|8→8|9→9|8→8|8→7|8→7|8→8|8→8|9→7|8→8|**8.2→7.8**|
|[Search](390-en-search.jpg)|9→9|9→9|9→9|9→9|8→9|8→9|9→9|9→9|9→9|9→9|**8.8→9.0**|
|[PDP](390-en-pdp.jpg)|7→8|7→8|8→8|7→9|8→8|9→8|8→9|7→8|8→8|9→9|**7.8→8.3**|
|[Cart drawer](390-en-drawer.jpg)|8→9|9→9|9→9|9→9|8→9|8→9|9→9|8→8|9→9|9→9|**8.6→8.9**|
|[Cart page](390-en-cart.jpg)|8→8|9→9|8→9|8→9|8→8|8→8|9→9|8→8|9→9|9→9|**8.4→8.6**|
|[Checkout](390-en-checkout.jpg)|8→8|8→9|8→8|8→9|8→8|8→8|8→9|7→8|8→9|8→8|**7.9→8.4**|
|[Track](390-en-track.jpg)|7→8|8→9|8→8|8→8|8→8|7→7|8→8|7→8|8→8|9→9|**7.8→8.1**|
|[Contact](390-en-contact.jpg)|7→7|6→8|7→8|7→8|8→8|7→7|6→6|6→7|8→8|9→9|**7.1→7.6**|
|[Menu + language](390-en-menu.jpg)|8→8|9→9|9→9|9→9|9→9|8→8|8→8|8→9|9→9|9→9|**8.6→8.7**|
|[404](390-en-404.jpg)|8→8|8→9|9→9|8→9|8→8|8→8|8→8|8→8|8→9|9→9|**8.2→8.5**|
|**Whole site**|7.92→8.17|8.17→8.67|8.50→8.67|8.08→8.67|8.08→8.17|7.92→7.92|8.08→8.25|7.75→8.25|8.42→8.50|8.58→8.58|**8.15→8.38**|

**Contact estimate with real numbers — 8.8.** That assumes visible, working Call and WhatsApp actions in both languages, including a general enquiry path. Estimated criteria 9/9/9/9/9/8/9/8/9/9. No configured-channel test. Only 7.6 enters the mean.

### Scope

Chromium 153.0.8010.12 with touch, DPR 1. All 12 EN surfaces at 360×640, 390×844, 412×915, 844×390 and 768×1024. 197 JPGs, largest 102,229 bytes. The same five sizes for [SW Home](390-sw-home.jpg), [Shop](390-sw-shop.jpg), [PDP](390-sw-pdp.jpg), [Checkout](390-sw-checkout.jpg) and [Contact](390-sw-contact.jpg). Repeated both sets at 390×844 with reduced motion. Swap the width prefix in any main page link or insert `rm-` before its page name. [Reduced Home section](390-en-rm-need.jpg) measured 784 px versus 2,641 px. The proof banner remained in measurements and was excluded from scoring.

The original branch had two divergent admin commits. After an AdminShell conflict I aborted that merge, preserved the branch and created this review branch from local setup. A second merge was up to date. Tested clean Git copies of e8044cc3 (includes 014b415e) and 2abeebc6. Both passed `npm run build` using local Supabase at 127.0.0.1:54321. Discarded the initial mixed Home response after a build ID mismatch. Verified the clean candidate on 127.0.0.2:3004 with `npx next start -p 3004`. Another process owned 127.0.0.1:3004, so Chromium used the same build on 32190 and baseline on 32184.

Browser automation allowed only loopback GET requests. Dismissed the first-visit prompt, used browser-local carts and entered QA-only form values. No order, tracking lookup, account test or issue submission. Scores reflect local interaction and layout. No physical keyboard, real-device speed or production verification.

## Integration checks

1. **PASS — one bottom bar.** Each sequence used instant scrolls to 1,350, 420, 1,350 and 0 CSS px with a 500 ms requestAnimationFrame sample after each. Counted visible, nontransparent dock, Add and checkout rectangles intersecting the viewport. No simultaneous pair in **2,160 frames**. Portrait Home and Shop released the dock on descent and restored it on ascent. Product switched Add → dock → Add, returning to the dock at 412 where inline Add fits. [Inline](390-en-inline.jpg) released Add. At 390 the [menu](390-en-pdp-menu.jpg), [search](390-en-pdp-search.jpg), [zoom](390-en-zoom.jpg) and [drawer](390-en-pdp-drawer.jpg) each had zero visible underlying bars. The root retains pdp-add with the covered flag to reserve space. This passes the visual rule.
2. **FAIL — sizes on arrival across all widths.** Both Multix Blue Fresh prices fit on all portrait screens in EN and SW. On [844×390](844-en-pdp.jpg) Add is now reachable, but both prices end at y=703 against the sticky bar at 325. [After scrolling](844-en-inline.jpg), both variants and inline Add fit together. Portrait passes the original phone requirement. The strict all-size first-view requirement fails. [360](360-en-pdp.jpg) also trades away most of the photo, and [390](390-en-pdp.jpg) shows part of the inline Add behind the sticky one.
3. **PASS — footer.** Scrolled Home to its limit twice. The footer edge is within half a CSS pixel of the bottom throughout. [360](360-en-end.jpg) · [390](390-en-end.jpg) · [412](412-en-end.jpg) · [844](844-en-end.jpg) · [768](768-en-end.jpg).
4. **PASS — hero and anchor.** All Categories landed [Shop By Need](390-en-need.jpg) just under the header. The previous/next controls remained clear on upward return at [360](360-en-up.jpg), [390](390-en-up.jpg) and [412](412-en-up.jpg). [Landscape](844-en-need.jpg) uses the short layout.
5. **PASS — checkout.** Focused Phone, set visualViewport height to 55% and dispatched resize. In both languages the field stayed above that edge and the total released its slot. [Screenshot](390-en-keys.jpg) includes the area a real keyboard would cover. The bar initially showed the subtotal plus delivery, with three numbered steps. Remember was off at 390. After Continue, all five sizes in [EN](390-en-time.jpg) and [SW](390-sw-time.jpg) had zero checked time choices. At 390, opening Morning still selected nothing. Chose [08:00](390-en-chosen.jpg), then explicitly chose No Preference, which alone became checked.
6. **PASS — honest Contact fallback.** No phone numbers, tel or wa.me actions in the [EN](360-en-contact.jpg) or [SW](360-sw-contact.jpg) fallback. Track, order issue, delivery and returns remain available. This does not resolve the missing direct channel.
7. **PASS — search.** [Popular](390-en-popular.jpg) showed Lemon Fresh, Pine Blast, Ocean Breeze and Bubblegum from four categories. Search prioritizes distinct best-seller categories. [Plus](390-en-search.jpg) added one EP01-A02 with a visible count. Six adds for multi, toilet, shower, laundry, dish and soap left [the newest five](390-en-recent.jpg) in reverse order on reopening. [No results](390-en-empty.jpg) offers category links and Contact. Used the header input on [844](844-en-search.jpg) and [768](768-en-search.jpg), the toggle on phones.

|Width|Home / Shop / PDP frames|Variant bottom EN / SW|First bottom control y|Footer bottom|Anchor y|Phone bottom / keyboard edge|
|---|---|---|---|---|---|---|
|360|117 / 123 / 122|556 / 536|575 Add|639.53|60|234 / 352|
|390|119 / 122 / 124|730 / 730|779 Add|843.81|60|302 / 464|
|412|118 / 124 / 123|725 / 725|859 dock|914.73|60|321 / 503|
|844|118 / 123 / 123|703 / 703|325 Add|390.30|66|169 / 214|
|768|118 / 123 / 124|703 / 703|No fixed bar|1023.89|66|364 / 563|
|390 reduced|113 / 106 / 120|730 / 730|779 Add|844.22|60|302 / 464|

**Additional checks.** [Show More](360-en-more.jpg) took 24 cards to 48 and page=2 at every width. The arrow sits in the sticky controls. [Filter sheet](390-en-filters.jpg) opened. Drawer remove measured 44×44 throughout. The [long cart](390-en-long.jpg) retained Checkout. Switching in the menu reached /sw with the [selected language and cart count](390-en-language.jpg) visible. [Track shortcut](390-en-fixture.jpg) used a browser-only JU-QA-ONLY fixture. Forget cleared the stored value.

## Laptop parity

**PASS after repeat controls.** No reproducible element difference in the 18 requested EN comparisons. The raw run flagged motion and four transition-disabled captures. It was not a zero-difference first run. [Raw counts and controls](parity.json) include the extra SW cases and 1024 checks.

Ran `node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 2abeebc 32190 32184 ../base` from the clean candidate. Counts are changed RGB pixels at original resolution. Each cell gives **full / initial viewport / settled viewport / transitions off**. Both full and viewport repeats on both revisions were zero for every non-Home row.

|Surface|1280×800|1440×900|1920×1080|
|---|---|---|---|
|Home|1256 / 920 / 1115 / 24|0 / 783 / 324 / 888|1689 / 830 / 781 / 1640|
|Shop|0 / 0 / 0 / 0|0 / 0 / 0 / 4388998|0 / 0 / 0 / 4155422|
|PDP|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|
|Drawer|0 / 0 / 0 / 1120955|0 / 0 / 0 / 0|0 / 0 / 0 / 5478668|
|Checkout|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|
|Contact|0 / 0 / 0 / 0|0 / 0 / 0 / 0|0 / 0 / 0 / 0|

- Home old/new repeats in width order were 1926/1936, 2242/2246 and 2867/2881 full, 2216/2239, 1874/2000 and 2458/2462 viewport. Zero stable full-page differences. Changed rows were in the animated hero. Suppressing both CSS animations and transitions in a separate diagnostic gave zero cross differences at all three widths.
- The four large off-only differences fell in the Shop grid and drawer backdrop. Each returned zero in targeted reruns of the supplied script, including the off control. The trigger remains unproven. No stable change to the sort label, product cards, area selector or header badge.
- Extra 1024×768 EN with only the runner size list changed gave zero for the five non-Home surfaces. Home had 20,592 full, 32,998/27,910 repeats and one residual pixel. With CSS motion suppressed the remaining moving rows 758–802 coincided with the scrolling brand logos, with zero stable pixels. Under reduced motion all cross counts were zero. The standard runner also tested 1440 SW. Shop matched and Home had 755 full, 2,284/2,276 repeats and zero stable.

## ROUND 3 LIST

Paths are relative to `src/`. Fix the obscured product information first. Keep the laptop controls for every change.

|Priority|Page|Fix and acceptance check|Likely files|
|---|---|---|---|
|P1|Category / brand|Reserve space within the sticky controls for Brand. The floating pill hides the first title at a reproducible scroll position on [360](360-en-overlap.jpg), [390](390-en-overlap.jpg), [412](412-en-overlap.jpg), [844](844-en-overlap.jpg) and [768](768-en-overlap.jpg). Scroll a full row past it without obscuring name, price or plus.|components/shop/ShopControls.tsx|
|P1|Shop and Category|Separate scent from the clamped family name. Preserve the size chip. [Orange](390-en-overlap.jpg) and [Lemon](390-sw-shop.jpg) and long laundry names need their distinguishing words visible without opening a product. Check 360 and 390 in both languages.|components/product/ProductCard.tsx, components/product/mobile-card.css|
|P1|PDP · check 2|Use a compact landscape summary with both priced variants beside the photo above y=325. Keep sticky Add until inline controls fit. At 360 crop excess image whitespace to enlarge the bottle. At 390 leave no partially visible second Add behind the bar.|views/ProductView.tsx, components/product/PdpAddBar.tsx|
|P1 owner|Contact|Enter verified numbers in site settings. Check actual Call and WhatsApp destinations and labels on EN and SW before rescoring. Retain the current fallback whenever a value is absent.|views/ContactView.tsx, site contact settings|
|P2|Checkout|The pale action asks users to choose an area before Delivery is available. Show a step-specific cue during Details, then link the area prompt to the selector. Scroll the expanded time group clear of the subtotal so [later rows](390-en-chosen.jpg) are easy to discover.|views/CheckoutView.tsx, components/checkout/CheckoutBar.tsx, components/checkout/TimeChips.tsx|
|P2|Home|The [short hero](360-en-home.jpg) cuts off most of the product cluster and ends the category strip mid-chip. Reduce introductory spacing, keep a complete product in view and signal horizontal scrolling. Keep anchor clearance.|views/showroom.css, components/home/Showroom.tsx|
|P2|Cart drawer|On [360](360-en-drawer.jpg) suggested items push against the subtotal. Show a clear scroll cue when more items remain and keep the last visible price clear of the pinned panel.|components/cart/CartDrawer.tsx, components/layout/QuickProduct.tsx|
|P2|Cart page|[390](390-en-cart.jpg) repeats Continue Shopping twice within one screen. Keep the header link and reserve the second for longer carts. Align quantity and price on the [short card](360-en-cart.jpg) without shrinking remove.|views/CartView.tsx|
|P2|Track|At [360](360-en-track.jpg) the phone field starts behind the dock. Compress the repeated tracking label and title spacing. Put order help next to the number hint and keep Forget reachable.|views/TrackOrderView.tsx|
|P2|Menu + language|[Landscape](844-en-menu.jpg) fades the first category row before a complete row is legible. Reduce top padding and shortcut height while preserving 44 px targets and the pinned language control.|components/layout/StaggeredMenu.tsx|
|P2|404|The [short phone](360-en-404.jpg) leaves category routes below the fold and the help link close to the dock. Tighten the title block and give Contact a clearly separated 44 px row.|views/NotFoundView.tsx|

**Verification follow-up.** Capture a same-build repeat with transitions off in `docs/qa/MOB-UX-R2-LAPTOP/parity.mjs` before attributing future grid differences. This review changed QA evidence only. No push, deployment or launch approval.
