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
