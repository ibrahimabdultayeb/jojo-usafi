# Mobile audit 4 · Tablets, foldables and sideways phones

Jojo Usafi customer website · 22 December 2026 · Local production build

**Fix the checkout overlap first.** At 768×1024 a tap at the centre of Place Order landed on the footer’s All Products link. This happened in both languages. [See the two labels on the same button](4-tablets/T4-payment.jpg).

## Five priorities

| Order | Finding | What a shopper experiences | First change |
| --- | --- | --- | --- |
| 1 | **T4 · Critical** | A tap on Place Order can go to Shop. | Put the checkout bar above the footer and test the whole tap area. |
| 2 | **T5 · High** | Editing delivery shows both Continue and Place Order. | Tie both actions to the open step. |
| 3 | **T6 · High** | A sideways phone asks for the next step before showing the first field. | Shorten the top of Cart and Checkout. |
| 4 | **T1 · High** | A turn discards a pending brand choice and hides the picker. | Keep the pending choices and offer brand filtering at both widths. |
| 5 | **T2 · High** | The item being read disappears from view when the grid changes. | Keep the same SKU in view across rotation. |

## Layout by width

These are measured switches, with proposed changes for touch screens. Width and height are CSS pixels. The header menu button remained available across the sweep. The bottom navigation hides when scrolling down and gives way to checkout or product actions where appropriate.

| Width or shape | What opens now | What would work better |
| --- | --- | --- |
| Closed foldable, 344 | Two small cards, search button and bottom navigation | Keep two columns with a dedicated price row. |
| 600–639 | Stacked hero, two columns, single-column product details | Keep the large controls and shorten the stacked hero. |
| 640–699 | Product detail splits into two columns. Shop still has two. | Keep the gallery together. Allow the copy to determine when it splits. |
| 700–767, including 712 and 744 | Prices beside hero text, bottom navigation, two large cards | Try three cards where names, prices and 44px controls fit. |
| 768–1023 | Inline search, menu button, no dock, two Shop cards and a filter sheet | Use three cards, reduce photo height on short tablets and keep the sheet. |
| 1024–1199 | Four cards, sort on its own row, no brand picker, full checkout form | Keep brand selection and zoom. Keep the current checkout step visible. |
| 1200–1279 | Home price list returns. Shop still has four cards. | Keep the price list stable and combine filter and sort controls where they fit. |
| 1280–1366 sampled | Five cards with sorting on the same row | Keep five where labels fit, with larger touch targets. |
| Sideways phones, 667–932 wide and 375–430 high | Compact horizontal product cards below tall page introductions | Use height to shorten introductions so a card or field shows immediately. |

## Findings

Each issue was reproduced at least twice. Sizes below identify tested cases. Work estimates are **S** for a small local adjustment, **M** for coordinated changes across components or layouts, and **L** for a larger redesign. Screenshots show local test content. The announcement, stock, prices and fees are not live business information.

### T1 · Turning the tablet throws away an unfinished brand filter

**High · bug · M**

**Shop → Filter & Sort.** 744×1133 ↔ 1133×744, 768×1024 ↔ 1024×768, 800×1280 ↔ 1280×800, 820×1180 ↔ 1180×820 and 834×1194 ↔ 1194×834. Includes Kiswahili at 768.

1. Open Shop. In Filter & Sort tick Multix. Leave the sheet open.
2. Turn sideways. Turn back and reopen the sheet. Repeat after applying the brand first.

**Observed.** The sheet closes. The wider toolbar has categories and sort but no way to tick brands. Back in portrait, Multix is unchecked and the local count is back to 95 from 8. A brand applied before the turn survives. The lost work is the pending choice.

**Expected and fix.** Keep the choices until the shopper applies, clears or cancels them. Make the brand picker available at both widths. Move its pending values above the sheet, reuse them when the presentation changes and restore focus to the appropriate control. Check `src/components/shop/ShopSheet.tsx` (the 1024px listener and open handler) and `ShopControls.tsx`.

