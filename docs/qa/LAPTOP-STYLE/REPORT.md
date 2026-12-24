# Laptop style: Jojo blue main buttons and Archivo 800 prices (owner request, 24 Dec 2026)

Closes Minor item 1 of `docs/qa/REDESIGN-JOURNEY/REPORT.md`. Branch `granular/jojo-seo-researcher-8d507a`, on top of
`setup/granular-workspace-2026-12-09` (merged at `54e0a32b`, "Record the owner's rules of 24 December").
Commits: `442a61a4` (the change and the inventory tools), `a771ac31` (row heights), `8c5b227e` (Home shelf
markup), then the tools, pictures and this report.

## 1. Verdict

**Done.** At laptop widths (1024 px and wider):

- every main action is the approved Jojo blue button;
- every price the owner listed is Archivo 800 in ink, with a small muted TZS beside it.

All of this comes from one block of shared rules in `src/app/shop-tokens.css`. Six components gained a class
name, and none got a one-off colour or size.

**Phones and tablets are unchanged.** Of 72 pictures per browser:

- WebKit: all 72 are pixel-identical to before.
- Chromium: 71 are identical. The 72nd differs by 2 pixels on the edge of a focus ring, from screen-edge
  smoothing; the ring itself is unchanged.
- The receipt pictures differ only in their order number.

All 712 phone and tablet buttons measured have exactly the same size. **Laptop page heights are unchanged** on
every page, in both browsers and both languages.

**One thing for the owner to decide (section 6.3).** A few buttons sized by their own text are 1 to 4 px wider
or narrower:

- the size chips on the product page: 103 → 99 px;
- empty-cart "Start Shopping": 147 → 149 px;
- empty-checkout "Start Shopping": 174 → 171 px;
- Contact "Send Report": 132 → 131 px.

The cause is the requested change itself: the new weight (600 instead of 700) and the new price font. All
heights are unchanged, and so are the minimum widths. I did not force the old widths back with one-off fixed
sizes, because the brief rules those out. If the owner wants the chips exactly as wide as before, one line
reverts the chip prices (section 6.3).

Contrast passes WCAG AA in every state (section 7). Checkout logic is untouched. All checks pass: typecheck,
eslint, i18n, vitest (181 files, 1,984 tests) and the production build.

## 2. What changed, and how

**One shared block, laptops only.** `src/app/shop-tokens.css` gained a block inside
`@media (width >= 1024px)`, so nothing in it can reach a phone or tablet:

