# Mobile audit 4 · Tablets, foldables and sideways phones

Jojo Usafi customer website · 22 December 2026 · Local production build

## Five priorities
Ranked by the effect on a customer trying to buy something.

## Layout by width
Current layout and suggested changes at each switch.

## Findings
### T1 · Turning the tablet throws away an unfinished brand filter

**High · bug · M**

**Shop → Filter & Sort.** 768×1024 ↔ 1024×768 and 834×1194 ↔ 1194×834.

1. Open Shop. In Filter & Sort tick Multix. Leave the sheet open.
2. Turn sideways. Turn back and reopen the sheet. Repeat after applying the brand first.

**Observed.** The sheet closes. The wider toolbar has categories and sort but no way to tick brands. Back in portrait, Multix is unchecked and the local count is back to 95 from 8. A brand applied before the turn survives. The lost work is the pending choice.

**Expected and fix.** Keep the choices until the shopper applies, clears or cancels them. Make the brand picker available at both widths. Move its pending values above the sheet, reuse them when the presentation changes and restore focus to the appropriate control. Check `src/components/shop/ShopSheet.tsx` (the 1024px listener and open handler) and `ShopControls.tsx`.

[Checked](4-tablets/T1-checked.jpg) · [After turning](4-tablets/T1-wide.jpg) · [Back in portrait](4-tablets/T1-return.jpg)

### T2 · Rotating mid-list loses the product in view

**High · bug · M**

**Shop, All Products.** 768×1024 → 1024×768 and 834×1194 → 1194×834.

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