[Checked](4-tablets/T1-checked.jpg) · [After turning](4-tablets/T1-wide.jpg) · [Back in portrait](4-tablets/T1-return.jpg)

### T2 · Rotating mid-list loses the product in view

**High · bug · M**

**Shop, All Products.** 744×1133 → 1133×744, 768×1024 → 1024×768, 800×1280 → 1280×800, 820×1180 → 1180×820 and 834×1194 → 1194×834. Includes Kiswahili at 768.

1. Scroll until the eleventh item, Bubbles Shower Gel Bubblegum in this catalogue, is in the middle of the screen.
2. Turn sideways without touching the list. Wait for the tiles to settle.

**Observed.** At 768 the card started 339px from the top. At 1024 it was 1,383px above it, even its bottom was 984px above the screen. The shopper now sees unrelated detergents. At 834 the card moved from +408px to −1,403px. The item remains in the catalogue.

**Expected and fix.** Keep the same item in view. Remember the first fully visible product’s SKU and its distance below the toolbar. After the columns change, restore that item once the new row heights settle. Avoid moving a shopper who has resumed scrolling. Check `src/components/product/ProductGrid.tsx` and `src/components/shop/ShopReturn.tsx`.

[Reading the shower gel row](4-tablets/T2-reading.jpg) · [After rotation](4-tablets/T2-rotated.jpg)

### T3 · Shop jumps straight from two oversized cards to four narrow ones

**Medium · design glitch · M**

**Shop, including the category and brand grids.** 744×1133, 768×1024, 800×1280, 820×1180, 834×1194, 960×600. Boundary pair on All Products at 1023×960 and 1024×960.

1. Open Shop, Laundry Care or Multix. Compare how many products you can price at a glance with the three-card Featured shelf on Home at 768.
2. Open All Products at 960×600. Compare 1023 and 1024 at the same 960px height.

**Observed.** At 960 the first two cards are 452×652px each. The price row starts 951px down. Only the tops of the bottles show on entry. At 1023 a card is 484px wide. One more pixel of screen width halves it to 226px and pushes the grid start down from 360px to 566px. The separate full-width sort row uses much of the space gained.

**Expected and fix.** Use the middle widths for comparison. Try three columns once three readable cards fit, keep shorter image areas on shallow screens, and put sorting alongside filters when there is room. Check the `shop` exception in `src/components/product/ProductGrid.tsx`, plus `src/components/shop/ShopControls.tsx` and `shop.css`. Check price and quantity alignment with three columns.

[960×600](4-tablets/T3-landscape.jpg) · [1023×960](4-tablets/T3-1023.jpg) · [1024×960](4-tablets/T3-1024.jpg)

### T4 · A footer link takes taps meant for Place Order

**Critical · bug · M**

**Checkout → Payment, over the footer.** 768×1024 in English and Kiswahili as Payment opens. Also 844×390 in English after scrolling the footer behind the bar. The overlap depends on scroll position and order length.

1. Add one Multix Lemon Fresh 5LT. Complete Details and Delivery with local test values, choose the first available area and continue to Payment.
2. At 768 leave the page where it lands. At 844 scroll until the first Shop link in the footer lines up with the button. Inspect the centre of the blue button with order submission blocked.

**Observed.** Even after waiting for motion to finish, “All Products” shows through “Place Order”. At (444, 990) the tap went to the Shop link in both runs, including “Bidhaa Zote” at `/sw/shop` in Kiswahili. At (482, 356) in landscape it hit `/shop` twice. The test recorded the actual tap recipient and cancelled the click before navigation or submission. Some other parts of the button remain reachable.

**Expected and fix.** The entire blue control must belong to checkout. The bar sits inside a main region at layer 0. Its own layer 50 cannot put it above positioned links outside that region. Mount the bar beside main, above the footer and below dialogs. Test the centre and edges while scrolling through every footer row. Check `src/views/StorefrontLayout.tsx`, `src/components/checkout/CheckoutBar.tsx` and the positioned links in `src/app/globals.css`.

