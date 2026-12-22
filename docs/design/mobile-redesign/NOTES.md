# New phone & tablet shop: design notes

*22 December 2026 · Design Critic · mockup for the owner's approval. Nothing in `src` has changed.*

## How to look at it

Open `index.html` in this folder; it works offline, straight from disk. On the left you choose:

- **Device:** phone 360×800, iPhone 390×844, tablet 820×1180 and tablet sideways 1180×820. A small phone (320×568) and a large phone (430×932) are there too.
- **Language:** English or Kiswahili.
- **Show:** the new design, today's site ("Now"), or both side by side.
- **Screen:** Home, Shop, Filter & Sort, Product page, Search, Menu, Cart drawer, Cart, the three Checkout steps, Order Received, Track Order and Contact.
- **Home top section:** Version A (recommended) or Version B. This option appears only when Home is chosen.
- **Motion:** normal or reduced.

Everything inside the frame works. You can tap between screens, swipe the rows, choose a size on a card and watch the price change, add to cart, open and close the menu, search and cart, and scroll normally. "Empty the cart" resets it.

"Now" uses the 22 Dec audit screenshots. Where the audit has none (1180×820, and Kiswahili at 360 and 820), it uses captures of today's site taken the same way, labelled under the frame.

## What changed, and why

The brief was my audit (`docs/qa/MOBILE-AUDIT-DEC22/1-design.md`) and Group 3 of `docs/plans/MOBILE-REDESIGN-PLAN.md`. Audit IDs are in brackets.

**Home.**
- **Products on the first screen.** At 390×844 the first product, with its price and Add button, ends 61px above the bottom bar. Today the first product card is 4.9 screens down. (D1, H1)
- **The hero is shorter but keeps the approved scene.** The blue architectural backdrop stays, with the three real cut-outs standing on their pedestals, placed by the same percentages as the live site. Each cut-out and its round arrow button opens that product.
- **The order is now:** hero → the Curated Shelf (kept, with its own scrollbar) → the colourful category tiles from the 404 page (now including Vehicle Care, H7) → Shop By Need → logo loop (kept) → Surfex → How Ordering Works → footer.
- **Shop By Need on phones and tablets is a swipeable row.** It never holds the scroll: one swipe moves one card, and vertical scrolling is always free. The pinned laptop version is unchanged. (D1, D16, H6, H8)
- **"How Ordering Works" is a plain numbered list.** Nothing changes on its own, so every step can be read. (H9)
- **The closing banner is removed.** It repeated the hero. (D19)
- **The footer is the only dark band.** About two-thirds of today's home scroll is navy. (D9)
- **Home is 3.9 screens long instead of 7.9** (390×844; 2.8 on the 820 tablet).
- **Version B ("Shop the stand")** turns the three products on the stand into buyable items, each with a price and Add, right under the scene. The category tiles follow, then the shelf. It follows the plan's order (hero, picture categories, products) while still putting real products with Add buttons on the first screen.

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
- **About 2.5 rows visible while browsing at 390×844.** The page title is one line with the product count. Categories are a swipe row beside one Filter button.
- **Best sellers are grouped, not badged.** In the default order they appear first under a "Best Sellers" heading, so no card carries a badge in that order.
- **Every card has the same slot for its stock note** ("Only 3 left", "✓ 1 In Cart", "Sold Out"), so prices and Add buttons line up.
- **Adding needs no pop-up over the card.** The card shows "✓ 1 In Cart" and the cart badge pulses.
- **Columns by width:** 2 on phones, 3 on tablets, 4 sideways. Sideways, the header bar is the category navigation and the sidebar only refines (sort, brand), so categories are never shown three times.

**Filter & Sort.** Category comes first, then sort, then brand (8 shown, then "Show All Brands"). One button shows how many products match. (S12)

**Product page.** (D12, S15, S16, T10, T11)
- **A large photo:** 340px tall on phones. Swipe it to see each size, since each size has its own photo. On tablets, thumbnails sit right under it.
- **One price**, then sizes, quantity and one Add To Cart.
- **The bottom bar appears only after Add To Cart scrolls away,** and it always shows this product's price, never the basket total.
- **Plain rows** for payment, delivery and genuine stock. Description, details and returns fold open.
- **The internal item code is gone.**

**Search** shows popular products with photos, prices and Add, plus the category tiles. Results appear live as you type, and "See All" opens them in the shop under "Results For …". (D14, S20)

**Menu** starts with the category tiles (with the approved up-right arrows), then Shop All, Track Order, Contact and Language. It is as tall as its content, with no empty half. (D13)

