# Round 1 mobile UX re-rating

**7.21 → 8.15 / 10** across 120 equally weighted ratings. No page reaches 9. Search is strongest at 8.8. The first purchase decision still requires scrolling on short phones. The strict laptop gate is not cleared.

## Scores

[Original review](../MOB-UX-R1-REVIEW/REPORT.md) scores on the left and my ratings on the right. Its whole-site 7.2 is rounded. Criteria in order are first impression, hierarchy, navigation/findability, thumb reach, readability, product presentation, purchase path, feedback/delight, consistency/polish and perceived performance. I ignored the proof banner in scoring and retained it in measurements.

|Page and screenshot|1|2|3|4|5|6|7|8|9|10|Mean|
|---|---|---|---|---|---|---|---|---|---|---|---|
|[Home](390-en-home.jpg) · [need-up](390-en-need-up.jpg)|9→9|8→9|8→9|7→8|8→8|8→8|7→8|8→9|8→8|7→7|**7.8→8.3**|
|[Shop](390-en-shop.jpg) · [filters](390-en-filters.jpg)|7→8|7→8|6→9|6→8|8→8|7→8|7→8|6→8|8→8|6→8|**6.8→8.1**|
|[Category / brand](390-en-category.jpg) · [brand](390-en-brand.jpg)|7→8|7→8|6→9|6→8|8→8|7→8|7→8|6→8|8→9|7→8|**6.9→8.2**|
|[Search](390-en-search.jpg) · [recent](390-en-recent.jpg)|7→9|7→9|7→9|8→9|8→8|4→8|6→9|6→9|7→9|8→9|**6.8→8.8**|
|[Product](390-en-pdp.jpg) · [inline](390-en-inline.jpg)|6→7|6→7|7→8|5→7|8→8|9→9|6→8|8→7|8→8|9→9|**7.2→7.8**|
|[Cart drawer](390-en-drawer.jpg) · [cart](390-en-cart.jpg)|8→8|9→9|7→9|8→9|8→8|7→8|9→9|8→8|8→9|9→9|**8.1→8.6**|
|[Cart page](390-en-cart.jpg) · [longscroll](390-en-longscroll.jpg)|8→8|9→9|7→8|7→8|8→8|7→8|8→9|7→8|8→9|9→9|**7.8→8.4**|
|[Checkout](390-en-checkout.jpg) · [time](390-en-time.jpg)|7→8|6→8|6→8|5→8|8→8|6→8|5→8|6→7|7→8|8→8|**6.4→7.9**|
|[Track](390-en-track.jpg) · [fixture](390-en-fixture.jpg)|7→7|8→8|6→8|7→8|8→8|7→7|7→8|6→7|8→8|9→9|**7.3→7.8**|
|[Contact](390-en-contact.jpg)|5→7|4→6|6→7|5→7|8→8|7→7|5→6|6→6|7→8|9→9|**6.2→7.1**|
|[Menu + language](390-en-menu.jpg) · [language](390-en-language.jpg)|7→8|8→9|7→9|7→9|9→9|6→8|6→8|7→8|8→9|9→9|**7.4→8.6**|
|[404](390-en-404.jpg)|8→8|8→8|8→9|7→8|8→8|8→8|7→8|7→8|8→8|9→9|**7.8→8.2**|
|**Whole site**|7.2→7.9|7.3→8.2|6.8→8.5|6.5→8.1|8.1→8.1|6.9→7.9|6.7→8.1|6.8→7.8|7.8→8.4|8.3→8.6|**7.21→8.15**|

### Scope and evidence