[Payment](4-tablets/T4-payment.jpg) · [Malipo](4-tablets/T4-malipo.jpg) · [Sideways](4-tablets/T4-sideways.jpg)

### T5 · Editing delivery leaves two conflicting next actions

**High · usability · S**

**Checkout → Payment → Edit Delivery.** 344×882, 712×853, 744×1133, 768×1024, 834×1194, 960×600, 667×375, 844×390 and 932×430. Both languages at 768 and 844.

1. Reach Payment, choose Edit beside Delivery and change the street. Leave the field.
2. Compare the button at the end of the open step with the fixed bottom button.

**Observed.** The form says Continue. The fixed button is already enabled and says Place Order. At 844 it can be the only next action visible. In Kiswahili the two actions are Endelea and Weka Agizo. No order was sent.

**Expected and fix.** While editing, give both buttons the same job and wording, such as Return to Payment. Reserve Place Order for review. In `src/views/CheckoutView.tsx`, let the open step determine `barStep` even when both earlier steps were previously completed. Share the action with `CheckoutBar.tsx`.

[Competing actions](4-tablets/T5-edit.jpg) · [Kiswahili](4-tablets/T5-sw.jpg) · [Short screen](4-tablets/T5-short.jpg)

### T6 · Sideways checkout asks the customer to continue before showing a field

**High · usability · M**

**Cart and Checkout → Your Details.** 667×375, 844×390 and 932×430, including 844×390 in Kiswahili.

1. Add one item. Open the full Cart, then Checkout. Start at the top with the announcement showing.
2. Look for the item name in Cart and the full name field in Checkout before scrolling.

**Observed.** On the shorter screens most of the cart item sits below the fixed checkout action. Checkout shows the heading, progress and Continue to Delivery, with no editable field. Full Name starts at 447px on the 375px screen and at 475px on the other two. The fixed bar starts at 306, 321 and 361px respectively. Scrolling reveals the fields.

**Expected and fix.** Show the item and at least the first field before asking the shopper to proceed. For short landscape screens reduce the space around breadcrumbs, heading and progress, and collapse repeat instructions. Keep the total visible and reserve the bar’s actual height. Check `src/views/CartView.tsx`, `src/views/CheckoutView.tsx` and `src/components/checkout/CheckoutBar.tsx`.

[Cart](4-tablets/T6-cart.jpg) · [Checkout](4-tablets/T6-checkout.jpg) · [Kiswahili](4-tablets/T6-sw.jpg)

### T7 · Delivery areas and sort options are small touch targets

**Medium · usability · S**

**Delivery Area in Checkout on all sizes listed under Coverage.** Also Shop → Sort on 1024×768, 1024×1366, 1133×744, 1180×820, 1194×834, 1280×800 and 1366×1024.

1. Continue to Delivery and open the area list. On a wide tablet open the Shop sort list as well.
2. Compare the actual selectable rows with the 44px menu buttons.

**Observed.** The selector is 38px tall. Consecutive choices use 34px rows with 13px text, including local delivery fees. There is no larger surrounding label to tap for each row. A mistaken area changes the total.

**Expected and fix.** Use at least 44px for both the field and each choice and at least 14px type. Keep a scrollable list above the fixed bar. Add a touch size to `src/components/ui/GlideSelect.tsx` and `GlideSelect.css` for these storefront uses. The default medium size sets all three measurements.

[Delivery areas](4-tablets/T7-area.jpg) · [Sort menu](4-tablets/T7-sort.jpg)

### T8 · Turning at Payment sends the shopper back up the form

**Medium · bug · M**

**Checkout, Payment open.** 768×1024 → 1024×768 and 834×1194 → 1194×834.

1. Fill the first two steps, continue to Payment and let scrolling stop.
2. Turn the tablet sideways, then upright again without further scrolling.

**Observed.** The wide page expands the earlier steps and keeps the old scroll distance. The payment choices move off screen while phone, email and delivery fields reappear. The entered values and selected area survive. Turning back restores the payment step.