| Rule | What it does |
|---|---|
| `.jojo-storefront :is(.storefront-action, .main-action)` | Jojo blue `--shop-blue` (#1E5FD0), white Manrope 600, no shadow, as `.shop-btn` |
| `…:hover` (mouse only), `…:active` | darker blue `--shop-blue-press` (#184FB0) |
| `…:focus-visible` | 3 px ink (`--shop-ink`) ring with a 2 px gap, as `.shop-btn` |
| `…:disabled`, `[aria-disabled=true]` | half opacity and a "not allowed" pointer, as `.shop-btn` |
| `.main-action.sold-out` | the phones' grey inactive "Out Of Stock" (#E6EBF2 / #5D6C85) |
| `:is(.price-figure, .purchase-price, .nav-price, .sp-price, .pdp-amount, .pdp-size-price)` | amount in Archivo 800, ink, tabular figures (columns line up), never broken across lines |
| `:is(.price-tzs, .purchase-price > span, .nav-price small, .sp-price .sp-cur, .pdp-currency, .pdp-size-currency)` | the TZS in Manrope 600, muted (`--shop-muted`), 12 px unless a place sets `--price-currency` |
| `:is(.purchase-price, .nav-price, .sp-price) { line-height: 1 }` | Archivo is taller than Manrope, so without this each row grew by 1–4 px |

The block sets no size, padding, radius, border or transition, so each place keeps its own size, shape,
spacing and motion. The class names it styles are the ones the phone and tablet rules already use
(`purchase.css`, `mobile-navigation.css`, `support-pages.css`, `pdp-mobile.css`). Laptops and phones now
share one vocabulary.

**`src/app/globals.css`.** The old navy gradient on `.storefront-action` now applies only below 1024 px,
where phones and tablets still use it (section 8).

**Components** (class names, plus one shared price markup):

| File | Change |
|---|---|
| `components/product/AddToCartControl.tsx` | product page Add To Cart / View Cart / quantity state: `main-action`; sold out: `main-action sold-out` |
| `components/checkout/OrderReceived.tsx` | "Track My Order": `main-action`. `OrderPrice` now renders one markup at every width (`<span class="purchase-price"><span>TZS</span> 68,000</span>`). It used to render two copies and hide one per width. Phones get exactly the copy they had. Used by cart, checkout summary and receipt |
| `components/cart/CartContents.tsx` | cart drawer line totals and subtotal on laptops use `NavPrice`, as phones already did |
| `components/product/ProductCard.tsx` | "Goes Well With" price: `price-tzs` / `price-figure` |
| `components/home/FeaturedShelf.tsx` | Home shelf price: TZS in its own span (`price-tzs`), amount `price-figure`. Text only; the shelf is otherwise untouched |
| `views/ContactView.tsx` | contact channel buttons: `main-action` (no channels exist in the local data, so not seen in pictures) |

Untouched: FamilyCard, the Shop paging files, Showroom.tsx, CategoryTile, ArrowSwap, staff pages, checkout
logic, wording, motion.

## 3. Inventory before (1024, 1440, 1920; English and Kiswahili; Chromium and WebKit)

I measured every storefront page and pop-up: Home, Shop, Shop with no results, product, product after
adding, sold-out product, search, menu, cart drawer, empty drawer, cart, empty cart, checkout, empty
checkout, Track Order, a tracked order, Contact, page-not-found, and Order Received. For each, the tool
recorded every filled button and every price with its computed style. Raw data:
`logs/before-laptop-*/inventory.json` (kept out of git).

**Main buttons that differed from the approved one:**

| Where | Before (laptop) |
|---|---|
| Cart drawer "Checkout", cart page "Checkout" | navy gradient #102F63 → #1458AD, Archivo 700, shadow |
| Checkout "Place Order" | navy gradient, Manrope 700, shadow |
| Track Order "Track Order" | navy gradient, Archivo 700, shadow |
| Contact "Send Report" (report a problem) | navy gradient, Manrope 700 14 px |
| Empty cart / empty checkout / empty drawer "Start Shopping" | navy gradient, Archivo or Manrope 700 (empty drawer: read from the code, see note below) |
| Product page "Add To Cart" / "View Cart" (quantity state) | solid navy (slate-900), Archivo 700, shadow |
| Product page sold out "Out Of Stock" | slate-200 with navy text, Manrope 700 (phones: #E6EBF2 / #5D6C85, 600) |
| Order Received "Track My Order" | solid navy, Manrope 700 |
| Contact channel buttons (none in local data) | solid navy, Manrope 700 |

**Prices that differed:**

| Where | Before (laptop) | After (laptop) |
|---|---|---|
| Product page main price | Archivo 900 36 px, TZS Archivo 900 16 px | Archivo 800 36 px, TZS Manrope 600 14 px muted |
| Product page size chips | Manrope 700 12 px, TZS the same | Archivo 800 12 px, TZS 10 px |
| "Goes Well With" cards | Manrope 900 18 px, TZS Manrope 700 11 px | Archivo 800 18 px, TZS 12 px |
| Cart drawer lines / subtotal | Manrope 900 16 px / Archivo 900 20 px, TZS the same size | Archivo 800 16 / 20 px, TZS 12 px |
| Cart page (unit, lines, totals) | Manrope 600–900 or Archivo 900, TZS the same size | Archivo 800 (12–24 px), TZS 12 px |
| Checkout summary | Manrope 900 14 px, TZS the same | Archivo 800 14 px, TZS 12 px |
| Order Received | Manrope 900 14–16 px, TZS the same | Archivo 800, TZS 12 px |
| Track Order result | Manrope 900 14 / 16 px, TZS the same | Archivo 800 14 / 16 px, TZS 12 px |
| Contact delivery fees | Manrope 700 14 px | Archivo 800 14 px, TZS 12 px |
| Home shelf (desktop Home) | Archivo 800 19 px, TZS the same | Archivo 800 19 px, TZS 12 px |
| Hero "On the stand" list | Archivo 900 12.5 px, TZS the same | **unchanged**: Showroom.tsx belongs to QA this round (section 9) |

Search suggestions on laptops show categories and no prices, so there was nothing to change there. Shop
already used the shared `Price` component.

Note on the "before" run: the menu and the two drawer pop-ups timed out in the first laptop run. With motion
reduced, the panel never sets its "settled" mark, so the tool waited for something that never came; I fixed
the tool and later runs had no errors. Laptop "Add To Cart" opens the cart drawer, so the drawer's "before"
look is captured on the "product after adding" screen. The empty drawer's "Start Shopping" uses the same
`storefront-action` class as the others (`CartContents.tsx` line 50), so it was the same navy gradient.

All amounts are right-aligned in their columns, and with tabular figures the digits line up row under row.

## 4. Before and after pictures

Before is on the left, after on the right, the same crop of the same page. All are full-size crops of the
page pictures.

**1440 × 900, English, Chromium**

- Product page, with the quantity state and size chips: ![](pictures/product-chromium-1440x900-en.jpg)
- Product page after adding; the cart drawer is open: ![](pictures/product-added-chromium-1440x900-en.jpg)
- Sold-out product: ![](pictures/product-sold-out-chromium-1440x900-en.jpg)
- Cart: ![](pictures/cart-chromium-1440x900-en.jpg)
- Empty cart: ![](pictures/cart-empty-chromium-1440x900-en.jpg)
- Checkout: ![](pictures/checkout-chromium-1440x900-en.jpg)
- Empty checkout: ![](pictures/checkout-empty-chromium-1440x900-en.jpg)
- Track Order: ![](pictures/track-chromium-1440x900-en.jpg)
- Track Order result: ![](pictures/track-result-chromium-1440x900-en.jpg)
- Contact (Send Report, delivery fees): ![](pictures/contact-chromium-1440x900-en.jpg)
- Home (shelf prices only; the hero is unchanged): ![](pictures/home-chromium-1440x900-en.jpg)

**Other sizes, browsers and Kiswahili**

- Order Received, 1440, Kiswahili: ![](pictures/order-received-chromium-1440x900-sw.jpg)
- Product page, 1024, Kiswahili: ![](pictures/product-chromium-1024x768-sw.jpg)
- Checkout, 1024, Kiswahili: ![](pictures/checkout-chromium-1024x768-sw.jpg)
- Product page, WebKit 1920, Kiswahili: ![](pictures/product-webkit-1920x1080-sw.jpg)
- Cart, WebKit 1920, Kiswahili: ![](pictures/cart-webkit-1920x1080-sw.jpg)

**Phones and tablets: before and after are identical**

- Phone 390, cart: ![](pictures/cart-chromium-390x844-en.jpg)
- Phone 390, product: ![](pictures/product-chromium-390x844-en.jpg)
- Tablet 820, WebKit, Kiswahili, checkout: ![](pictures/checkout-webkit-820x1180-sw.jpg)

## 5. Phones and tablets: proof they are unchanged

`tools/inventory.mjs --mode=small` took every screen of section 3 at 390 × 844 (phone) and 820 × 1180
(tablet), in both languages and both browsers, before the change and on the final build. `tools/compare.mjs`
then compared the pictures pixel by pixel. A pixel counts as changed if any colour channel moves by more than
24 of 255.

| Browser | Pictures | Identical | Different |
|---|---|---|---|
| Chromium | 72 | 71 | 1: search, phone, Kiswahili, **2 pixels** at x 321, y 27–28. These sit on the edge of the round focus ring at the top of the search screen. The ring is the same in both pictures (zoomed check). The first "after" run had this picture fully identical, so it is timing noise in the smoothing of the ring's edge, not a change. |
| WebKit | 72 | 72 | none |

Order Received (4 per browser) was compared on the first "after" build, with one order before and one after.
The pictures were identical except for the order number. Since then only laptop-only rules and one
markup-neutral line have changed. The Home shelf markup change was rechecked on its own: Home and search are
identical at phone and tablet sizes (7 of 8 in Chromium, the 8th being the same 2-pixel ring edge; 8 of 8
in WebKit).

**Touch targets:** `tools/targets.mjs` matched 712 phone and tablet buttons by page, size, language and label,
and 0 changed width or height.

## 6. Laptops: page heights, layout and touch targets

### 6.1 Page heights

Every laptop page picture from before was compared with the final build. Each page picture covers the whole
page, so its height is the page height:

- Chromium: 96 pictures, no height changed.
- WebKit: 96 pictures, no height changed.

In each browser that is 90 page pictures plus 6 receipts. The receipts were checked on the run that placed
orders JU-000265 to 268; nothing that touches the receipt has changed since. The pop-ups (menu and drawer)
are one screen tall by design.

One earlier version made Contact 3 px taller and Track Order 4 px taller, and moved the receipt by 3 px. The
row line-height rule (commit `a771ac31`) put all of them back exactly.

### 6.2 Layout

The changed pixels on each laptop page cover only the main button and the prices: 0.07 % (Home) to 2 %
(checkout) of the page. I checked the change maps by eye (for example, checkout at 1440: only Place Order, its
old shadow and the three summary prices are marked). Nothing else moved.

### 6.3 Touch targets (for the owner)

Every button and chip keeps its **height**, and every chip keeps its 96 px **minimum width**. In both
browsers, both languages and every laptop width, these buttons changed **width** because they are as wide as
their own text:

| Button | Before → after | Why |
|---|---|---|
| Product page size chip ("5LT · TZS 34,000") | 103 → 99 px | price now Archivo 800 with a 10 px TZS |
| Empty cart "Start Shopping" / "Anza Kununua" | 147 → 149 / 144 → 143 px | label now Manrope 600 (was Archivo 700) |
| Empty checkout "Start Shopping" / "Anza Kununua" | 174 → 171 / 166 → 165 px | label now Manrope 600 (was 700) |
| Contact "Send Report" / "Tuma Taarifa" | 132 → 131 / 134 → 133 px | label now Manrope 600 (was 700) |

Full-width buttons (Checkout, Place Order, Track Order, Add To Cart, Track My Order) did not change. I left
these widths alone rather than pin each button to its old width with a one-off value.

- **The buttons:** the owner asked for "the same weight", and the new weight is what makes them narrower.
- **The size chips:** exact widths are impossible with the new figures anyway. Tabular figures give
  "11,400" and "34,000" the same width, and even a 12 px TZS lands at 102.5 px, not 103.

**If the owner wants the chips exactly as before:** remove `.pdp-size-price` and `.pdp-size-currency` from
the two price selectors in `shop-tokens.css`. The chips then go back to their old Manrope price, and their old
width.

## 7. Button states and contrast (WCAG AA)

`tools/states.mjs` checked six main buttons at 1440 in both browsers on the final build: cart Checkout,
product Add To Cart, product View Cart, Track Order, empty-cart Start Shopping and checkout Place Order. Raw
data: `logs/states-final.json`.

| State | Chromium and WebKit | White label contrast |
|---|---|---|
| Rest | #1E5FD0 | **5.83 : 1** (AA needs 4.5) |
| Hover (mouse) | #184FB0 | **7.54 : 1** |
| Pressed | #184FB0 | **7.54 : 1** |
| Keyboard focus | 3 px solid ink #0A1B3D ring, 2 px gap | ring against the white or pale page: about 17 : 1 (needs 3) |
| Disabled | half opacity, "not allowed" pointer | exempt (inactive control), same as `.shop-btn` |
| Loading | the shared spinner: `NavigationStatus` in links, `PendingContent` in Place Order. Same parts as phones, now on the blue | as rest |

In WebKit, two of the six are links (cart Checkout and Start Shopping). Safari's default Tab key skips links,
so the keyboard step lands elsewhere. Focused directly, they show the same ink ring; Chromium shows it with
the keyboard.

Prices:

- ink amount #0A1B3D on white: **17 : 1**;
- muted TZS #52637F on white: **6.1 : 1**, and about **5.5 : 1** on the pale blue and grey panels. That passes
  for small text, including the 10 px chip TZS.

The sold-out grey button (#5D6C85 on #E6EBF2, 4.4 : 1) is an inactive control, which WCAG exempts. It is the
same as on phones.

## 8. Exceptions kept, and things I left alone because I was unsure

**Kept as the owner listed:**

- the hero "Shop All Products" button;
- secondary and quiet buttons (outlined, text links, chips, category tiles, "Shop by need" cards);
- the navy announcement strip;
- the header cart circle;
- the selected navy category chip;
- WhatsApp green;
- navy panels.

The inventory still lists them, unchanged.

**Left alone and listed (pictures from `tools/uncertain.mjs`, Chromium 1440 unless noted):**

1. **Product page "Out Of Stock" badge** (navy pill next to "Price & Size", laptops only, `ProductView.tsx`
   line 194). It is a status label, not a button, so I could not tell whether it is a "navy main button".
   ![](pictures/uncertain-sold-out-badge-1440-en.jpg)
2. **Photo zoom close button** (navy circle, `PhotoZoom.tsx`). It only appears on touch screens; on a laptop
   with a mouse the zoom is not offered. It is a round icon button like the header cart circle.
   ![](pictures/uncertain-photo-zoom-touch-1440-en.jpg)
3. **"We are checking your order" screen** (`OrderRecovery.tsx`). It appears only if the connection drops
   during Place Order. I took the picture offline, so nothing was sent and no order was made.
   - Its "Try Again" button is already Jojo blue, but in the older 700 weight, without the ink ring or press colour.
   - Its Total is plain Manrope 700.
   - Restyling the Total through the receipt's `.purchase-price` would also change it on phones, because
     `purchase.css` styles that class everywhere below 1024 px. It is also part of the checkout flow, so I
     left both as they are.
   - A safe laptop-only fix exists: add `main-action` to the button.
   ![](pictures/uncertain-checkout-recovery-1440-en.jpg)
4. **WebKit at exactly 1024 px** (Safari on Windows with a classic scrollbar) gets the **tablet** layout, as
   it did before this change. So "Start Shopping" in the empty drawer and empty checkout keeps the tablet's
   navy gradient there. Phones and tablets still use that gradient for those two buttons. Changing it is a
   phone and tablet decision, and the brief says phones must stay identical.
   ![](pictures/uncertain-webkit-1024-empty-checkout-en.jpg)

**Checked and not on laptops at all:**

- The navy expanded time chip (`TimeChips.tsx`) is phone and tablet only (`lg:hidden`).
- `Hero.tsx` and `HowItWorks.tsx` (navy button, navy panel) are not used by any storefront page.
- The navy `SectionHeading` badge is never given text on the storefront.

## 9. For other teams (coordination)

- **QA (Showroom.tsx):** the hero "On the stand" list price on desktop Home (line 133,
  `<strong>{formatPrice(…)}</strong>`) is still Archivo 900 12.5 px with a same-size TZS.
  ![](pictures/uncertain-hero-stand-list-1440-en.jpg)
  To match, it needs the TZS in its own span with the two shared class names. Nothing else is required; the
  laptop rules do the rest:
  `<strong className="price-figure"><span className="price-tzs">TZS</span> 34,000</strong>`
  (FeaturedShelf does this by splitting `formatPrice`). I did not touch the file.
- **Phones and tablets (design owner):** empty-drawer and empty-checkout "Start Shopping" still use the
  former navy gradient below 1024 px. That is the approved phone look as it stands, and it is unchanged here.
- **Frontend (FamilyCard), Backend (Shop paging):** no change needed. Shop's prices already come from the
  shared `Price` component.

## 10. Checks

All run on the final code (`8c5b227e` plus documentation only):

| Check | Result |
|---|---|
| `npm run typecheck` | passed |
| `npx eslint src` | passed, no warnings |
| `npm run i18n:check` | passed: 2,560 keys, English and Kiswahili in sync |
| `npx vitest run` | **181 files, 1,984 tests passed**. On the first run, two test files would not load (`currency-label`, `home-sections`): they load `FeaturedShelf.tsx` with a fixed list of imports, and my first version added one. I changed the shelf to use `formatPrice` again, leaving its imports as they were, rather than edit shared test files. |
| `npm run build` | passed (production build, port 3403) |
| Browsers | Chromium and WebKit (Playwright, Windows), English and Kiswahili, 390 / 820 / 1024 / 1440 / 1920 |

## 11. Local orders made by this task

All 20 were made on the **local** database (127.0.0.1:54321), as shopper "Laptop Style Shopper", phone
0712000000. I confirmed the list in the local database afterwards; there is nothing after JU-000268.

| Orders | Run |
|---|---|
| JU-000249 – 252 | laptop inventory, before |
| JU-000253 – 256 | phone and tablet inventory, before |
| JU-000257 – 260 | phone and tablet inventory, first "after" build |
| JU-000261 – 264 | laptop inventory, first "after" build |
| JU-000265 – 268 | laptop inventory with the row-height fix (receipt heights) |

The final runs and the uncertain-items pictures made no orders.

## 12. How to repeat these checks

From the project folder, with the local Supabase running:

```
. ./scripts/dev/Use-LocalSupabase.ps1
. ./tests/qa/local-server.ps1; Start-QaServer
node docs/qa/LAPTOP-STYLE/tools/inventory.mjs --mode=laptop --browsers=chromium --out=docs/qa/LAPTOP-STYLE/logs/after-laptop-chromium
node docs/qa/LAPTOP-STYLE/tools/inventory.mjs --mode=small  --browsers=chromium --out=docs/qa/LAPTOP-STYLE/logs/after-small-chromium
node docs/qa/LAPTOP-STYLE/tools/compare.mjs <before>/pictures <after>/pictures <out-dir>
node docs/qa/LAPTOP-STYLE/tools/targets.mjs <before-dir> <after-dir>
node docs/qa/LAPTOP-STYLE/tools/states.mjs
node docs/qa/LAPTOP-STYLE/tools/uncertain.mjs
node docs/qa/LAPTOP-STYLE/tools/summarize.mjs <inventory.json> [...]
node docs/qa/LAPTOP-STYLE/tools/pairs.mjs <before-dir> <after-dir> docs/qa/LAPTOP-STYLE/pictures chromium-1440x900-en product cart
Stop-QaServer
```

Useful options:

- `--screens=home,search` limits a run to those screens.
- `--orders` adds Order Received, placing one local order per browser and language.

Raw runs go to `docs/qa/LAPTOP-STYLE/logs/`, which git ignores.
