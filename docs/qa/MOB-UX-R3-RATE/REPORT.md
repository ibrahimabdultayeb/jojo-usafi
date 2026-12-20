# Round 3 mobile storefront review

**1006/120 → 1020/120**, or **8.3833 → 8.5000 out of 10** to four decimals. Category and brand browsing gained the most. Search remains the only surface at 9.0. The owner has yet to configure direct contact.

## Scores

[Round 2](../MOB-UX-R2-RATE/REPORT.md) → Round 3. Each whole-number rating carries 1/120 of the site mean. The fractions above are exact. Page links show 390×844 EN.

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
|[Shop](390-en-shop.jpg)|8→8|8→9|9→9|9→9|8→8|8→9|8→9|9→9|8→8|8→8|**8.3→8.6**|
|[Category / brand](390-en-category.jpg)|8→8|8→9|9→9|8→8|7→8|7→8|8→9|8→8|7→9|8→8|**7.8→8.4**|
|[Search](390-en-search.jpg)|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|9→9|**9.0→9.0**|
|[PDP](390-en-pdp.jpg)|8→8|8→9|8→8|9→9|8→9|8→8|9→9|8→9|8→9|9→9|**8.3→8.7**|
|[Cart drawer](390-en-drawer.jpg)|9→9|9→9|9→9|9→9|9→9|9→8|9→9|8→9|9→9|9→9|**8.9→8.9**|
|[Cart page](390-en-cart.jpg)|8→8|9→9|9→9|9→9|8→8|8→8|9→9|8→9|9→9|9→9|**8.6→8.7**|
|[Checkout](390-en-checkout.jpg)|8→8|9→9|8→8|9→9|8→8|8→8|9→9|8→8|9→9|8→8|**8.4→8.4**|
|[Track](390-en-track.jpg)|8→8|9→9|8→8|8→8|8→8|7→7|8→8|8→8|8→8|9→9|**8.1→8.1**|
|[Contact](390-en-contact.jpg)|7→7|8→8|8→8|8→8|8→8|7→7|6→6|7→7|8→8|9→9|**7.6→7.6**|
|[Menu + language](390-en-menu.jpg)|8→8|9→9|9→9|9→9|9→9|8→8|8→8|9→9|9→9|9→9|**8.7→8.7**|
|[404](390-en-404.jpg)|8→8|9→9|9→9|9→9|8→8|8→8|8→8|8→8|9→9|9→9|**8.5→8.5**|

**Contact as delivered scores 7.6.** With verified WhatsApp and Call actions in both languages, I estimate 8.8 (9/9/9/9/9/8/9/8/9/9). That branch is untested and excluded from the average.

## Evidence

Scored before consulting the Round 3 implementation reports. Production build of local setup `a234443217acc466d213513edf96d494070ca913` with local Supabase at 127.0.0.1:54321. Chromium touch at DPR 1, 360×640, 390×844, 412×915, 844×390 and 768×1024. All twelve EN surfaces and SW Home, Shop, PDP, Checkout and Contact at every size, repeated at 390×844 with reduced motion. The proof banner occupied space but did not affect the ratings. Browser-local cart and form examples, loopback GETs only. No orders submitted. Speed scores reflect local interaction, without network throttling.

- **Cards and brand.** The [360 grid](360-en-cards.jpg) gives scent a separate line. At the [old overlap position](360-en-overlap.jpg) and in [landscape](844-en-overlap.jpg), the brand sits in its own controls row clear of the product text. Across 95 EN products, 14 first lines overflowed at each portrait phone width, all Multipurpose Detergent or Liquid Laundry Detergent. None of the final span widths overflowed. No first-line clipping at 768 or 844. [SW reduced motion](390-sw-rm-shop.jpg) shows how little space remains for the product type.
- **Product.** The choice on [360](360-en-pdp.jpg) ends at y=556 with Add at 575. In [landscape](844-en-pdp.jpg) the sizes end at 293 with Add at 325. [412](412-en-pdp.jpg) and [768](768-en-pdp.jpg) have inline actions. Switching to [750ML](360-en-variant.jpg) updated the URL and price, though the tall pack looks very small. [SW](360-sw-pdp.jpg) and [reduced motion](390-en-rm-pdp.jpg) kept both choices visible. Four scrolls each on Home, Shop and PDP produced zero simultaneous bottom bars in 2,165 frames.
- **Drawer.** At [360](360-en-drawer.jpg) the 391 px list gets 318 px. The chevron helps, but the second suggestion starts with a partial add target and its price out of sight. [Scroll to the end](360-en-drawer-end.jpg) to see the price. [Adding Lime Fresh](360-en-added.jpg) changed the subtotal from TSh 41,200 to 82,800. Both rows fit immediately at 390. Landscape [uses two columns](844-en-drawer.jpg). Feedback improves while product presentation loses a point for the incomplete row.
- **Cart.** The duplicate Continue Shopping button from Round 2 is gone, leaving one clear return route. The summary still competes for space with the checkout action.

## Three remaining issues, ranked by impact