**Expected and fix.** Keep the current field or step heading below the header on a layout change. Watch the 1024px switch in `src/views/CheckoutView.tsx` and coordinate focus and scroll with `src/components/checkout/KeepFieldVisible.tsx`. Preserve the existing form values.

[Payment](4-tablets/T8-payment.jpg) · [After turning](4-tablets/T8-turned.jpg) · [Back upright](4-tablets/T8-return.jpg)

### T9 · Controls fill the first sideways screen in Shop and Track Order

**Medium · usability · M**

**Shop, Laundry Care and Multix.** 667×375, 844×390 and 932×430. **Track Order.** 667×375 and 844×390. Includes Kiswahili at 844×390.

1. Enter each page from the top with the announcement visible. Look for a product you can compare or the field for an order number.
2. Scroll down once. Check the same area again.

**Observed.** At 667 the dock starts at 319px, above the first Shop card at 356px. At 844 the cards start at 360px with only 30px left. Even at 932 the first row of prices is off screen. Track Order starts its input at 341px behind the 667 dock, or at 389px on the 390px screen. The compact product cards work well once scrolled into view.

**Expected and fix.** Fit one identifiable item and its price, or the complete order-number field, on entry. Use a compact back link in place of a separate breadcrumb row, shorten vertical padding and put the count beside the filters. Check `src/views/ShopView.tsx`, `src/components/shop/shop.css`, `src/views/TrackOrderView.tsx` and `src/components/layout/MobileDock.tsx`.

[Shop](4-tablets/T9-shop.jpg) · [Brand](4-tablets/T9-brand.jpg) · [After scrolling](4-tablets/T9-after-scroll.jpg) · [Track Order](4-tablets/T9-track.jpg)

### T10 · The same tablet loses photo zoom when turned sideways

**Medium · usability · S**

**Product photo.** 1024×768, 1024×1366, 1133×744, 1180×820, 1194×834, 1280×800 and 1366×1024.

1. On the Multix Lemon Fresh 5LT product page, tap the photo at 768×1024. Close the viewer.
2. Turn to 1024×768 or load at a listed size. Tap the same photo.

**Observed.** Narrow layouts open the full-screen viewer. On the wider touch screens the same tap opens nothing. Shoppers lose their way to enlarge a pack label as soon as the page switches to its wide design.

**Expected and fix.** Keep a visible Zoom photo action and the tap target available on touch devices. Remove the width-only hiding rule from `src/components/product/PhotoZoom.tsx` and check `pdp-mobile.css`. Keep the close control and Escape support.

[Zoom at 768](4-tablets/T10-zoom.jpg) · [After tapping at 1024](4-tablets/T10-wide.jpg)

### T11 · The size pictures are detached from the main product image

**Medium · design glitch · S**

**Multix Lemon Fresh 5LT product page.** 712×853, 744×1133, 768×1024, 800×1280, 820×1180, 834×1194 and 960×600. Also reproduced in Kiswahili at 768×1024.

1. Open the product at the top of the page. Compare the left picture column with the price and delivery information on the right.
2. Find the two smaller images for the available pack sizes. Scroll if needed.

**Observed.** At 834 the main frame ends at 591px and the thumbnails start at 1,081px. The blank 490px separates controls that belong together. The gap is 546px at 768. The information column sets the height of the whole first row. Scrolling moves the sticky image closer, so this is most apparent on entry.

**Expected and fix.** Place the main image and thumbnail list together with a small gap, aligned to the top of the information panel. In `src/views/ProductView.tsx` group the frame and thumbnails in a single gallery column and constrain the sticky part in `src/components/product/pdp-mobile.css`.

[834×1194 gallery](4-tablets/T11-gap.jpg)

### T12 · Prices in the same row do not line up on the closed foldable

**Low · design glitch · S**

**Shop at 344×882.** Open All Products with an empty cart. Compare the two first-row Multix sizes before tapping either plus button.