- The local setup branch fast-forwarded to 9241dc13. I built it and a temporary local branch at 2abeebc with `npm run build` and ran `npx next start` on 3002 and 3003 respectively. The baseline used a separate local Git copy under the ignored test folder, isolated from Next's recursive type check. Both builds used the local CLI's credentials for 127.0.0.1:54321. No database reset, order, issue report or tracking request. The initial combined build caught the nested checkout in type checking. Both isolated builds succeeded.
- Chromium touch at 360×640, 390×844, 412×915, 844×390 and 768×1024, one device pixel per CSS pixel. EN covers all 12 at each size. SW covers Home, Shop, product and Checkout at each. For each linked image change the width prefix or language to find the other captures. [SW checkout](390-sw-checkout.jpg) and [SW product](390-sw-pdp.jpg) show the longer labels. The menu's SW control navigated to /sw with six items retained. [Reduced motion](390-en-rm-need.jpg) was repeated at 390×844 EN. The need section shortened from 2,640 to 784 px. Perceived speed is a judgment on local interactions. No fresh throttled vitals or real handset measurements.
- Isolated browser carts used catalogue SKU EP01-D02 or actual search adds. I blocked non-GET browser requests and outside hosts. “Local QA” was entered only to expose Delivery, after a first attempt found the controls hidden on step 1. [Saved order](390-en-fixture.jpg) uses a browser-only JU-QA-ONLY fixture to exercise the shortcut. No authenticated order history was tested.

## Integration checks

1. **FAIL — bar handoff and ownership.** Home and checkout start correctly. After scrolling down, [Shop](390-en-scroll.jpg) has no visible bar but the root still says dock. [Menu](390-en-pdp-menu.jpg), [search](390-en-popular.jpg), [zoom](390-en-zoom.jpg) and [drawer](390-en-drawer.jpg) obscure the add bar while the root still says pdp-add. On the upward return from y=1350 to 420 the dock came back at y=788 while the exiting Add surface was at y=803. [Paused transition](390-en-transition.jpg) shows both surfaces. A separate frame sampler saw both rectangles onscreen for 11 frames per portrait phone over four scrolls. [Landscape product](844-en-pdp.jpg) had no dock or sticky Add, [checkout](844-en-checkout.jpg) had one total bar. The dock stops at 768 px and sticky Add at 640 px.
2. **FAIL — size selection.** Multix Blue Fresh 5LT arrives with pdp-add, TSh 41,200 and Add correctly visible. On [360](360-en-pdp.jpg) the two variants occupy y=697–757 against a bar starting at 575. On [390](390-en-pdp.jpg) y=739–799 meets the bar at 779. Both labels fit but their prices are cut off. [412](412-en-pdp.jpg) fits both. At 844×390 the inline button begins at y=723 with no sticky fallback.
3. **FAIL — [footer](390-en-end.jpg).** The abrupt empty light band looks unfinished. The dark surface ends at 584/640, 788/844 and 859/915. It reaches the bottom at [844 landscape](844-en-end.jpg) without the dock.
4. **PASS — [hero](360-en-home.jpg) and [anchor](360-en-need.jpg).** All Categories lands the section at y=60 on phones and 66 on wider screens. Scrolling back with the dock visible leaves 8, 17 and 18 px below the controls at [360](360-en-need-up.jpg), [390](390-en-need-up.jpg) and [412](412-en-need-up.jpg).
5. **FAIL — literal unticked default.** Keyboard clearance passes. Simulated visualViewport height at 55% and dispatched resize with Phone focused. Field bottoms were 225/352, 302/464, 321/503, 173/214 and 364/563 px respectively in the viewport order above. The total disappeared and released its slot. [Keyboard](390-en-keyboard.jpg) shows the layout viewport, including content below the simulated keyboard edge. Steps 1–3 are numbered and initially incomplete. [Time](390-en-time.jpg) defaults to **No Preference**, no specific time selected. That first chip has aria-checked=true, so the stricter requirement that every chip begin unticked fails. Remember My Details was unchecked. These are UI checks only.
6. **PASS — local fallback.** [Contact](390-en-contact.jpg) offers Track and Report A Problem plus delivery and returns. No tel or wa.me links or placeholder numbers appeared. ContactView gates channels on configured values. The configured-number branch was source-reviewed only.
7. **PASS — [popular](390-en-popular.jpg), [add](390-en-plus.jpg), [history](390-en-recent.jpg).** MobileSearch filters catalogue bestSeller flags then prefers distinct categories. The four families shown were Lemon Fresh detergent, Pine Blast toilet cleaner, Ocean Breeze laundry detergent and Bubblegum shower gel. Plus added EP01-A02 at quantity one. Six distinct adds left soap, dish, laundry, shower and toilet after reopening. The oldest term multi dropped out. [No match](390-en-empty.jpg) offers categories and Contact.

## Laptop parity

