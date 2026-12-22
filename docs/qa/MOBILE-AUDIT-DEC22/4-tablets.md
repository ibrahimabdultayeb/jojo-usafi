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

## Coverage and limits
Devices, languages, interactions, evidence and checks still needed.
