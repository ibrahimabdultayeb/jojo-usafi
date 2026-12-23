# New phone & tablet shop: design notes

*22 December 2026, revised 23 December after the owner's feedback, again later that day after the Lead's changes to the shop (see "The Lead's shop changes" below), and once more for the owner's quantity adjuster (see "The quantity adjuster on every card") · Design Critic · mockup for the owner's approval. Nothing in `src` has changed by this mockup.*

## How to look at it

Open `index.html` in this folder; it works offline, straight from disk. On the left you choose:

- **Device:** phone 360×800, iPhone 390×844, tablet 820×1180, tablet sideways 1180×820 and **laptop 1440×900** (to judge the shop's paging and grid controls on a PC). A small phone (320×568) and a large phone (430×932) are there too.
- **Language:** English or Kiswahili.
- **Show:** the new design, today's site ("Now"), or both side by side.
- **Screen:** Home, Shop, Filter & Sort, Product page, Search, Menu, Cart drawer, Cart, the three Checkout steps, Order Received, Track Order and Contact.
- **Home top section:** Version A (recommended) or Version B. This option appears only when Home is chosen.
- **Motion:** normal or reduced.

Everything inside the frame works. You can tap between screens, swipe the rows, choose a size on a card and watch the price change, add to cart, open and close the menu, search and cart, and scroll normally. "Empty the cart" resets it.

"Now" uses the 22 Dec audit screenshots. Where the audit has none (1180×820, and Kiswahili at 360 and 820), it uses captures of today's site taken the same way, labelled under the frame. Today's site was not captured at laptop size, and "Now" says so.

## Owner's feedback of 23 December, and what changed

| The owner said | What the mockup does now |
|---|---|
| "The arrows in the category [tiles are] overlapping with the image, no need for the image … use the arrow animation … very smooth … the hover area needs to be toned down … a bit slower, for both pc and mobile." | **Every category tile** (Home, menu, search) has **no product photo**: number, name, and the site's **ArrowSwap** (one arrow leaves up-right as a second one arrives). Each part has its own grid cell, so nothing can overlap, at 320 or in Kiswahili. The arrow plays **once, forward only, 620 ms, cubic-bezier(.45,0,.2,1)**. It plays **never on leave, never on load, and never restarts while playing**. **Mouse:** only the arrow plus 9 px around it triggers it, after 80 ms of hover; content scrolling under a still pointer does not count. **Touch:** it plays once per tap, and a swipe that starts on a tile does nothing. **Keyboard:** it plays once on focus. **Reduced motion:** it doesn't move. |
| "The hero page looks terrible, the massive arrows, it just doesn't work." | **The white arrow circles are gone.** The hero was redesigned for phones and tablets, in Versions A and B. I tried two compositions and compared screenshots (`review/hero-try1-showroom-wall.jpg`, `review/hero-try2-framed-stage.jpg`), then chose **"showroom wall"**: on phones the approved blue wall continues up behind the headline, and the whole stand (real cut-outs on their pedestals) stands below it. **The headline and button can never meet a bottle or the arch,** and the check measures an 8 px clearance at every size. **Shop All Products is now a solid Jojo-blue button.** **The bottles are the links.** In Version A each pedestal carries a small price tag (TZS 7,200 · 34,000 · 22,000) that also opens the product; Version B leaves them off because its strip below lists the prices with Add. **Tablets:** the full scene with the copy over the plain wall, lightly washed for contrast, and the whole stand now fits at 820. Final screens: `review/hero-final-A.jpg`, `review/hero-final-B.jpg`. |
| "Add the background pattern that we made for pc to the categories." | The desktop **Shop By Need line drawings** from `src/components/home/NeedMotif.tsx` are behind the category tiles and the Shop By Need cards: laundry waves, kitchen citrus, washroom tiles, housekeeping ellipses and personal-care bubbles. **Vehicle Care** had none, so I drew one in the same linework (a tyre with tread, a rim with five spoke slots, speed lines and shine glints). On tiles the drawing sits on the right, about a third strength in the need's accent colour, and fades out towards the name, which keeps a faint shadow, so the white text stays high-contrast. |
| "For the menu and cart drawer, please use the animation side drawer that we have on pc." | **Menu and cart are now the desktop side drawer, from the right, on every device** (copied from `SlideOver.tsx`, `StaggeredMenu.tsx` and `globals.css` `.slide-over…`). **Opening:** the blue panel (510 ms), the green one 95 ms later, then the drawer itself (630 ms, starting at 180 ms), all cubic-bezier(.22,.75,.24,1). The contents rise 26 px in a stagger, 80 ms apart from 370 ms, and the close icon turns in. **Closing:** the drawer leaves in 420 ms, accelerating. The backdrop is a 40% dim with a 4 px blur. **Phones** keep a dimmed sliver of the page (47 px at 390); tap it, swipe the drawer right, or press Escape to close. **Tablets and laptops** use the desktop's 464 px width. **The page behind never scrolls.** Reduced motion: a quick fade. |
| "Show how many products on one page … 1-12/84 … choose how many to show on a page, different grid structure … page switcher too. All of this should be animated." | **"Show More" is replaced by pages:** <br>• **The range:** "1–12 of 48" (the real total; the next page reads 13–24). <br>• **Per page:** a "12 per page" picker (12 / 24 / 48), which keeps the first product you were looking at on screen. <br>• **Per row:** grid icons (phones 1, 2 or 3; tablets 2, 3 or 4; laptops 3, 4 or 5). <br>• **Pagers:** a full one below the products (Previous, numbers, Next), and on tablets and laptops also a compact one in the control row (‹ 1 / 4 ›). <br>**Animated:** <br>• The range numbers roll. <br>• The cards cross-slide in the direction of travel. <br>• A change of per-row reflows each card from where it was. <br>• The highlight on the chosen density and the current page glides. <br>• Reduced motion: quick fades. <br>**Every density is designed:** <br>• **3 per row on a phone** (from 360px up) is its own compact card: the full name, the chosen size and the price, lined up across the row, plus a round plus on the photo's corner. <br>• **1 per row** is a list row with the photo beside the details. <br>**Behaviour:** both choices are remembered; filtering, sorting and searching go back to page 1; the page is kept in the address. |
| "Instead of TSh, use TZS." | Every price, total, price tag and "Place Order — TZS …" now reads **TZS**, and the checker fails any screen that shows "TSh". |
| (Also asked) Laptop 1440×900 for the Shop | **New device in the viewer.** On laptops the content keeps a centred 1320 px width, and the header and titles line up with it. |

Found while checking and fixed (not in the owner's list):
- **Logo row:** with reduced motion, the brand-logo row had squeezed the logos into slivers.
- **Cart drawer at 320:** the drawer is 280 px wide there, and the line totals ran past its edge. The stepper and total now get their own row in a narrow drawer.
- **Product names:** they were cut off with "…" in places. They now wrap.

## The quantity adjuster on every card (owner, 23 December)

> "When I click on the cart icon, why is there no quantity adjuster? The animation we created for PC, I want that."

**Tapping the round plus now opens it into the desktop quantity adjuster.** This is `CardStepper` in `src/components/product/AddToCartControl.tsx`, copied:
- **One pill:** the blue round plus grows sideways into **[ − quantity + ]** and shrinks back to the plus at zero.
- **The bin** replaces − at quantity 1.
- **Width:** 300 ms, cubic-bezier(0.34, 1.45, 0.64, 1). This springs slightly past its width (124.7 px for 120) and settles.
- **The plus** fades out in 200 ms.
- **The stepper** fades in over 200 ms after a 100 ms wait.
- **Colours:** blue closed; the light-blue tint with a fine border when open.
- **The hidden half** cannot be tapped or read out (`inert`, as on the site).
- **Focus** follows, as on the site: opening moves it to −, closing back to the plus.

**It is the same element throughout,** never redrawn. Taps patch its number, icon and width in place. Before, adding re-rendered the whole card.

**It opens leftwards from its right edge.** The right edge does not move by even a pixel while the width animates.

**Cards never change size or move.** In a row, the pill keeps a slot at its open width, so opening takes up only empty space.

**Where it sits:**

| Where | Placement |
|---|---|
| Phones, 2 and 3 per row | On the photo's bottom-right corner, clear of the name, size and price. At 3 per row it is the Lead's 36 px plus, still 44 px to tap, and opens to the card's width less 4 px each side. |
| The Home shelf and "Goes Well With" (cards of 172–220 px) | On the photo's corner |
| Tablets at 4 per row, laptops at 5 | On the photo's corner |
| 1 per row at 390 and 430, tablets at 2 and 3 per row, laptops at 3 and 4 | In the price row, where the price and the open pill both fit with at least 12 px between them |
| 1 per row at 320 and 360 | On the photo's corner, at the photo's width (104 px open) |

- **The fit rule:** the widest price or stock note in the catalogue is 79 px in either language, so the price row is used from a 234 px card.
- **Search suggestions and results:** the pill sits at the row's right, and the price moves under the name.
- **The Surfex row:** the price and pill share a row under the name.
- **Version B's stand:** on phones, the price and then the pill, which opens to the item's width (91–127 px). On tablets and laptops, one row. This replaces the old text "+ Add" button.

**"✓ 1 In Cart" is gone from cards,** because the pill shows the quantity. "Only N left" and "Sold Out" stay, and + stops at the stock. The product page keeps its "In Cart" line, because it has no pill.

**The cart badge still pulses** on every add. **With reduced motion it is instant:** no transitions at all, hover included.

**The cart drawer's own steppers** update any pill on the page behind in the same way.

**How it was checked:**
- **Frames** (`review/motion/qty-<width>-<language>.jpg`, at 360, 390, 820 and 1440 in English and Kiswahili): the opening at 0–450 ms and the closing at 0–300 ms. Measured:
  - the timings;
  - the right edge;
  - the overshoot;
  - the contents hidden for the first 100 ms;
  - the card not moving;
  - the badge pulse;
  - reduced motion.
- **A click-through test in 15 places,** each run through plus → + → − → bin:
  - Shop at 1, 2 and 3 per row on phones (photo corner and price row);
  - tablets at 3 and 4 per row, laptops at 4 and 5;
  - the Home shelf, the Surfex row and the Version B stand (phone and laptop);
  - "Goes Well With", search suggestions and search results.

  It checks:
  - the same element;
  - the same card position and size;
  - the same right edge;
  - the bin at 1;
  - the cart count and badge;
  - no "In Cart" note.

  A separate test checks that "Only 3 left" stays and + stops at 3.
- **`check.mjs`:**
  - **Photo corner:** the open pill must stay on its photo and never cover the name, size or price.
  - **Price row:** the open pill must leave 12 px clear of the price and note.
  - **Tapping:** the pill must be what a tap there reaches.
  - **Seeded cart:** with `--cart=`, a run can start with pills open.

  Shown to catch the fault: when forced too wide, or moved onto the name, the pill is flagged at 320, 390, 820 and 1440.

## The Lead's shop changes (23 December, commit cd405bdb), and what followed

After more owner feedback, the Lead changed the Shop:
- **Page numbers are centred** in their circles. Before, the numbers sat to the left of centre.
- **The 3-per-row card is shorter.** A **round plus on the photo's corner** replaces the full-width "+ Add". The price is one line.
- **One control row on phones:** the range, the per-page picker (just "12 ▾" on phones) and the per-row icons. **The small top pager is hidden on phones**, so the page switcher is below the products only. Tablets and laptops keep the small pager in the same row.
- **No 3 per row below 360px.** The 320 phone offers 1 or 2.
- **No group headings in the Shop grid.** In the default order, best sellers still come first, but with no "Best Sellers" / "More Products" headings and no badge.

What I did after merging it:
1. **The click-through test timed out.** The cause was the test, not the design: on phones it clicked the small top pager, which is now hidden. The test now pages with the pager below the products on phones. It also checks the new design: one control row, the hidden small pager, the plus on the photo, no headings, and only 1 or 2 per row at 340px. It passes 30 of 30. The motion test pages the same way.
2. **A centring check for small buttons, on every screen.** `tools/check.mjs` now measures every button that shows only a number, an icon or a short label (6 characters or fewer). That covers the EN/SW switch, page numbers, quantity buttons, close and back buttons, Add and the plus, the bottom bar, Edit, Copy, chips and size pills. It includes buttons below the fold, and the drawers and pop-ups when they are open. The content's box must sit within 1px of the button's centre, both across and up-down.
   - **It catches the fault.** Run with `--css` to push content off centre, it flags the EN/SW switch (11px), the page numbers (17px) and the quantity buttons (12px).
   - **On the mockup as merged, nothing is off by more than 1px.** The largest offset is 0.9px, up-down, from how the browser rounds a line of text (Edit, Clear, Copy).

   The full run with the new check found two other faults, both now fixed:
   - **At 360 in Kiswahili the one control row ran 7px off the screen.** Below 380px the range now reads **"1–12 / 48"**, and screen readers still hear "of" / "kati ya".
   - **On the 320 phone at 2 per row, "Zimebaki 3 tu" was cut off.** In cards that narrow, the stock note got its own full-width line under the price and Add. Since the quantity pill moved onto the photo on phones, the note simply sits under the price.
3. **Names, sizes and prices now line up across each 3-per-row row.**
   - **The fault:** a three-line name ("Bubbles Limette & Aloevera") pushed its size and price 19px below the cards beside it.
   - **The fix:** each card now lays its photo, name, size and price on four rows that the whole grid row shares (CSS subgrid). A longer name makes the name row taller for the whole row, so every size and price moves down together.
   - **A trap for the build:** subgrid is switched off inside a size container. So the grid, not each card, is the size container here, and the compact rules key on the grid.

   `check.mjs` now checks this on every row of every shop grid, below the fold too. The name, size and price tops must agree within 1px. The same check found an older fault: a stock note ("Only 3 left") lifted the price 8.7px above its neighbours' prices in the standard card. Every card now keeps the note's line, even when it is empty.
4. **The final screenshot review found one more fault: on the 320 phone the page switcher wrapped.** "Next" dropped onto its own line under the numbers. Since the Lead's change it is the only page switcher on phones. Previous, four numbers and Next needed 292px of a 288px column. Below 360px the gaps between them are now 4px, so they fit on one line. `check.mjs` now fails any page switcher that wraps. Before the fix, it flagged this at 320 in both languages, on pages 1 and 2.

## What changed, and why

The brief was my audit (`docs/qa/MOBILE-AUDIT-DEC22/1-design.md`) and Group 3 of `docs/plans/MOBILE-REDESIGN-PLAN.md`. Audit IDs are in brackets.

**Home.**
- **Products and prices on the first screen.** Today the first product card is 4.9 screens down. (D1, H1)
  - **Version A** shows the three stand products with their prices on the first screen. The first Add button is now just below it at 390×844, because the redesigned hero is taller; the shelf's photos show at the bottom of the screen.
  - **Version B** puts a price and Add button on the first screen (ending at 704 px, above the bottom bar at 784 px).
- **The hero keeps the approved scene** (redesigned on 23 Dec, see above). The blue architectural backdrop stays, with the three real cut-outs standing on their pedestals, placed by the same percentages as the live site. Each cut-out opens its product; there are no arrow circles.
- **The order is now:** hero → the Curated Shelf (kept, with its own scrollbar) → the colourful category tiles from the 404 page (now including Vehicle Care, H7) → Shop By Need → logo loop (kept) → Surfex → How Ordering Works → footer.
- **Shop By Need on phones and tablets is a swipeable row.** It never holds the scroll: one swipe moves one card, and vertical scrolling is always free. The pinned laptop version is unchanged. (D1, D16, H6, H8)
- **"How Ordering Works" is a plain numbered list.** Nothing changes on its own, so every step can be read. (H9)
- **The closing banner is removed.** It repeated the hero. (D19)
- **The footer is the only dark band.** About two-thirds of today's home scroll is navy. (D9)
- **Home is 4.1 screens long instead of 7.9** (390×844; 2.8 on the 820 tablet). Version B is 4.3.
- **Version B ("Shop the stand")** turns the three products on the stand into buyable items, each with a price and Add, right under the scene (same hero, without the pedestal price tags). The category tiles follow, then the shelf. It follows the plan's order (hero, categories, products) while still putting real products with Add buttons on the first screen.

**One navigation system.** (D2, D18, S18)
- **Phones:**
  - a slim header with the logo and a search field;
  - a bottom bar with Home, Shop, Cart, Help and Menu;
  - no duplicate search or cart buttons;
  - the language switch lives only in the menu, which opens the centred language pop-up.
- **While browsing:** the header slides away on the way down and comes back on the way up. Bars then use 7% of the screen on Home and 14% on Shop at 390×844, against 19–20% today.
- **Tablets:** no bottom bar. The header carries search, EN/SW, cart and menu. Sideways, a category bar sits under it.

**Shop.** (D3, D4, D10, S9, S10, S11, S19, T3)
- **One card per product:** 48 cards instead of 95.
- **Packs fill the photo area:** photos are cropped to the pack, so it fills about 90% of the photo height.
- **Bars take 14% of the screen while browsing at 390×844.** The page title is one line with the product count. Categories are a swipe row beside one Filter button. Under them is **one control row**: the range, the per-page picker and the per-row icons, plus the compact pager on tablets and laptops. Below 380px the range is shortened to "1–12 / 48" so the row fits in Kiswahili.
- **Best sellers come first, not badged.** In the default order they appear first, with no heading (the Lead took the headings out of the grid), so no card carries a badge in that order.
- **Every card has the same slot for its stock note** ("Only 3 left", "Sold Out"), even when it is empty, so prices line up across a row.
- **Rows line up at 3 per row too:** a longer name makes the name row taller for the whole row, so sizes and prices stay level.
- **Adding needs no pop-up over the card.** The round plus opens into the desktop quantity adjuster, [ − 1 + ] (the bin at 1), and the cart badge pulses. See "The quantity adjuster on every card".
- **Products per row, by choice:** phones 1, 2 (default) or 3 (3 from 360px up; the 320 phone offers 1 or 2); tablets 2, 3 (default upright) or 4 (default sideways); laptops 3, 4 (default) or 5. Sideways and on laptops, the header bar is the category navigation and the sidebar only refines (sort, brand), so categories are never shown three times.
- **12 products per page by default** (24 or 48 to choose). "1–12 of 48" at the top; the full pager below the products (and the compact one in the control row on tablets and laptops).

**Filter & Sort.** Category comes first, then sort, then brand (8 shown, then "Show All Brands"). One button shows how many products match. (S12)

**Product page.** (D12, S15, S16, T10, T11)
- **A large photo:** 340px tall on phones. Swipe it to see each size, since each size has its own photo. On tablets, thumbnails sit right under it.
- **One price**, then sizes, quantity and one Add To Cart.
- **The bottom bar appears only after Add To Cart scrolls away,** and it always shows this product's price, never the basket total.
- **Plain rows** for payment, delivery and genuine stock. Description, details and returns fold open.
- **The internal item code is gone.**

**Search** shows popular products with photos, prices and Add, plus the category tiles. Results appear live as you type, and "See All" opens them in the shop under "Results For …". (D14, S20)

**Menu** is the desktop side drawer (see above). It starts with the category tiles (no photos, the line patterns, the arrow that plays once), then Shop All, Track Order, Contact and Language. (D13)

**Cart drawer and Cart.** (D15, S13, S24) The drawer is the same side drawer as the menu.
- **Compact lines:** photo, name, size and unit price, then the stepper and line total.
- **One remove control:** the bin replaces "−" at quantity 1.
- **One Checkout button.** "Continue Shopping" is a quiet link.

**Checkout.** (S1, S13, S18, S22)
- **A slim header** with a back arrow, title and help. There is no announcement, breadcrumb or subtitle.
- **A thin three-step progress bar** and one main button, in the bottom bar.
- **The phone number is checked on step 1,** with the message under the field.
- **Delivery areas are large rows** showing the fee.
- **Finished steps fold into one-line summaries** with Edit.
- **On tablets sideways, the order summary sits beside the form.**

**Order Received** says "Thank you, Asha Juma. We will call 0712 884 210 to confirm.", so a mistyped number can be spotted. The order number can be copied, and "Track This Order" goes straight to the status. (S14)

**Track Order** has a short form. The result is a stage timeline, and "What The Stages Mean" folds away.

**Contact** uses one list style instead of five box styles. Report a problem, delivery areas and returns fold open in place. (D11, S21)

## Design rules

These are the rules the build would follow. Everything in the mockup obeys them, and the checks measure it.

**Type.**

| Size | Used for |
|---|---|
| 34px | Home headline only (26px on a 320 phone) |
| 26px | Page titles, product name on its page, large prices |
| 20px | Section headings, sheet titles |
| 16px | Body text, buttons, form fields, list rows |
| 14px | Secondary text, labels, size chips, product names on cards, bottom-bar labels |
| 12px | Only the "TZS" before a price, small tags (Best Seller, Sample), the hero eyebrow, stock notes on cards, copyright |

- **Weights:** 400 (text), 600 (labels, names, buttons) and 800 (headings and prices). Nothing else.
- **Fonts:** Archivo, the storefront display font, always at 800, for headings and prices. Manrope, the storefront text font, for everything else. No other font.
- **Case:** Title Case labels are kept, as the owner asked; sentences stay in sentence case.

**Colour.**
- **Jojo blue `#1E5FD0`:** main buttons, links, selected states, the Add button.
- **Navy `#0A1B3D`:** text, and the footer as the only dark band.
- **Muted `#52637F`:** secondary text. Its contrast on white is above 5:1.
- **Light page `#F3F6FA`** with white cards. Tints: `#EAF1FD` for selected chips and soft panels; amber for "Only N left"; green for "In Cart" and "In Stock".
- **The product colours (yellow Multix, orange Chap Chap, pink Bubbles…) carry the page.** Nothing competes with them.
- **The category tiles are small desktop Shop By Need slides** (owner, after approval: "brighter, like the website"; built as `src/components/ui/CategoryTile`, 23 Dec). Each tile has the slide's blue gradient, its category's accent glow, and one clear crop of its drawing: the citrus wheel, tiles with a sparkle, orbit lines with stars, bubbles, laundry waves, and for Vehicle Care a wheel in mint. The arrow sits top-left in the accent and the name is white at the bottom. No green tiles, no photos. Colours come from one place, `src/components/home/need-themes.css`. The comparison with the owner's screenshots is in `docs/qa/REDESIGN-TILES/`. The Shop By Need cards keep each need's accent colour on a blue scene, with the same drawings behind the products.
- **Money is written TZS** (owner, 23 Dec).

**Spacing.**
- A 4px grid: 4, 8, 12, 16, 24 and 32px.
- Page side padding: 16px on phones, 24px on tablets, 32px sideways.
- Sections are 24px apart. Cards have 10px gaps on phones and 16px on tablets.
- No boxes inside boxes: forms and lists are full-width sections.

**Buttons.** One style everywhere:

| Kind | Look | Used for |
|---|---|---|
| Main | Solid Jojo blue, white text, fully rounded, 48–52px tall | Shop All Products (hero), Add To Cart, Checkout, Continue, Place Order, Show N Products |
| Second | White with a blue outline | Copy, Clear |
| Third | Blue text with an arrow | View All, Continue Shopping, Edit |
| Round | 44px round "+" in Jojo blue that opens into the quantity adjuster [ − quantity + ] (120px, light blue) | Add on cards, rows and the Version B stand (on the compact 3-per-row card a 36px plus that takes taps across 44px) |
| Choice | White pill; the chosen one has a light-blue glide (per row) or a solid blue glide (page number) | Products per row, page numbers |

- No gradients, glows or sparkles.
- Every tap target is at least 44×44px. Size chips look 32px tall but take taps across 44px.
- **A number, icon or short label sits in the exact centre of its button,** within 1px both ways. `check.mjs` measures it on every screen.

**Cards.** One product card is used everywhere: shop, shelf, "Goes Well With" and "You May Also Need". Top to bottom:
- **Photo:** white, with the pack about 90% of the photo height. Its height follows the card's own width, so every density looks designed.
- **Name:** "Brand + variant" in bold (Multix Lemon Fresh), then the product type (Multipurpose Detergent). Names wrap; they are never cut off with "…".
- **Size chips.**
- **Price and stock note,** always at the bottom, so they line up across a row.
- **The quantity pill:** in the price row when the price and the open pill fit with 12px to spare (cards from 234px), otherwise on the photo's bottom-right corner. It never covers the name, size or price, and opening it never moves anything.

**Two more layouts:**
- **Compact (3 per row on a phone from 360px up, cards under 132px):** the full name, the chosen size as a line (other sizes are on the product page), the price on one line, and a round plus on the photo's corner that opens across the photo into [ − quantity + ]. The product type line is left out here. Name, size and price share rows with the other cards in the row (subgrid), so they line up whatever the name's length.
- **List (1 per row on a phone):** the photo beside the details.

The card has one soft shadow, 16px corners and no divider lines.

**Motion.**
- Quick and quiet: sheets (filter, search) slide in about 0.24s, a page fades up 8px, and a changed price eases in.
- **Menu and cart drawers** use the desktop side drawer's exact timings (see the table above).
- **The ArrowSwap** plays once: 620 ms, cubic-bezier(.45,0,.2,1), from the arrow's own area only.
- **Paging:** the numbers roll (460 ms) and the cards cross-slide (old out in 300 ms, new in over 520 ms with a 30 ms stagger). A change of per-row moves cards from where they were (480 ms). The glides take 380 ms. All use cubic-bezier(.22,.75,.24,1) unless stated.
- **The quantity pill** uses the desktop card control's timing: the width springs open in 300ms, cubic-bezier(0.34, 1.45, 0.64, 1), leftwards from its right edge. The stepper fades in over 200ms after 100ms, and the pill shrinks back at zero.
- The cart badge gives a small pop, and the logo loop keeps moving.
- Nothing holds the scroll, and nothing moves on its own except the logo loop and the announcement line.
- **Reduced motion** (the "Motion" switch, or the phone's own setting) turns every movement into a short fade. The logo loop becomes a still, swipeable row.
- **The page behind a pop-up never scrolls.**

## One card per product

A "product" is a product family from the catalogue (for example Multix Multipurpose Detergent Lemon Fresh), and its sizes sit inside the card.

- **Which size shows first.** On the Curated Shelf and the Home stand, the curated size shows first. Elsewhere it is the best-selling size that is in stock, otherwise the first size in stock.
- **Prices.** The card shows the price of the selected size. Tapping another size changes the photo, the price, the stock note and what Add puts in the cart. Sorting by price uses the size each card is showing.
- **Best sellers.** A product counts as a best seller if any of its sizes is one; that is 11 of the 48 products in the local data. In the default order ("Best Sellers First") they come first and the rest follow. Since the Lead's change there are no headings inside the grid. No card carries a badge then, because the order already says it. If the shopper sorts by price or A–Z, best sellers get a small flat "Best Seller" tag instead. The product page shows the same tag next to the brand.
- **Out-of-stock sizes** stay visible as a dashed, crossed-out chip (for example Ozone Ocean Breeze 5LT in the local data).
  - **Choosing a crossed-out size:** the note says "Sold Out" and the Add button greys out.
  - **When the whole product is out of stock:** the card stays, with every chip crossed out.
- **"Only N left" and "Sold Out"** sit in the same reserved slot under the price, so every row lines up. How many are in the cart shows in the quantity pill, not as a note.
- **In the cart, each size is its own line,** because it is a different item with its own price.

## Real data and sample data

**Real, from the local catalogue** (exported by `tools/export-data.mjs` from the local Supabase):
- all 48 products and their 95 sizes, names, brands and categories;
- prices, stock levels ("Only N left", sold-out sizes) and best-seller flags;
- product photos, the showroom backdrop and cut-outs, brand logos and the Shop By Need pictures.

All wording is the shop's own English and Kiswahili, except the few new phrases listed below.

**Sample, and labelled "Sample" on screen:**
- **Delivery areas and fees:** the local test areas, TZS 4,000 each.
- **Contact numbers:** none are set in Admin yet.
- **The order number JU-10428** and the order's status timeline.
- **The customer "Asha Juma, 0712 884 210",** used to pre-fill the later checkout steps.

There are **no product descriptions** in the local data. The product page says so in the Description fold instead of inventing text. Nothing in the mockup invents reviews, ratings, discounts or delivery promises.

**New wording that needs a check (Kiswahili especially).** The existing dictionaries had nothing for these, so I wrote them:

| English | Kiswahili |
|---|---|
| Filter | Chuja |
| Add (short form on cards) | Weka |
| Show All Brands | Onyesha Chapa Zote |
| Results For "…" | Matokeo Ya "…" |
| Pinch to zoom | Tumia vidole viwili kukuza |
| Photo N Of N | Picha N Kati Ya N |
| Play Video | Cheza Video |
| Pack Type | Aina Ya Kifungashio |
| Sample | Mfano |
| 1–12 of 48 | 1–12 kati ya 48 |
| 12 per page / Products Per Page | 12 kwa ukurasa / Bidhaa Kwa Ukurasa |
| 3 per row / Products Per Row | 3 kwa mstari / Bidhaa Kwa Mstari |
| Page 2 / Pages | Ukurasa 2 / Kurasa |
| Previous / Next | Iliyotangulia / Inayofuata |
| Previous page / Next page (screen readers) | Ukurasa uliotangulia / Ukurasa unaofuata |

Also new: the missing-description line, the "enter your name" message, and the Kitchen blurb. The thank-you line now includes the phone number. All new lines are marked `// new` in `src/strings.js`.

## How it was checked

**Screenshots and measurements (`tools/check.mjs`).** Every screen was captured and measured:
- **Screens:** the 14 screens, plus Home version B, the language pop-up, and the Shop on page 2 and at the fewest and most products per row.
- **Sizes:** 320×568, 360×800, 390×844, 430×932, 820×1180 and 1180×820 with touch emulation, plus the 1440×900 laptop as a desktop browser.
- **Languages:** English and Kiswahili.

That is 266 screenshots per run. I looked at the changed screens at 320, 390, 820 and 1180 (and the laptop for Shop) in both languages, using `tools/look.mjs` sheets that put every size side by side, and fixed what I saw. For example:
- The 820 tablet hero cut off the right pedestal.
- The compact pager collided with the range text at 320 in Kiswahili.
- The cart drawer's line totals ran past the 280 px drawer on the 320 phone.
- The shop's results column shrank to the toolbar's width on wide screens, making cards too narrow for their prices in Kiswahili.
- The patterns ran under the menu tile names.

The checker gained checks for most of these kinds of fault (panel overflow, things not whole inside a card, range text touching a control, hero clearance). Two of them were seen to catch a real fault: the panel-overflow check flags the old drawer layout (run with `--css` to put it back), and the in-card check is what found the narrow results column. The pattern under the tile names is judged by eye, not measured.

After the Lead's shop changes I looked at the Shop (2 and 3 per row, the top and the switcher below the products), the menu and the cart drawer at 320, 360, 390, 820 and 1440, in both languages. That review found the wrapping switcher at 320 (item 4 above). The checker missed it, so a check for it was added.

For the quantity adjuster I looked at the Shop at every per-row choice, the Home shelf, the Surfex row, search and the Version B stand. I looked at 360, 390, 820 and 1440 in both languages, with the pills open and closed, and at their opening and closing frames.

**Final run (23 Dec, after the ANIMATIONS.md audit):** all 266 screens with an empty cart: 0 with something to look at. The nine product-showing screens were run again with two items in the cart (126 more screens), so open pills were measured too: 0 with something to look at. Click-through 46 of 46; motion 219 of 219 (the groups below plus `gsel` for Glide Select and `audit` for the audit's rules). The table below still holds line for line.

The audit brought every moving part of the mockup in line with `brain/ANIMATIONS.md`:
- **Shop:** categories (strip and wide bar) and EN/SW are Rubber Segments with the Lattice loader while results load; sort and products-per-page are Glide Select; filtered results and new cards fade 160ms in place.
- **Product:** a size change happens in place with a 300ms photo cross-fade (loader if slow); the add row's widths glide 380ms; folds open by height in 300ms.
- **Home, overlays, checkout:** the logo loop runs at 80px a second and eases to a stop on hover; the PC hero's round button grows into View Product; Filter & Sort uses the BottomSheet timing; search rows fade in place; removed cart lines fold away; Place Order and Track show the Lattice loader centred in the button.

**Earlier run (23 Dec, with the quantity adjuster):** all 266 screens with an empty cart. The product screens were also run again (126 more screens) with items in the cart, so open pills were measured too.

| Check | Result |
|---|---|
| Sideways scroll | None, all 266 screens |
| An open quantity pill off its photo, over a name, size or price, or less than 12px from the price in a price row | Never, open or closed, at every size |
| Anything running off the screen or out of a panel | None |
| Clipped text; any name, size, price, stock note or Add not whole inside its card | None |
| Overlapping controls, text under a control, the range touching a pager button | None |
| A number, icon or short label off its button's centre by more than 1px (every such button on every screen, open drawers and pop-ups included) | None. Largest: 0.9px up-down (text rounding on Edit, Clear, Copy). |
| Name, size or price out of line across a row of cards (every row, below the fold too) | None, at 2, 3, 4 and 5 per row |
| The page switcher wrapping onto two lines | Never |
| A quantity pill on a photo covered by anything | Never |
| Hero copy within 8px of a bottle, price tag, the arch or the ribbed panel | Never, at any size, A or B, both languages |
| "TSh" anywhere on screen | Never (all TZS) |
| Tap targets under 44px | None. Controls half-scrolled out of a swipe row are measured at full size. |
| Text sizes in use | Exactly 12, 14, 16, 20, 26 and 34px |
| Weights in use | Exactly 400, 600 and 800 |
| First price and Add on arrival, 390×844 | Shop: ends at 527px (604px before the Lead's one control row), bottom bar at 784px. Home B: 704px. Home A: the stand's prices are on the first screen, and the first Add is just below it. Same in Kiswahili. |
| Bars while browsing | 14% on Shop and 7% on Home at 390×844. 14% and 8% at 360, 12% and 6% at 430, 20% and 11% on the 320×568 small phone. |
| Home length | 4.1 screens at 390×844 (today 7.9); B 4.3. 2.8 on the 820 tablet. |
| Dark bands on Home | Only the footer |

**Click-through tests (`tools/check-viewer.mjs`): 46 of 46 passed.** It drives the viewer as the owner would and the shop as a shopper would. It confirms that:
- **Viewer controls reach the frame:** screen, language, device (including the laptop) and Version B all change what the frame shows, and changing device does not reload the prototype.
- **The hero** has no arrow circles, does have the solid blue button, and shows the price tags in A only. **The tiles** have no photos and a pattern on each of the six.
- **Shop paging:** it opens on 1–12 of 48 with one control row, and on phones it pages with the switcher below the products (the small one is hidden). The next page reads 13–24. 3 per row gives the compact card with the plus on the photo; there are no group headings; and a 340px screen offers only 1 or 2 per row. **Prices read TZS.**
- **Cards work:** choosing a size changes the price, Add updates the badge and opens the card's quantity pill, and a sold-out size disables Add and says Sold Out.
- **The quantity pill works in 15 places** (see "The quantity adjuster on every card"). Each runs plus → + → − → bin, with the same element, the same card position and size, and the same right edge. "Only N left" stays, and + stops at the stock.
- **The menu** is a side drawer with the dimmed sliver, the page behind does not move, and tapping the sliver closes it.
- **Search, the product bar and checkout** work end to end. **No page errors** appear.

**Motion checks (`tools/motion.mjs`): 105 of 105 passed.** A still image does not prove motion, so this tool freezes each animation at set moments and lays the frames side by side in `review/motion/`. It checks:
- **ArrowSwap** (`arrow-frames.jpg`): 620 ms with the owner's easing; plays once; not from the tile body, not on leave, not on load, not under a still pointer while scrolling; no restart mid-play; once per tap, and not on a swipe.
- **Drawers** (`drawer-menu-390.jpg`, `drawer-cart-820.jpg` and the others): the desktop timings measured on the running page, opening and closing frames, the 47 px sliver at 390, the 464 px width on tablets, and the page not scrolling behind.
- **Paging** (`paging-next-*.jpg`, `paging-density-*.jpg`, phone in English and laptop in Kiswahili; phones page with the switcher below the products): the range values; the bottom pager returning to the top of the results; the pill on the current page; 24 per page keeping the first product; 3 and 5 columns; the choices remembered after a reload; filters going back to page 1; and reduced motion as 160 ms fades with no sliding.
- **The quantity pill** (`qty-360-en.jpg` … `qty-1440-sw.jpg`: 360, 390, 820 and 1440, English and Kiswahili). Measured on the running page:
  - width 300 ms with cubic-bezier(0.34, 1.45, 0.64, 1);
  - the plus fading out in 200 ms, and the stepper fading in over 200 ms after 100 ms;
  - the right edge fixed in every frame, and the card never moving or resizing;
  - the spring past the open width (124.7 px for 120);
  - the stepper hidden until 100 ms;
  - back to the round plus at zero;
  - the badge pulse;
  - reduced motion with no transition at all.

The screenshot runs use the reduced-motion version and the click-through and motion runs use normal motion, so both are exercised.

**Not checked:** a real iPhone or Android phone (the plan asks for that before the real build is finished), screen readers beyond basic labels and focus order, and slow-network behaviour. The touch tests use emulated touch. In the mockup, tapping a tile changes the page at once, so the arrow's tap animation is easiest to see by hovering in the viewer or on tiles inside the menu as it closes. In the real build the arrow plays while the next page loads.

## Choices still open for the owner

1. **Home top section: A or B?**
   - A, "Shelf first" (recommended): the shelf of products comes straight after the hero.
   - B, "Shop the stand": the three stand products can be bought right under the scene, then the categories.
2. **The announcement line on phones.** It is kept as one light line at the top of Home only. It could instead live only in the menu.
3. **Surfex video and "How Ordering Works" on phones.** Both are kept, near the end and shorter. Either could go.
4. **Shop By Need on tablets.** It is a swipeable row on tablets too, because the pinned version has the same scrolling problems there. The pinned laptop version is unchanged. Should larger tablets sideways get the laptop version instead?
5. **Best-seller rule.** Best sellers come first in the default order, with no heading since the Lead's change, and are tagged only in other orders. So in the default order nothing on screen says which products are best sellers. The other option is a small tag on every best-selling card.
6. **Title Case on long labels** ("Delivery Fee At Checkout"). It is kept as asked; sentence case remains an option.
7. **The new Kiswahili wording** listed above needs a reviewer.
8. **The closing banner** ("One Order. Whole House Sorted.") is removed from Home. Say if it should come back.

New with the 23 December revision:

9. **Price tags on the hero pedestals (Version A).** They put prices on the first screen and open the product; the hero also works without them (as in B).
10. **Version A's first Add button** is now just below the first screen at 390×844, because the premium hero needs the height. Version B keeps Add on the first screen.
11. **12 products per page by default.** It could be 24.
12. **The compact 3-per-row card leaves out the product type line** ("Multipurpose Detergent") so names never need cutting. It shows at 1 and 2 per row and on the product page.
13. **Per-page choice is a picker** ("12 per page ▾" on tablets and laptops, "12 ▾" on phones), because a labelled three-way switch does not fit beside the per-row icons on a 320 phone. It opens the phone's own list, and screen readers hear its label, "Products Per Page".
14. **"1–12 / 48" below 380px.** The one control row only fits in Kiswahili at 360 with the short form. The alternative is to give the range its own line again.

New with the quantity adjuster:

15. **The open pill on a photo covers the bottom of the pack** while it is open: it is 120px wide at 2 per row, and the photo's width at 3 per row. The other option is a slimmer pill there (36px tall), which is what 3 per row uses.
16. **Where it sits depends on fit.** It sits in the price row when the price and the open pill fit with 12px to spare, otherwise on the photo. So 1 per row puts it on the photo at 320 and 360 but in the price row from 390, and laptops put it in the price row at 4 per row but on the photo at 5. One fixed place per device is possible instead, but then the photo would be covered on wide cards too.
17. **Version B's stand now uses the round plus and pill** instead of a text "+ Add" button, so every place that adds to the cart works the same way.
18. **In search, the price moved under the name,** so the pill has room to open without pushing anything.

**Not decided here:**
- how pack sizes are grouped in the data: the mockup uses the catalogue's own product families;
- real contact numbers, set in Admin;
- product descriptions, also from Admin.

## How it is built (for whoever builds it)

`index.html` is generated by `tools/build.mjs` from:
- `src/app.css`, `src/app.js` and `src/strings.js` (the prototype);
- `src/viewer.css` and `src/viewer.js` (the frame around it);
- `data/catalogue.json`.

It is one file that works offline. Inside its frame it opens itself as `index.html?app`.

| Tool | What it does |
|---|---|
| `tools/export-data.mjs` | Exports the local catalogue and prepares the images |
| `tools/cutout.mjs` | Made the Vehicle Care cut-out |
| `tools/check.mjs` and `tools/summarise.mjs` | Screenshot and measure every screen (`--only=`, `--sizes=`, `--langs=`, `--css=`) |
| `tools/check-viewer.mjs` | Clicks through the viewer and the shop like the owner and a shopper would |
| `tools/motion.mjs` | Freezes the ArrowSwap, drawers, paging, quantity pill, Glide Select and the audited animations at set moments, writes frame strips and checks the motion rules (`--only=arrow,drawer,paging,qty,gsel,audit`) |
| `tools/look.mjs` | Review sheets: one part of a screen at several sizes and both languages, side by side (`--shots=home@#categories`, `--dens=lo` or `hi`, `--top=b`) |
| `tools/capture-now.mjs` | Took the extra "Now" captures |

`review/` holds the two hero tries, the final hero (A and B) and the motion frame strips.

The prototype is plain HTML, CSS and JavaScript, so its rules carry over to the real components easily. It is not production code.