**FAIL under the hard rule.** Default-motion full-page captures repeatedly differ outside the known Home animation regions. This is a screenshot regression with mixed evidence for what a laptop user sees. Do not redesign the laptop layout on these counts alone.

Full-page EN captures in Chromium at 1280×800, 1440×900 and 1920×1080. Shop was the drawer background. Both builds had the same one-item cart from drawer onward. I requested lazy images before capture and compared lossless RGB pixels at native dimensions with zero tolerance. Linked full-length JPGs are 680 px wide for storage. Counts precede compression.

Old repeat and new repeat compare two frames of each build. Cross compares their first frames. Late is a fresh normal-motion pair after 4.2 seconds of settling, linked below. No transitions is a diagnostic pair with CSS transition duration and delay set to zero, retaining animations. RM uses reduced motion with animations disabled. Repeat counts are controls, never subtracted from cross counts.

|Width|Page|Late JPGs|Old repeat|New repeat|Cross|Late|No transitions|RM|
|---|---|---|---:|---:|---:|---:|---:|---:|
|1280|home|[old](1280-home-old.jpg) · [new](1280-home-new.jpg)|1,994|2,003|7|328|974|0|
|1280|shop|[old](1280-shop-old.jpg) · [new](1280-shop-new.jpg)|0|0|1,709,240|1,709,444|810|0|
|1280|pdp|[old](1280-pdp-old.jpg) · [new](1280-pdp-new.jpg)|0|0|66,371|66,368|0|0|
|1280|drawer|[old](1280-drawer-old.jpg) · [new](1280-drawer-new.jpg)|0|1,176,183|1,721,932|1,712,471|0|0|
|1280|checkout|[old](1280-checkout-old.jpg) · [new](1280-checkout-new.jpg)|0|0|1,091|1,091|1,091|0|
|1280|contact|[old](1280-contact-old.jpg) · [new](1280-contact-new.jpg)|0|256|311|347|311|0|
|1440|home|[old](1440-home-old.jpg) · [new](1440-home-new.jpg)|2,105|2,135|1,214|881|1,085|0|
|1440|shop|[old](1440-shop-old.jpg) · [new](1440-shop-new.jpg)|0|0|1,873,458|1,875,270|810|0|
|1440|pdp|[old](1440-pdp-old.jpg) · [new](1440-pdp-new.jpg)|0|26,945|72,252|73,606|0|0|
|1440|drawer|[old](1440-drawer-old.jpg) · [new](1440-drawer-new.jpg)|0|841,001|1,877,595|1,877,595|0|0|
|1440|checkout|[old](1440-checkout-old.jpg) · [new](1440-checkout-new.jpg)|0|978|1,096|1,096|1,096|0|
|1440|contact|[old](1440-contact-old.jpg) · [new](1440-contact-new.jpg)|0|0|352|352|316|0|
|1920|home|[old](1920-home-old.jpg) · [new](1920-home-new.jpg)|2,626|2,610|766|911|32,851|0|
|1920|shop|[old](1920-shop-old.jpg) · [new](1920-shop-new.jpg)|0|739|1,889,444|1,891,250|794|2|
|1920|pdp|[old](1920-pdp-old.jpg) · [new](1920-pdp-new.jpg)|0|4,079|74,237|74,237|0|0|
|1920|drawer|[old](1920-drawer-old.jpg) · [new](1920-drawer-new.jpg)|0|1,708,601|1,912,765|1,823,532|705|0|
|1920|checkout|[old](1920-checkout-old.jpg) · [new](1920-checkout-new.jpg)|0|0|1,093|1,093|1,093|0|
|1920|contact|[old](1920-contact-old.jpg) · [new](1920-contact-new.jpg)|0|256|317|317|353|0|

