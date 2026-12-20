# Round 4 mobile storefront review

**1020/120 → 1036/120**, or **8.5000 → 8.6333 out of 10** to four decimals. The cart drawer joins Search at 9.0. Card titles, the drawer suggestions and the checkout bar are fixed as R3 asked. Home and Contact did not move.

## Step 0: integration check

`git merge --no-edit setup/granular-workspace-2026-12-09` fast-forwarded this worktree to **`7a711cb2`**. That revision combines R3-FLOW-A, R3-FLOW-B, R4-CARDS, R4-BROWSE and the admin work. `. ./scripts/dev/Use-LocalSupabase.ps1` reported `http://127.0.0.1:54321`, and every build and check used the local stack only.

|Check|Result|
|---|---|
|`npx tsc --noEmit`|pass|
|`npx eslint src --quiet`|pass|
|`npm run i18n:check`|pass, 915 keys, en + sw in sync|
|`npm test`|pass, 1,043 tests in 106 files|
|`npm run build`|pass|

Nothing failed, so the review went ahead.

## Scores

[Round 3](../MOB-UX-R3-RATE/REPORT.md) → Round 4. Each whole-number rating carries 1/120 of the site mean, and the fractions above are exact. Page links show 390×844 EN.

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

|Surface|1|2|3|4|5|6|7|8|9|10|Mean|
|---|---|---|---|---|---|---|---|---|---|---|---|
|[Home](390-en-home.jpg)|9→9|9→9|9→9|8→8|8→8|8→8|8→8|9→9|9→9|7→7|**8.4→8.4**|
|[Shop](390-en-shop.jpg)|8→8|9→9|9→9|9→9|8→9|9→9|9→9|9→9|8→9|8→8|**8.6→8.8**|
|[Category / brand](390-en-category.jpg)|8→8|9→9|9→9|8→9|8→9|8→9|9→9|8→8|9→9|8→8|**8.4→8.7**|
|[Search](390-en-search.jpg)|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|**9.0→9.0**|
|[PDP](390-en-pdp.jpg)|8→8|9→9|8→8|9→9|9→9|8→9|9→9|9→9|9→9|9→9|**8.7→8.8**|
|[Cart drawer](390-en-drawer.jpg)|9→9|9→9|9→9|9→9|9→9|8→9|9→9|9→9|9→9|9→9|**8.9→9.0**|
|[Cart page](390-en-cart.jpg)|8→8|9→9|9→9|9→9|8→9|8→8|9→9|9→9|9→9|9→9|**8.7→8.8**|
|[Checkout](390-en-checkout.jpg)|8→8|9→9|8→9|9→9|8→8|8→8|9→9|8→9|9→9|8→8|**8.4→8.6**|
|[Track](390-en-track.jpg)|8→8|9→9|8→9|8→9|8→8|7→7|8→8|8→8|8→9|9→9|**8.1→8.4**|
|[Contact](390-en-contact.jpg)|7→7|8→8|8→8|8→8|8→8|7→7|6→6|7→7|8→8|9→9|**7.6→7.6**|
|[Menu + language](390-en-menu.jpg)|8→9|9→9|9→9|9→9|9→9|8→8|8→8|9→9|9→9|9→9|**8.7→8.8**|
|[404](390-en-404.jpg)|8→8|9→9|9→9|9→9|8→8|8→9|8→9|8→8|9→9|9→9|**8.5→8.7**|

The twelve sums are 84, 88, 87, 90, 88, 90, 88, 86, 84, 76, 88 and 87, a total of **1036/120 = 8.6333**.

**Contact as delivered scores 7.6.** The owner has still not entered WhatsApp or phone numbers, and the [page](360-en-contact.jpg) shows the same truthful fallback as R3 ([SW](360-sw-contact.jpg)). With verified WhatsApp and Call actions in both languages I keep the separate estimate of **8.8** (9/9/9/9/9/8/9/8/9/9). That branch is untested and excluded from the average.

## Evidence

Scored before consulting any Round 3-FLOW or Round 4 implementation report. The build was a production `npm run build` of `7a711cb2`, served by `next start` against local Supabase at 127.0.0.1:54321.
- **Setup:** Chromium touch at DPR 1 at 360×640, 390×844, 412×915, 844×390 and 768×1024.
- **Coverage:** all twelve EN surfaces, plus SW Home, Shop, PDP, Checkout and Contact, at every size. The same 17 were repeated at 390×844 with reduced motion. That's **102 combinations, all captured** (no errors and no horizontal overflow).
- **Data:** browser-local cart (one 5LT Multix Blue Fresh) and loopback GET requests only. Every non-GET request was aborted, so no order or form could be submitted.
- **Banner:** the local "PROOF DRAFT" announcement occupied space but did not affect the ratings, as in R3.
- **Speed:** perceived-speed scores reflect local interaction without network throttling.