**Observed.** The first price wraps above its plus button while the second sits beside it. The measured price positions are 577px and 617px. The same pair aligns at 712×853.

**Expected and fix.** Align both prices so people can compare sizes without hunting for the second price. Below the width where the longer price fits, reserve a full price row in both cards. Check `src/components/product/ProductCard.tsx` and the paired-card rules in `mobile-card.css`. Preserve the 44px add buttons.

[Closed foldable](4-tablets/T12-prices.jpg)

### T13 · Shop by Need changes the shopper’s selection on rotation

**Medium · bug · M**

**Home → Shop by Need, normal motion.** 768×1024 → 1024×768 in English and Kiswahili, 834×1194 → 1194×834, 667×375 → 375×667 and 844×390 → 390×844.

1. Scroll to the pinned section. Tap Next once to choose Kitchen, card 2 of 5.
2. Wait for the transition to end. Turn the device without scrolling or tapping again. Wait two seconds.

**Observed.** On the tablets Kitchen becomes Washroom, card 3. On the phones it returns to Laundry, card 1. At 768 the scroll distance stayed at 1,615px while the section moved under it. The shopping link changed with the card.

**Expected and fix.** Keep the selected category and its link through rotation. In `src/components/home/NeedCarousel.tsx`, remember the visible card before resize and recalculate its position after the pinned section settles. Respect reduced motion and leave ordinary scrolling alone.

[Kitchen](4-tablets/T13-kitchen.jpg) · [After turning](4-tablets/T13-washroom.jpg) · [Kiswahili](4-tablets/T13-sw.jpg) · [Phone turned upright](4-tablets/T13-upright.jpg)

### T14 · The Home price list disappears at a common tablet width

**Medium · design glitch · M**

**Home hero.** Boundary pairs 699×960 / 700×960, 1023×960 / 1024×960 and 1199×960 / 1200×960. The missing list also affects 1024×768, 1133×744, 1180×820 and 1194×834.

1. Open Home at 1023px wide and look for the three product prices beside the headline. Increase width to 1024. Repeat at 1199 and 1200, keeping height at 960.
2. Compare the first screen with the transition at 699 and 700.

**Observed.** At 1024 the text list disappears, leaving only the image links. It returns below the headline at 1200. The hero height changes from 953 to 600px, then from 600 to 745px. At the earlier switch the stacked version drops from 1,153 to 843px as the price list moves beside the copy. These jumps also move the sections below.

**Expected and fix.** Keep the approved blue scene, separate product cutouts and pedestal alignment. Give the three product links and prices a consistent home beside the copy or in a compact row below the scene. Size that row to the available space. Check `src/components/home/Showroom.tsx` and `src/views/showroom.css`.

[699](4-tablets/T14-699.jpg) · [700](4-tablets/T14-700.jpg) · [1023](4-tablets/T14-1023.jpg) · [1024](4-tablets/T14-1024.jpg) · [1199](4-tablets/T14-1199.jpg) · [1200](4-tablets/T14-1200.jpg)

### T15 · Wide tablets get small search and footer controls and tiny pack details

**Medium · usability · S**

**Search, footer and cart drawer.** 1024×768, 1024×1366, 1133×744, 1180×820, 1194×834, 1280×800 and 1366×1024.

1. Type “multix” into the header. Find the clear button. Scroll to the Home footer and compare the height of the Shop links.
2. Add a Multix pack and open the cart drawer. Check the brand and pack size.

**Observed.** The clear button measures 36×36px. The All Products footer link is 34px tall. The drawer prints the brand at 10px and the size at 12px. The small size is especially hard to check when two similar packs are in the cart.

**Expected and fix.** Keep at least 44×44px for the actual touch controls and 14px for pack identification, even with the desktop layout. Adjust `src/components/layout/Header.tsx`, the footer link rules in `src/views/showroom.css` and `src/components/cart/CartDrawer.tsx`.