- **Home passes after animation control.** Masking only pixels that changed in either repeat leaves 0, 1 and 0 pixels in width order. The single remaining point at (1256,224) is in the hero. No stable Shop By Need top change was isolated. Reduced motion changes the section height, so those files are compared only against the same motion setting.
- **Shop, PDP and drawer fail the default capture.** [Card shadows](compare-shop.jpg) change across all 95 cards and the [related rail](compare-pdp.jpg). The [open drawer](compare-drawer.jpg) exposes the same grid changes behind the panel. These large deltas disappear with transitions off. The Shop sort label remains different. At 1920 the two RM Shop pixels also changed in the new-build repeat. Every other RM repeat was zero.
- **Checkout and Contact fail the default capture.** Compare the [area selector](compare-checkout.jpg) and [header badge](compare-contact.jpg), old left and new right. At 1280 the differences occupy x=60–177, y=854–865 and x=1167–1190, y=49–72. Disabling transitions alone retains these changes.
- **Viewport control.** Normal viewport-only shots of Shop, PDP scrolled to related products, drawer, Checkout scrolled 500 px and Contact showed 0/91/0/0/957 changed pixels at 1280, all zero at 1440 and 0/0/0/0/957 at 1920. A supplementary 1024×768 check of these five matched. Directly inspected Shop card shadow values and select text colors matched at rest at 1280. Full-page capture can therefore exaggerate differences. The precise trigger remains unresolved.

## ROUND 2 LIST

All paths below are relative to `src/`. P0 blocks laptop sign-off. P1 covers purchase and interaction defects. P2 covers remaining usability issues.

|Priority|Area|Concrete follow-up|Likely files|
|---|---|---|---|
|P0|Laptop|Reproduce the card shadow, selector text and cart badge changes in default motion. Compare a stitched scroll capture with full-page capture, then isolate any mobile styles or hydration changes that affect widths ≥1024. Require a clean rerun on all six surfaces.|components/product/ProductCard.tsx, components/ui/GlideSelect.tsx, components/layout/Header.tsx, app/globals.css|
|P1|Product and navigation · 1, 2|Release the slot while hidden or covered. Finish hiding Add before revealing the dock. Shorten photo and vertical gaps until both variant prices fit above Add. Provide Add in short landscape when inline actions are offscreen.|components/layout/MobileDock.tsx, components/layout/bottom-bar.ts, components/product/PdpAddBar.tsx, views/ProductView.tsx|
|P1|Shop|[Show More](390-en-more.jpg) correctly moves 24→48 with page=2, but the floating up arrow overlaps a right-column plus. Move it into the sticky controls or hide it near an action.|components/shop/ShopGrid.tsx, components/product/mobile-card.css|
|P1|Checkout · 5|Keep the working keyboard behavior. Distinguish untouched time from an explicit No Preference without requiring a choice. Show the known subtotal while awaiting delivery instead of a dash. Group the long list of half-hour chips.|views/CheckoutView.tsx, components/checkout/TimeChips.tsx, components/checkout/CheckoutBar.tsx|
|P1|Contact|Make the fallback a clear general contact action alongside Track. The only current communication route is labelled as a problem with an order. Use an existing verified route or wait for owner configuration.|views/ContactView.tsx, components/checkout/ReportIssue.tsx|
|P2|Home · 3|Extend the dark footer through the dock reserve when hidden. Keep the measured Shop By Need clearance.|components/layout/Footer.tsx, components/layout/mobile-navigation.css, views/showroom.css|
|P2|Category / brand|Expose the active brand in the sticky controls after the removable chip scrolls away. Preserve scent names where two-line titles currently look identical.|components/shop/ShopControls.tsx, components/product/ProductCard.tsx|
|P2|Search|Keep result size and price on separate, aligned lines for wrapped product names. Make the changed quantity more prominent than the tiny corner badge.|components/layout/QuickProduct.tsx, components/layout/MobileSearch.tsx|
|P2|Cart drawer|Enlarge the small remove control and give suggested item prices more contrast. Keep Checkout pinned.|components/cart/CartDrawer.tsx, components/layout/QuickProduct.tsx|
|P2|Cart page|Keep the long-cart bar. Bring Continue Shopping fully onscreen for a one-line cart and increase separation between remove and product text.|views/CartView.tsx|
|P2|Track|Put order-number help by the field and surface the existing help route before the stage explanations. Preserve the saved shortcut and Forget control.|views/TrackOrderView.tsx|
|P2|Menu + language|Make the category list's scroll affordance clearer in short landscape and keep the language selection visible when switching.|components/layout/StaggeredMenu.tsx, components/layout/LanguageSwitcher.tsx|
|P2|404|Use full-width recovery buttons and separate the text-only Contact link from the primary route.|views/NotFoundView.tsx|

No source changes, push, deployment or release approval. Next, resolve the laptop discrepancy and rerun the bar handoff before another rating.