### The R3 issues, re-checked

- **Product type on cards: fixed.**
  - I walked all shop pages and measured every card's visible title: the product-type span, the title box and the card edge. **0 of 95** cards clip at 360 and 390 in EN and SW, and 0 at 412, 768 and 844.
  - The same test on the pre-Round-4 build `0c216988` finds **14 clipped cards** at 360, 390 and 412 (all Multipurpose Detergent / Liquid Laundry Detergent), exactly as R3 reported. So the test can detect the fault, and main no longer has it.
  - See the [360 grid](360-en-shop.jpg) and [SW 360](360-sw-shop.jpg).
- **Drawer at 360: fixed.**
  - Both suggestions are complete inside the visible list, with name, size, price and add button: **2/2** in EN, SW and reduced motion. The list fits its 424 px without scrolling, and Checkout stays on screen.
  - The delivery note is shortened to "Delivery Fee At Checkout", with Checkout beside View Full Cart.
  - See the [360 EN drawer](360-en-drawer.jpg) and [360 SW drawer](360-sw-drawer.jpg).
- **Checkout bar: fixed.**
  - On the first step (1 Your Details) the bar reads "Subtotal TSh 41,200 + Delivery · **Continue To Delivery**" (SW "Endelea Kwa Usafirishaji") at 360, 390 and 844.
  - Tapping it moved focus to **Full Name**, the first incomplete field, and stayed on step 1 ([after tap](360-en-checkout-tap.jpg)).
  - See [360 EN](360-en-checkout.jpg) and [360 SW](360-sw-checkout.jpg).
- **Track at 360: improved.**
  - Both fields sit above the dock (Order Number bottom 411 and Phone Number bottom 555, dock top 584). "Need Help?" now sits beside the order-number hint, and the redundant badge is no longer visible ([360](360-en-track.jpg)).
  - Track Order itself is one short scroll below.
  - In [landscape](844-en-track.jpg) the header and title fill the first screen.
- **Two bottom bars: zero.**
  - I sampled every animation frame while doing four scrolls each on Home, Shop, PDP, Cart and Checkout: two down, one back up and one smooth scroll to the end. This ran at 360 and 390 with motion on and reduced, 20 runs in all.
  - The dock, the PDP Add bar and the checkout bar were never visible together: **0 of 5,479 frames**. Each page showed only its own owner, or none while the dock was hidden for scrolling.

### Other observations

- **PDP.** "Zoom Photo" is now an explicit button. The narrow [750ML pack](360-en-pdp-750.jpg) now fills its photo tile, and switching updated the URL and both prices. Sizes stay clear of the Add bar at 360 and in landscape.
- **Brand view.** In [landscape](844-en-category.jpg) the brand chip and filter count now share the toolbar row. In [portrait 360](360-en-category.jpg) the chip keeps its own row, so the first card titles sit just below the dock.
- **Home.** The category strip now ends in an explicit → scroll button. At [360](360-en-home.jpg) the hero pack and its arrow link sit above the dock, but no product name, price or add control does. Home is the heaviest page: 6,694 px tall at 390, with a cold first paint of about 1.6 s locally against 0.1–0.25 s elsewhere.
- **Menu.** In [landscape](844-en-menu.jpg) all six categories are visible with the language switch below, and no row starts inside the fade.
- **404.** The [360 page](360-en-404.jpg) shows Back To The Shop, Back Home, the contact link and the first two category tiles above the dock.
- **Checkout at 768.** The [tablet view](768-en-checkout.jpg) shows both the in-form Continue and the bar's Continue To Delivery at once.
- **Shop, landscape.** The [844 shop](844-en-shop.jpg) spends its first screen on header, title and filters. No product row is visible until a scroll.
- **Spot checks.** [SW Home](360-sw-home.jpg), [reduced EN Home](390-en-rm-home.jpg) and [reduced SW Checkout](390-sw-rm-checkout.jpg).

## Three remaining issues, ranked by impact

1. **No general enquiry route.** [Contact](360-en-contact.jpg) still gives a shopper without an order nowhere to ask a question. This is unchanged since R3 and waits on the owner.
   - **Fix:** enter verified WhatsApp and phone numbers. Put WhatsApp and Call above order support, labelled as general enquiries, and test the real destinations in EN and SW.
   - Until then, keep the truthful fallback.