**Cart drawer and Cart.** (D15, S13, S24)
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
| 12px | Only the "TSh" before a price, small tags (Best Seller, Sample), stock notes on cards, copyright |

- **Weights:** 400 (text), 600 (labels, names, buttons) and 800 (headings and prices). Nothing else.
- **Fonts:** Archivo, the storefront display font, always at 800, for headings and prices. Manrope, the storefront text font, for everything else. No other font.
- **Case:** Title Case labels are kept, as the owner asked; sentences stay in sentence case.

**Colour.**
- **Jojo blue `#1E5FD0`:** main buttons, links, selected states, the Add button.
- **Navy `#0A1B3D`:** text, and the footer as the only dark band.
- **Muted `#52637F`:** secondary text. Its contrast on white is above 5:1.
- **Light page `#F3F6FA`** with white cards. Tints: `#EAF1FD` for selected chips and soft panels; amber for "Only N left"; green for "In Cart" and "In Stock".
- **The product colours (yellow Multix, orange Chap Chap, pink Bubbles…) carry the page.** Nothing competes with them.
- **The category tiles keep the 404 page's gradients;** Vehicle Care gets a teal one. The Shop By Need cards keep each need's accent colour on a blue scene.

**Spacing.**
- A 4px grid: 4, 8, 12, 16, 24 and 32px.
- Page side padding: 16px on phones, 24px on tablets, 32px sideways.
- Sections are 24px apart. Cards have 10px gaps on phones and 16px on tablets.
- No boxes inside boxes: forms and lists are full-width sections.

**Buttons.** One style everywhere:

| Kind | Look | Used for |
|---|---|---|
| Main | Solid Jojo blue, white text, fully rounded, 48–52px tall | Add To Cart, Checkout, Continue, Place Order, Show N Products |
| Second | White with a blue outline | Copy, Clear, Show More |
| Third | Blue text with an arrow | View All, Continue Shopping, Edit |
| Round | 44px round "+" in Jojo blue | Add on cards and rows |

- No gradients, glows or sparkles.
- Every tap target is at least 44×44px. Size chips look 32px tall but take taps across 44px.

**Cards.** One product card is used everywhere: shop, shelf, "Goes Well With" and "You May Also Need". Top to bottom:
- **Photo:** white, with the pack about 90% of the photo height.
- **Name, two lines:** "Brand + variant" in bold (Multix Lemon Fresh), then the product type (Multipurpose Detergent).
- **Size chips.**
- **Price, stock note and the round Add button,** always in the same place.

The card has one soft shadow, 16px corners and no divider lines.