[Clear search](4-tablets/T15-search.jpg) · [Footer links](4-tablets/T15-footer.jpg) · [Drawer labels](4-tablets/T15-drawer.jpg)

## Coverage and limits

**Build and safety.** Merged the latest setup branch by fast-forward to `a57e32ce4468d2f6532a021b676c068cb0b2850f`. The search vocabulary check passed with `--check`. Next.js built successfully with existing warnings and ran in production mode with the local staging configuration. The local helper and response security policy both pointed at `127.0.0.1:54321`. The test browser allowed the local app and Supabase origins only. The server on port 3404 was stopped and the port checked. No application edits, deployment or push.

**Test matrix.** Chromium with touch, a coarse pointer, no hover and one CSS pixel per screenshot pixel. Each page set ran in a fresh context twice, once with normal motion and once with reduced motion. The English sizes were as follows.

- Tablets upright — 600×960, 744×1133, 768×1024, 800×1280, 820×1180, 834×1194, 1024×1366.
- Tablets sideways — 960×600, 1133×744, 1024×768, 1280×800, 1180×820, 1194×834, 1366×1024.
- Foldables — 344×882 and 712×853. Sideways phones — 667×375, 844×390 and 932×430.
- Kiswahili ran at 768×1024 and 844×390. The 42 runs reached the payment options. Desktop layouts show the three parts of Checkout together.

**What was checked.** Home hero, category links, brands, Shop by Need, Featured, Surfex, ordering steps, closing panel and footer. Shop, Laundry Care, Multix, filters, sort, product gallery, search, menu, cart drawer, Cart, all three checkout steps, Track Order, Contact and 404. Extra checks covered language selection, empty cart, no results, contact disclosures, delivery times, multi-item drawers and rotating with a search, filtered list or form open. A first attempt to open Contact by changing only the page fragment did not return a page response. A direct load confirmed the issue form and delivery areas. The Kiswahili apply button was checked separately after a test selector missed the translated label.

**Evidence.** The sweep used 10px steps from 600 to 1200 at 960px high with additional samples on and around layout switches, including 639/640/641, 699/700/701, 767/768/769 and 1023/1024/1025. In all, 124 widths across eight page types included extra checks near 1280. No page-wide horizontal overflow was measured. Horizontal category and brand tracks were checked separately from the page. Screenshots were taken at the visible scroll position after settling. I reviewed individual images and grouped screenshots, and checked suspect areas with fresh visits, geometry or tap tests. Decorative clipping and off-screen animation starting positions were excluded.

**What held up.** Folding between 344 and 712 retained the pending brand choice, local name, address and area. A brand applied before rotating stayed active in English. The tested hero product links worked by touch. In sampled drawers Escape restored focus to the cart opener and the page responded to a swipe again. No need for an extra brand-loop control surfaced. Keep the approved product cutouts, genuine brand marks and reduced-motion support.

**Additional screenshots.** [Open foldable](4-tablets/fold-open.jpg) · [Featured shelf](4-tablets/home-featured.jpg) · [Menu](4-tablets/menu.jpg) · [Category](4-tablets/category.jpg) · [Filter in Kiswahili](4-tablets/filter-sw.jpg) · [Four-item drawer](4-tablets/drawer-landscape.jpg) · [Contact](4-tablets/contact-sw.jpg) · [404](4-tablets/404-sw.jpg)

**Not tested.** Real devices, the fold hinge, Safari, physical keyboards or virtual keyboard occlusion, browser chrome and safe-area changes, screen readers, cellular speed, forced network failures and signed-in sessions. Rotation was simulated by changing viewport size. No final order, payment, complaint, real order lookup, external WhatsApp handoff or live-site visit was made. The local Contact page had no published contact channels. The walkthrough used representative products and categories. It did not cover every SKU, every stock condition or every combination of filters.

**First retest after repairs.** Repeat T4 with one and several items in both languages. Move the footer through the entire fixed bar, confirm that every sampled point belongs to the checkout button, then repeat T5 and rotate at Payment.