2. **Short landscape first screens show chrome, not content.** At 844×390 the announcement, header and full-size H1 fill the first screen on [Shop](844-en-shop.jpg), [Track](844-en-track.jpg), [brand](844-en-category.jpg), Checkout and Contact. No product, form field or card is visible before a scroll.
   - **Fix:** below 500 px height, collapse the announcement after the first view, use the compact header and cap the H1 around 28 px.
   - **Verify:** the first product row on Shop, the Order Number field on Track and the first checkout field each start above y=390.
3. **Home is the slowest and least immediate page.** At [360](360-en-home.jpg) a shopper sees the hero pack and an unlabeled arrow link, but no product name or price above the dock. The page is about 6.7k px tall at 390, and its first cold paint was ~1.6 s locally against 0.1–0.25 s for every other surface.
   - **Fix:** move one "On the stand" item (name, price and add) directly under Shop All Products at widths ≤ 390, and preload only the hero image. Keep offscreen sections lazy, deferring their image decode until they approach the viewport.
   - **Verify:** largest paint under 0.5 s cold, and a price-carrying product above the dock at 360×640.

## What would bring each remaining surface to 9+

These are acceptance targets for another review, not guaranteed score changes.

|Surface|Next change and how to verify it|
|---|---|
|[Home](360-en-home.jpg)|Apply fix 3. Keep the new → strip button and the [reduced-motion layout](390-en-rm-home.jpg).|
|[Shop](844-en-shop.jpg)|Apply fix 2 for landscape. At 360, raise the first row so a price shows above the dock as well as the full title.|
|[Category / brand](360-en-category.jpg)|In portrait, move "Brand: Multix ×" into the toolbar row as landscape already does, so the first two complete cards (title and price) fit above the dock at 390. Keep removal a single 44 px tap.|
|[PDP](390-en-pdp.jpg)|Add a short path back beyond the category link (for example Shop › Housekeeping) on phones, and keep sizes clear of the bar.|
|[Cart page](390-en-cart.jpg)|Line feedback already exists (verified post-commit: highlighted count, ✓ by the updated price, status message). Remaining: slightly larger line photos so packs are recognisable, and at 360 show the Total So Far next to the pinned Checkout without a scroll.|
|[Checkout](768-en-checkout.jpg)|Hide the in-form Continue while the bar shows the same action (768). FLOW-A reports later-step labels ("Choose Your Area", "Continue To Payment", "Place Order") and a 12 px time-group clearance. Verify both at 360 in EN and SW. This review checked step 1 only.|
|[Track](844-en-track.jpg)|Apply fix 2. Bring Track Order above the dock at 360. Verify FLOW-A's failed-lookup actions (Check Your Details, Try Again, Need Help?); this review sent no POST requests.|
|Contact|Apply fix 1, then verify both destinations and the one-number fallback.|
|[Menu + language](844-en-menu.jpg)|Make the category grid a little denser on 360 so the shortcut tiles and all six categories show together, and add one product cue (for example a best-seller row) so the menu also helps buying.|
|[404](360-en-404.jpg)|The Contact row is already 44 px. Lighten the dense dark block at 360 (shorter intro, larger body text), and add a search field so a mistyped product link can be recovered directly.|

The cart drawer and Search are at 9.0.

## Comparison with the implementation reports

The scores above were committed in **`258c3623`** before any of the four reports was opened. Nothing in the score table changed afterwards. Reading the reports led to three post-commit fact checks (client-side only, loopback GETs) and corrections to three *descriptive* lines, disclosed in the last bullet.