**Motion.**
- Quick and quiet: sheets and panels slide in about 0.24s, a page fades up 8px, and a changed price eases in.
- The cart badge gives a small pop, and the logo loop keeps moving.
- Nothing holds the scroll, and nothing moves on its own except the logo loop and the announcement line.
- **Reduced motion** (the "Motion" switch, or the phone's own setting) turns every movement into a short fade. The logo loop becomes a still, swipeable row.
- **The page behind a pop-up never scrolls.**

## One card per product

A "product" is a product family from the catalogue (for example Multix Multipurpose Detergent Lemon Fresh), and its sizes sit inside the card.

- **Which size shows first.** On the Curated Shelf and the Home stand, the curated size shows first. Elsewhere it is the best-selling size that is in stock, otherwise the first size in stock.
- **Prices.** The card shows the price of the selected size. Tapping another size changes the photo, the price, the stock note and what Add puts in the cart. Sorting by price uses the size each card is showing.
- **Best sellers.** A product counts as a best seller if any of its sizes is one; that is 11 of the 48 products in the local data. In the default order ("Best Sellers First") they come first under a "Best Sellers" heading and the rest follow under "More Products". No card carries a badge then, because the order already says it. If the shopper sorts by price or A–Z, best sellers get a small flat "Best Seller" tag instead. The product page shows the same tag next to the brand.
- **Out-of-stock sizes** stay visible as a dashed, crossed-out chip (for example Ozone Ocean Breeze 5LT in the local data).
  - **Choosing a crossed-out size:** the note says "Sold Out" and the Add button greys out.
  - **When the whole product is out of stock:** the card stays, with every chip crossed out.
- **"Only N left" and "In Cart"** sit in the same reserved slot under the price, so every row lines up.
- **In the cart, each size is its own line,** because it is a different item with its own price.

## Real data and sample data

**Real, from the local catalogue** (exported by `tools/export-data.mjs` from the local Supabase):
- all 48 products and their 95 sizes, names, brands and categories;
- prices, stock levels ("Only N left", sold-out sizes) and best-seller flags;
- product photos, the showroom backdrop and cut-outs, brand logos and the Shop By Need pictures.

All wording is the shop's own English and Kiswahili, except the few new phrases listed below.

**Sample, and labelled "Sample" on screen:**
- **Delivery areas and fees:** the local test areas, TSh 4,000 each.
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

Also new: the missing-description line, the "enter your name" message, and the Kitchen blurb. The thank-you line now includes the phone number. All new lines are marked `// new` in `src/strings.js`.

## How it was checked

**Screenshots and measurements.** Every screen was captured with touch emulation and measured by `tools/check.mjs`:
- **Screens:** the 14 screens plus Home version B and the language pop-up.
- **Sizes:** 320×568, 360×800, 390×844, 430×932, 820×1180 and 1180×820.
- **Languages:** English and Kiswahili.

That is 192 screenshots per run. I looked at them and refined the design three times; each round fixed things I saw, not only what the tool reported. For example: Add buttons lost their colour; cart lines broke apart; the price ran under the Add button on a 320 phone; the tablet menu was half empty; category tiles overlapped their pictures; categories appeared three times on the sideways tablet.

**Final run:**

| Check | Result |
|---|---|
| Sideways scroll | None, all 192 screens |
| Anything running off the screen | None |
| Clipped text | None |
| Overlapping controls, or text running under a control | None |
| Tap targets under 44px | None. Controls half-scrolled out of a swipe row are measured at full size. |
| Text sizes in use | Exactly 12, 14, 16, 20, 26 and 34px |
| Weights in use | Exactly 400, 600 and 800 |
| First price and Add on arrival, 390×844 | Home: ends at 723px, bottom bar starts at 784px. Shop: ends at 468px. Same in Kiswahili, and clear at 360, 430 and on tablets too. |
| Bars while browsing | 14% on Shop and 7% on Home at 390×844 (target: about 15%). 14% and 8% at 360, 12% and 6% at 430. On the 320×568 small phone Shop reaches 20%, because the category row and bottom bar take a bigger share of a short screen. |
| Card rows while browsing, 390×844 | About 2.4 (a row every 299px) |
| Home length | 3.9 screens at 390×844 (today 7.9). 2.8 on the 820 tablet. |
| Dark bands on Home | Only the footer |

**Click-through tests (`tools/check-viewer.mjs`): 19 of 19 passed.** It drives the viewer as the owner would and the shop as a shopper would. It confirms that:
- **Viewer controls reach the frame:** screen, language, device and Version B all change what the frame shows, and changing device does not reload the prototype.
- **Cards work:** choosing a size changes the price, Add updates the badge and the card, and a sold-out size disables Add.
- **The page behind the menu does not move** when you scroll.
- **Panels behave:** tapping outside closes the menu, the drawer lists what was added, and search shows live results that open in the shop.
- **The product bar** appears once Add To Cart scrolls away.
- **Checkout works end to end:** a bad phone number is caught on step 1, and checkout runs through to Order Received.
- **No page errors** appear.

**Motion.** The screenshot runs use the reduced-motion version and the click-through runs use normal motion, so both are exercised.

**Not checked:** a real iPhone or Android phone (the plan asks for that before the real build is finished), screen readers beyond basic labels and focus order, and slow-network behaviour.

## Choices still open for the owner

1. **Home top section: A or B?**
   - A, "Shelf first" (recommended): the shelf of products comes straight after the hero.
   - B, "Shop the stand": the three stand products can be bought right under the scene, then the categories.
2. **The announcement line on phones.** It is kept as one light line at the top of Home only. It could instead live only in the menu.
3. **Surfex video and "How Ordering Works" on phones.** Both are kept, near the end and shorter. Either could go.
4. **Shop By Need on tablets.** It is a swipeable row on tablets too, because the pinned version has the same scrolling problems there. The pinned laptop version is unchanged. Should larger tablets sideways get the laptop version instead?
5. **Best-seller rule.** It is grouped at the top in the default order and tagged only in other orders. The other option is a small tag on every best-selling card.
6. **Title Case on long labels** ("Delivery Fee At Checkout"). It is kept as asked; sentence case remains an option.
7. **The new Kiswahili wording** listed above needs a reviewer.
8. **The closing banner** ("One Order. Whole House Sorted.") is removed from Home. Say if it should come back.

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
| `tools/check.mjs` and `tools/summarise.mjs` | Screenshot and measure every screen |
| `tools/check-viewer.mjs` | Clicks through the viewer and the shop like the owner and a shopper would |
| `tools/capture-now.mjs` | Took the extra "Now" captures |

The prototype is plain HTML, CSS and JavaScript, so its rules carry over to the real components easily. It is not production code.