1. **No general enquiry route.** [Contact](360-en-contact.jpg) leaves a shopper who has no order with no way to ask a question. The owner should enter verified numbers. Put WhatsApp and Call ahead of order support and test the actual destinations in both languages. Until then keep the truthful fallback.
2. **Checkout points to a later step.** On [360 in English](360-en-checkout.jpg) and [Kiswahili](360-sw-checkout.jpg) the disabled bar asks for an area while only Details is available. Keep the subtotal, show the next action for the current step and focus the first incomplete field on tap. Offer area selection when Delivery opens.
3. **Long card names still lose the product type.** The scent is readable, but “Liquid Laundry Det…” still asks the shopper to guess. Allow two lines for the product type when needed plus one full scent line. Align prices and add buttons at the row bottom. Verify all 95 cards at 360 and 390 with the complete type, scent and size visible.

## What would bring each remaining surface to 9+

These are acceptance targets for another review, not guaranteed score changes.

|Surface|Next change and how to verify it|
|---|---|
|[Home](360-en-home.jpg)|Tighten the gap above the product cluster so one pack and its link fit above the dock at 360. Make the partially visible category strip clearly scrollable. Keep the [reduced-motion section](390-en-rm-need.jpg) short and defer offscreen image work.|
|Shop|Apply fix 3. At 360, give the first row enough room to show the product names sooner by reducing the space above Filter & Sort. Keep both columns easy to compare.|
|[Category / brand](360-en-brand.jpg)|Apply fix 3. Keep the brand chip inside the toolbar. In landscape the sticky area ends at y=172 of 390. Combine the selected brand with the filter count on short screens so a whole card can fit below it. Keep removal a single 44 px tap.|
|PDP|Preserve the new size clearance. Make the zoom action explicit and trim transparent margins on narrow pack photos. Check the smaller bottle at 360 without moving either price beneath Add.|
|Cart drawer|Fit both complete suggestions at 360 by shortening the delivery copy or use a labelled control that reveals the second row. No partially exposed plus or hidden price. Keep Checkout pinned.|
|[Cart page](360-en-cart.jpg)|Retain the aligned stepper and price. Distinguish the subtotal from pending delivery in the pinned bar and give quantity changes visible feedback on the affected line.|
|Checkout|Apply fix 2. On the [time picker](390-en-time.jpg), scroll the open group clear of the subtotal. Preserve the untouched time default and field clearance.|
|[Track](360-en-track.jpg)|Remove the redundant tracking badge, bring both fields above the dock, and put the help link beside the order-number hint. Give an invalid lookup a clear retry path.|
|Contact|After fix 1, verify both destinations, label the general enquiry route clearly and separate it from existing-order help. Check fallback behavior when only one number is present.|
|[Menu + language](844-en-menu.jpg)|Reduce vertical gaps so the fade begins after the first complete category row in landscape. Retain the [selected language and cart count](390-en-language.jpg) after switching.|
|[404](360-en-404.jpg)|Condense the recovery block, give Contact a full 44 px row and surface at least one useful category link before the dock. Keep Shop as the primary route.|

Search reached 9.0. The [360 results](360-en-search.jpg) distinguish size, price and quantity, and [recent searches](390-en-recent.jpg) kept the newest five terms after six adds.

## Comparison with the implementation reports

Scores were committed in `522f5b82` before either report was read.

- [Product report](../MOB-UX-R3-PRODUCT/REPORT.md) — I agree on brand clearance, sizes and the missing duplicate Add. In a separate EN sweep at 72 positions per width plus the 390 reduced-motion repeat, the 44 px chip stayed inside the sticky controls at **432/432 positions**. Tapping it cleared the brand in all six runs. The larger 5LT image is an improvement. The narrow 750ML pack still needs a clearer way to inspect it.
- [Cards report](../MOB-UX-R3-CARDS/REPORT.md) — I agree the scents are preserved and the drawer price clears the subtotal at the end of the list. I would qualify the title result. The outer heading fits, but 14 inner family labels still truncate at 360, 390 and 412. The drawer cue helps discovery without making the second price visible on arrival. Those distinctions explain the remaining deductions.

Language and motion spot checks include [SW Home](360-sw-home.jpg), [SW Contact](360-sw-contact.jpg), [reduced SW Checkout](390-sw-rm-checkout.jpg) and [reduced EN category](390-en-rm-category.jpg). All 102 required page, size and motion combinations produced captures. Only linked images are retained.

## Laptop verification

**Pass at 1440×900 EN, DPR 1.** The local setup branch is the integration reference. It fast-forwarded this worktree to `a2344432`, so the source was identical by design. I tested against a separate production build of that revision and also against the teams’ earlier local reference `5910f3cd` to check for Round 3 regressions. The [Round 2 comparison script](../MOB-UX-R2-LAPTOP/parity.mjs) verified served build IDs. It counted original RGB pixels without masks.

|Surface|Current setup|Pre-Round 3|
|---|---|---|
|Shop, PDP, drawer, Checkout and Contact|0 differences each|0 differences each|
|Home full page, motion on|1,452 changed, 1 after repeat exclusion|1,334 changed, 0 after repeat exclusion|
|Home full page and viewport, CSS motion disabled|0|0|

Home's moving hero changed within builds too. The paired full-page repeats changed 2,031 and 2,191 pixels against setup, and 2,090 and 1,997 against the earlier revision. The raw motion runs flagged Home. A separate control with both animations and transitions disabled matched exactly, including repeats. No stable visual regression reproduced.

All 45 retained JPGs are linked and the largest is 71,483 bytes. This review covers local Chromium sessions, with simulated keyboard clearance and no live order, physical handset or configured contact-channel test.