|Surface|Their estimate|Mine|Where I agree / disagree|
|---|---:|---:|---|
|Checkout ([FLOW-A](../MOB-UX-R3-FLOW-A/REPORT.md))|8.6|8.6|**Agree.** We raised the same two points: findability (the bar names the current step's action) and feedback (a tap focuses Full Name, which I reproduced at 360/390/844, EN and SW). Their later-step labels and the time-group clearance were not re-tested here beyond step 1.|
|Track (FLOW-A)|8.6|8.4|**Partly.**<br>• Agree on findability and thumb reach: both fields are above the dock at 360 (555 vs 584, matching their figure).<br>• I also credited consistency, since the redundant badge is gone on phones.<br>• Not credited: first impression, purchase path and feedback rest on the failed-lookup flow (Check Your Details / Try Again). This review sent no POST requests, so I could not verify it. If it behaves as described, the feedback point is justified. In landscape the first screen is still header and title.|
|Home ([FLOW-B](../MOB-UX-R3-FLOW-B/REPORT.md))|8.8|8.4|**Disagree on size of gain.** Their measurement is right that R3's literal 360 target is met: the Multix pack and its arrow link sit above the dock (my capture agrees). I held thumb reach, presentation and purchase path because the only above-dock product action is an unlabeled image arrow, with no name, price or add. I held perceived performance at 7: their win is fewer initial image requests, but Home still measured ~1.6 s cold first paint and 6.7k px at 390, against 0.1–0.25 s on every other surface.|
|Menu (FLOW-B)|8.9|8.8|**Mostly agree.** Same first-impression gain (landscape rows clear the fade). Their extra purchase-path point I don't share: the menu is still a text list. They verified language and cart-count retention after switching. I did not re-test that, so I removed it from my to-do row.|
|404 (FLOW-B)|8.9|8.7|**Mostly agree.** Same presentation and purchase-path gains: category rows with images above the dock at 360. I held first impression and readability; the dark block is dense at 360. My original suggestion asked for a 44 px Contact row, but it is already one (328×44, checked post-commit), so I replaced that suggestion.|
|Shop ([CARDS](../MOB-UX-R4-CARDS/REPORT.md) / [BROWSE](../MOB-UX-R4-BROWSE/REPORT.md))|9.0 / 8.8|8.8|**Agree with BROWSE's total, not CARDS'.**<br>• I see full titles, as CARDS reports: 0/95 clipped, confirmed against the baseline's 14.<br>• But I would not give product presentation 10, nor a first-impression point. The [844 first screen](844-en-shop.jpg) still shows no product.<br>• BROWSE withheld readability only because its branch predated the card fix. After the merge that point is earned, which is where my +1 sits.|
|Category / brand (CARDS / BROWSE)|8.8 / 8.8|8.7|**Close.** I credited thumb reach for BROWSE's single landscape toolbar row. Neither of us credited feedback. Their extra first-impression point (and CARDS' presentation 10) I don't share: in portrait 360 the chip keeps its own row and the first titles sit below the dock.|
|Cart drawer (CARDS)|9.0|9.0|**Agree.** Both suggestions are complete at 360 in EN, SW and reduced motion. I did not exercise their two-item disclosure.|
|Cart page (CARDS)|9.0|8.8|**Partly.** Post-commit I confirmed their line feedback after +1: a highlighted count, a ✓ beside the updated line price and a "2 in cart" status ([screenshot](390-en-cart-plus.jpg)). That supports feedback at 9, which it already was, not 10. I don't share the first-impression point. Line photos are still small, as they also note.|
|PDP (BROWSE)|9.0|8.8|**Partly.** Agree on presentation: the 750ML pack fills its tile, and Zoom Photo is explicit. Not credited: first impression and findability. Phones still have only a "‹ Housekeeping" back link, with no wider trail.|

- **Laptop:** every report found zero reproducible differences, with Home motion explaining the raw counts. That matches my independent run against `0c216988`. FLOW-A's whole-site projection (1020 → 1027 from its own points) is consistent with my +16 once the other branches are included.
- **Corrections after reading (descriptive only, scores unchanged):**
  - Home: "no product above the dock" now reads "pack and link above the dock, but no name or price".
  - 404 and Cart: the to-do rows asked for things that already exist (the 44 px Contact row and the line feedback), so they were replaced.
  - Track and Checkout: those rows now say which reported behaviour I could not verify.

## Laptop verification

**Pass at 1440×900, DPR 1, against pre-Round-4 `0c216988`.** The baseline was a separate clean clone at that revision, built with `npm run build` on the same local Supabase variables. It was served on its own port alongside the candidate (`7a711cb2`). [`parity.mjs`](../MOB-UX-R2-LAPTOP/parity.mjs) ran unchanged with `PARITY_ONLY` set to the 1440 cases. It verified both served build IDs and counted original RGB pixels with zero tolerance.

|Case (1440×900)|Full page|Viewport|Repeats (old / new)|Settled|Transitions off|
|---|---:|---:|---:|---:|---:|
|EN Shop, PDP, drawer, Checkout, Contact|0 each|0 each|0 / 0 each|0 each|0 each|
|SW Shop|0|0|0 / 0|0|0|
|EN Home, motion on|1,057 (0 stable)|1,186|1,977 / 1,853|656|732|
|SW Home, motion on|918 (0 stable)|1,160|1,915 / 1,954|958|355|
|EN and SW Home, CSS animations and transitions off|**0**|**0**|0 / 0|n/a|n/a|

Home's moving hero changes between two captures of the same build, by more than the cross-build difference. "Stable" (changed between builds but not within either build's repeats) is 0 for both languages. The script exits with "needs review" because of those raw Home counts. The same control R3 used (CSS animations and transitions disabled, full page and viewport, EN and SW) matched exactly with 0 changes between repeats. No stable laptop regression reproduced.

All retained JPGs are linked above; there are 35, and the largest is 51 KB. This review covers local Chromium sessions, with simulated touch and no physical handset, live order or configured contact channel.
