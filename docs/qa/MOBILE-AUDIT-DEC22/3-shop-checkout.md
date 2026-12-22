# Mobile audit 3 of 4: phones, Shop to Checkout

Audit only. Nothing in `src` was changed. Local build and local data only (database at 127.0.0.1).

Tested 22 December 2026 on the production build of `a57e32ce`. No scores, just what a shopper meets.

## Top 5

1. **S1 — A mistyped phone number is only caught at the very last tap, and nobody can tell what's wrong.** "12345" passes step 1. At Place Order the shopper gets "We could not complete that order", plus a scary "Check your earlier order / Recover my original order" panel, with no field highlighted. The server already knows the reason; the screen throws it away. *(High, M)*
2. **S2 — Back or a refresh in checkout wipes everything typed, and Back leaves checkout altogether.** Back on the Delivery step goes to the Cart, not step 1; returning shows empty fields. *(High, M)*
3. **S3 — Refreshing "Order Received" loses the order number for good.** The screen turns into "Your Cart Is Empty". On Android this also happens when the phone reloads a tab after a trip to WhatsApp, which invites duplicate orders. *(High, M)*
4. **S4 — The delivery-area dropdown, the one choice every order needs, is the smallest thing on the page.** A 38 px box, 34 px options and 13 px text, at all 8 sizes in both languages, beside 56 px / 16 px fields. The component already has a 44 px size; checkout just doesn't use it. *(High, S)*
5. **S5 — The shop is slow on a phone connection.** On "fast 3G" with a slower phone, shop text appears after 8 s and the "+" buttons work after 12 s (974 KB). The shop is rebuilt for every visit and sends all 95 products, and every page carries the full catalogue. *(High, L)*

Close behind: **S6** (no network turns Track Order into an unstyled crash page, and a category tab into the browser's offline page) and **S7** (errors are only the browser's vanishing bubbles, in English even on Kiswahili pages).

### All findings at a glance

| ID | Severity | Type | Short title | Size |
|---|---|---|---|---|
| S1 | High | bug / usability | Wrong phone caught only at Place Order, vague error | M |
| S2 | High | bug | Back leaves checkout; Back or refresh wipes details | M |
| S3 | High | bug | Refresh on Order Received loses the order number | M |
| S4 | High | design / usability | Area dropdown 38/34 px, 13 px text | S |
| S5 | High | speed | Shop 8 s to text, 12 s to "+" on 3G | L |
| S6 | High | bug | Offline: unstyled crash on Track Order; tabs go to the browser's offline page | M |
| S7 | Medium | usability | Errors only as browser bubbles, wrong language | M |
| S8 | Medium | usability | Network drop at Place Order: two boxes, three actions | M |
| S9 | Medium | design | Shop's first screen shows no prices (≤ 375×667) | M |
| S10 | Medium | design | "Only N left" makes cards uneven | S |
| S11 | Medium | usability | "Added" pop-up covers the card just added | S |
| S12 | Medium | usability | Category last in the filter sheet; Back loses your place | S |
| S13 | Medium | design | Two Checkout buttons, two Continue buttons, repeated titles | S |
| S14 | Medium | usability | Receipt hides the phone; Track asks for it again | S |
| S15 | Medium | design | Tiny product photo; Zoom barely zooms | M |
| S16 | Medium | design | Sticky bar shows basket total, cut at 320; hole in price box | S |
| S17 | Medium | design | Text at 10–13 px in many places; badge contrast 3.68:1 | S |
| S18 | Low | design | Short phones: checkout's first screen is all header | S |
| S19 | Low | usability | Product name tap targets 16–40 px tall | S |
| S20 | Low | design | Empty search still titled "All Products" | S |
| S21 | Low | usability | Report form: error far from the field; dropdown covers fields | S |
| S22 | Low | design | Small checkout copy and consistency slips | S |
| S23 | Low | usability | Language box over shared product links | S |
| S24 | Low | design / usability | Big baskets are long; grey "+" without a reason | M |
| S25 | Low | usability | Price check failed but the bar still says Continue | S |

## How this was tested

- **Build:** branch `granular/jojo-seo-researcher-8d507a` after merging `setup/granular-workspace-2026-12-09` (fast-forward to `a57e32ce`). Production build (`next build`), served with `next start` on `127.0.0.1:3403`, then stopped at the end.
- **Data:** `. ./scripts/dev/Use-LocalSupabase.ps1` was run first, and every script refuses to start unless the database address is `http://127.0.0.1:54321`. The browser blocked every request that was not the local site or the local database (0 blocked requests were logged, so nothing tried to reach the live site). Orders JU-000008 to JU-000013 were placed in the **local** database only. Nothing was pushed or deployed.
- **Note on the local database:** it is missing 8 of the newest database changes (`20261222150000` to `20261222192000`). All of them are admin-only (paged lists, order speed, product opportunities), so the shop is not affected. I did not apply them because the local database is shared with other workers.
- **Phones:** Chromium (Playwright) with touch, phone viewport rules and an Android phone user agent, at 320×568, 360×640, 360×800, 375×667, 390×844, 412×915, 430×932 and 360×560 (a short screen with the browser bar showing). English and Kiswahili, plus a reduced-motion pass. Taps were real touch taps. Typing was real key presses.
- **On-screen keyboard:** imitated by shrinking the screen height by about 42% while a field was focused. The site's own "keyboard is open" logic reacts to this, but it is not a real keyboard (see *What I could not test*).
- **Slow network:** "fast 3G" (1.6 Mbps down, 150 ms delay) with the processor slowed 4 times, as a stand-in for a mid-range Android phone on a Tanzanian mobile connection.
- **Method:** two full purchases by touch (English at 360×640, Kiswahili at 390×844, by different routes); 13 targeted scenarios, **each run twice** to confirm they repeat; a measured sweep of 15 screens at all 8 sizes in both languages (240 screens); and I looked at the screenshots myself. All the scripts are in [`3-shop-checkout/tools/`](3-shop-checkout/tools/) and can be re-run.
- **Not findings:** the "PROOF DRAFT — Free delivery …" bar and the "(local)" delivery areas are local test data. "Contact details coming soon" is because the local database has no contact details.

## The journey, counted

| Run | Route | Taps to a placed order | Screens | Fields typed |
|---|---|---|---|---|
| English, 360×640, first visit | Home → language box → Shop (bottom menu) → Filter & Sort sheet → Laundry → Clear (undo) → Laundry tab → product → change size and back → quantity 3 → Add → View Cart (drawer) → View Full Cart → Checkout, with deliberate mistakes (empty submit, phone "12345", bad email) | **34** (order JU-000008) | 16 | 6 |
| Kiswahili, 390×844, first visit | Home → language box → Laundry link → "+" on two cards → "+" again → Cart (bottom menu, drawer) → Kamilisha Agizo, with the same deliberate mistakes | **23** (order JU-000009) | 7 | 6 |
| **Shortest possible** (worked out from the Kiswahili route, without mistakes) | Home → category → "+" → Cart → Checkout → name → phone → hide keyboard → Continue → area (list opens by itself) → address → hide keyboard → Continue → Place Order | **13** (+1 on a first visit for the language box) | 7 | 3 |

Of the 13 shortest-path taps, **9 happen inside checkout**. Two of them are only there to hide the keyboard, because the bottom button is hidden while you type. Two more are "Continue" taps between the three steps.

**The biggest friction is checkout itself.** It asks four things (name, phone, area, address) across three separate steps, then checks the phone number only at the very end (S1). It throws away everything you typed if you press Back or the page reloads (S2). And the one choice everyone must make, the delivery area, uses the smallest controls on the page (S4). A shopper who makes one typing mistake, or whose phone reloads the tab while they check WhatsApp, has to start again.

## Findings

Severity: **Critical** = most shoppers cannot buy, or money or orders are lost. **High** = a real shopper will often fail, lose what they typed, or give up. **Medium** = clear friction or a visible flaw. **Low** = polish. Size of work: **S** = hours, **M** = a day or two, **L** = several days. Every finding below was reproduced at least twice.

### S1 — A wrong phone number gets through every step, then the order fails with a vague and alarming message
- **Severity:** High · **Type:** bug / usability
- **Where:** Checkout, Your Details → Place Order. **Sizes:** all. **Language:** EN and SW.
- **Steps:** add anything to the cart → Checkout → name "Asha Juma", phone `12345` (or `0812 abc`) → Continue → choose an area and address → Continue → Place Order.
- **What happens:** the phone is accepted at step 1, so the shopper fills in everything else. Only at the final tap does a red box appear: "We could not complete that order. Please check your details and try again." It does not say *which* detail is wrong. The phone field stays folded away inside the collapsed "Your Details" step, with nothing highlighted. Above it, a large blue "Check your earlier order — Your earlier order may still be waiting… **Recover my original order**" panel appears, although no earlier order exists. The red box also offers "Change My Cart", which has nothing to do with the problem. The same happens in Kiswahili.
- **What should happen:** check the phone number when the shopper leaves step 1, and show a message under the field in their language ("Enter a Tanzanian mobile number, for example 0712 884 210", which the site already uses on Track Order). If the server still rejects a detail, open that step, mark the field and put the cursor in it.
- **Why it happens:** the server sends back the exact reason (`phone.reason` in `src/lib/commerce/actions.ts`), but the checkout shows only the generic text for the error code (`t.checkout.attempt[state.code]`) and never shows `state.error`. The phone input has no format check, and the recovery panel appears whenever an attempt exists, including a correctable one.
- **Screenshots:** [S01-a after Place Order](3-shop-checkout/S01-a-wrong-phone-after-place-en-360.png) · [S01-b whole page](3-shop-checkout/S01-b-wrong-phone-full-page-en-360.png) · [S01-c "12345" accepted](3-shop-checkout/S01-c-phone-12345-accepted-en-360.png) · [S01-d Kiswahili](3-shop-checkout/S01-d-wrong-phone-after-place-sw-390.png)
- **Likely source:** `src/views/CheckoutView.tsx` (phone input around line 510, `advance()`, the error box around line 458, the recovery section around line 417); `src/lib/domain/phone.ts` (reuse `parseTanzanianPhone` in the browser).
- **Fix:** validate with `parseTanzanianPhone` in `advance(1)`; render `state.error` next to the field it concerns; hide the "Check your earlier order" panel when `attempt.status === "correctable"`. **Size:** M

### S2 — Back leaves checkout, and Back or a refresh wipes everything typed
- **Severity:** High · **Type:** bug
- **Where:** Checkout, all steps. **Sizes:** all. **Language:** EN and SW.
- **Steps:** Cart → Checkout → type name and phone → Continue → choose an area and type an address → press the phone's Back button (or swipe back). Then press Forward, or tap Checkout again. Separately: on step 2, pull down to refresh.
- **What happens:** Back does not go to step 1. It leaves checkout and lands on the Cart. Coming back shows empty name, phone and address fields, and a refresh does the same (step 1, all empty). The details are only remembered if the shopper ticked "Remember my details" *and* already finished an order.
- **What should happen:** Back moves to the previous step. Typed details survive Back, refresh and the phone reloading the tab (common on Android when switching to WhatsApp or SMS).
- **Screenshots:** [S02-a step 2 filled](3-shop-checkout/S02-a-step2-filled-en-360.png) · [S02-b Back lands on the cart](3-shop-checkout/S02-b-back-lands-on-cart-en-360.png) · [S02-c details gone on return](3-shop-checkout/S02-c-details-gone-after-return-en-360.png) · [S02-d after refresh, Kiswahili](3-shop-checkout/S02-d-refresh-details-gone-sw-390.png)
- **Likely source:** `src/views/CheckoutView.tsx` (`step` and `details` live only in memory; `goStep()` never adds a history entry).
- **Fix:** save a draft of the details to `sessionStorage` as the shopper types and restore it when the page opens; push a history entry per step (`?step=2`) and listen for Back to change step. **Size:** M

### S3 — Refreshing "Order Received" loses the order number for good
- **Severity:** High · **Type:** bug
- **Where:** the order confirmation, which lives at `/checkout`. **Sizes:** all. **Language:** EN and SW.
- **Steps:** place an order → on "Order Received", refresh (or switch apps long enough for Android to reload the tab).
- **What happens:** the page becomes "Your Cart Is Empty — Start Shopping". The order number (JU-000010 and JU-000011 in the two runs) is gone, and it is not offered anywhere else (Track Order does not remember it). A shopper may think the order failed and order again.
- **What should happen:** the confirmation survives a refresh, and Track Order offers "Check JU-…" afterwards.
- **Screenshots:** [S03-a before](3-shop-checkout/S03-a-order-received-en-360.png) · [S03-b after refresh](3-shop-checkout/S03-b-after-refresh-cart-empty-en-360.png)
- **Likely source:** `src/views/CheckoutView.tsx` (`state.placed` is only in memory; the cart is cleared at once); `src/components/checkout/OrderReceived.tsx`; `src/views/TrackOrderView.tsx` (`LAST_ORDER_KEY` is only written after a successful lookup).
- **Fix:** after placing, save `{ orderNumber, phone, summary }` (in `sessionStorage` for the receipt, and the Track Order "last order" key in `localStorage`) and show the receipt from it on reload, or move to a dedicated receipt address. **Size:** M

### S4 — The delivery-area dropdown (the new Glide Select) is too small to tap and read
- **Severity:** High · **Type:** design glitch / usability
- **Where:** Checkout step 2, "Delivery Area". **Sizes:** all 8. **Language:** EN and SW (16 of 16 combinations).
- **Steps:** Checkout → fill details → Continue (the list opens by itself).
- **What happens:** the closed box is **38 px** tall and each option is **34 px** tall, below the 44 px thumb minimum. All the text inside is **13 px**, under the 14 px minimum. Every other field on the page is 56 px with 16 px text, so this one, which every order needs, is the smallest. "Choose Your Area" is listed as a tickable first option, while the bottom button also says "Choose Your Area", so the same words appear twice. At 320×568 the open list overlaps the bottom bar.
- **What works:** it opens by itself at the right moment, closes when you tap outside without selecting anything or tapping through to the field underneath, stays attached when the page scrolls, and fits a keyboard-sized screen (checked twice).
- **What should happen:** a 48–56 px box and at least 44 px options with 16 px text, matching the other fields, and no placeholder option in the list.
- **Screenshots:** [S04-a at 360](3-shop-checkout/S04-a-area-dropdown-en-360.png) · [S04-b at 320, over the bar](3-shop-checkout/S04-b-area-dropdown-over-bar-sw-320.png)
- **Likely source:** `src/views/CheckoutView.tsx` line 587 (uses the default `size="md"`); `src/components/ui/GlideSelect.tsx` (already has `size="lg"`, used in admin at 44 px). The Report-a-problem form (`src/components/checkout/ReportIssue.tsx`) uses the same component.
- **Fix:** pass `size="lg"` (or a storefront size with 16 px text) and leave out the empty "Choose Your Area" option. **Size:** S

### S5 — The shop is slow on a phone connection
- **Severity:** High · **Type:** speed
- **Where:** Shop (and, less badly, product, cart and checkout). **Sizes:** measured at 360×640. **Language:** EN (SW uses the same code).
- **Steps:** open `/shop` on "fast 3G" with a 4× slower processor.
- **What happens:**

  | Page | Downloaded | First text | "+" / main button works |
  |---|---|---|---|
  | Shop | 974 KB (384 KB script, 294 KB images, ~420 KB page before compression) | **8.1 s** | **11.7 s** |
  | Product | 642 KB | 0.9 s | 6.4 s |
  | Cart | 677 KB | 3.8 s | 5.6 s |
  | Checkout | 623 KB | 4.2 s | 5.7 s |

  A category change on the same link takes about 4 s. The cards fade while they wait, which is good feedback. The shop is built fresh on every visit and sends all 95 products in the page, although phones show only 24 at first.
- **What should happen:** shop text in about 2 s and "+" working in about 4 s on this link.
- **Evidence:** [S05 numbers](3-shop-checkout/S05-speed-numbers-en-360.json) · [S05 filter wait](3-shop-checkout/S05-shop-filter-on-slow-network-en-360.png)
- **Likely source:** `src/views/ShopView.tsx` (dynamic, renders the whole list); `src/components/shop/ShopGrid.tsx` (receives every product and slices on the phone); `src/lib/catalogue/CatalogueContext.tsx` (the whole catalogue is sent to every page).
- **Fix:** cache the shop page like the product pages; send only the first 24 products and fetch more on "Show More"; stop shipping the full catalogue to pages that don't need it. **Size:** L

### S6 — Losing the network breaks Track Order and the category tabs
- **Severity:** High · **Type:** bug
- **Where:** Track Order; Shop category tabs. **Sizes:** checked at 360×640. **Language:** EN (same code in SW).
- **Steps:** (a) Track Order → type the order number and phone → turn the network off → Track Order. (b) Shop → turn the network off → tap a category tab.
- **What happens:** (a) the whole page is replaced by an **unstyled** error page: giant arrow icons, text against the left edge, and the typed details gone. (b) the shopper is dropped onto the browser's own "no internet" page (blank in the screenshot), and the shop disappears. Tapping a product card or a size while offline still works, because those pages were preloaded.
- **What should happen:** (a) the inline "We could not look that up just now… Try again" message that already exists in the code. (b) stay on the current list and say "No connection — try again".
- **Screenshots:** [S06-a unstyled crash page](3-shop-checkout/S06-a-track-offline-unstyled-crash-en-360.png) · [S06-b category tab offline](3-shop-checkout/S06-b-category-tab-offline-blank-en-360.png)
- **Likely source:** `src/views/TrackOrderView.tsx` (the server action throws instead of returning `t.track.unavailable`); `src/app/(en)/error.tsx` and `src/components/ui/PageRecovery` with `recovery.css` (its stylesheet is not loaded yet when offline); `src/components/shop/ShopControls.tsx` (`router.push` failure).
- **Fix:** catch network failures in the track form and set the "unavailable" state; make the error page's styles part of the main stylesheet; catch failed filter navigation and show an inline message. **Size:** M

### S7 — Form errors are only the browser's grey pop-up bubbles
- **Severity:** Medium · **Type:** usability
- **Where:** Checkout step 1, Report a problem; Track Order for empty fields. **Sizes:** all. **Language:** EN and SW.
- **Steps:** Checkout → tap "Continue To Delivery" with empty fields; or type `mwanaisha.not-an-email` as the email.
- **What happens:** a small browser bubble says "Please fill out this field." and disappears after a few seconds. Nothing stays on the page. The bubble is in the phone's language, not the site's, so a Kiswahili page shows English ([S07-c](3-shop-checkout/S07-c-english-bubble-on-sw-page-390.png)). The email bubble covers the "Remember my details" box.
- **What should happen:** a red message under the field, in the site's language, that stays until it is fixed, with the field outlined in red.
- **Screenshots:** [S07-a empty](3-shop-checkout/S07-a-browser-bubble-empty-en-360.png) · [S07-b email](3-shop-checkout/S07-b-browser-bubble-email-en-360.png) · [S07-c English bubble on a Kiswahili page](3-shop-checkout/S07-c-english-bubble-on-sw-page-390.png)
- **Likely source:** `src/views/CheckoutView.tsx` (`reportValidity()` in `advance()` and `placeFromBar()`); `src/components/checkout/ReportIssue.tsx`.
- **Fix:** use `noValidate` on the forms and render the dictionary's own messages under each field, linked with `aria-describedby`. **Size:** M

### S8 — Network drop at "Place Order": the screen is confusing, though the order is safe
- **Severity:** Medium · **Type:** usability
- **Where:** Checkout step 3. **Sizes:** 360×640. **Language:** EN (same code in SW).
- **Steps:** fill checkout → turn the network off → Place Order → wait → turn the network back on.
- **What happens:** two stacked blue boxes appear ("Check your earlier order… Recover my original order" and "Your order needs checking… Change My Cart"). Below them the bottom bar shows a pale, disabled "Place Order", and the total has dropped back to "Subtotal + Delivery". Nothing says "you are offline". **Good:** "Recover my original order" placed exactly one order once online (JU-000012, JU-000013), with no duplicates.
- **What should happen:** one message ("No internet connection. Your order may not have been sent; we'll check as soon as you're back online"), one button, an automatic check when the connection returns, and the total kept.
- **Screenshot:** [S08](3-shop-checkout/S08-offline-place-order-en-360.png)
- **Likely source:** `src/views/CheckoutView.tsx` (recovery section and error box), `src/lib/commerce/attempt-presentation.ts`.
- **Fix:** merge the two boxes, hide the disabled bar button while recovering, and retry on the browser's `online` event. **Size:** M

### S9 — The shop's first screen shows no prices and no Add buttons
- **Severity:** Medium · **Type:** design glitch
- **Where:** Shop, category and brand views. **Sizes:** 320×568, 360×560, 360×640, 375×667 (from 360×800 up, prices just appear). **Language:** EN and SW.
- **Steps:** open `/shop` at 360×640.
- **What happens:** the heading, a two-line blurb, the tab strip and the product count take about 300 px. The cards are about 330 px tall (a square photo, then brand, size and a three-line name). The first row's prices and "+" buttons sit under the bottom menu. At 320 px the category strip shows only "All Products" and a sliver of the next tab before "Filter & Sort", so the strip is close to useless there.
- **What should happen:** at least one full row of cards, with prices and "+", visible on arrival.
- **Screenshots:** [S09-a 360×640](3-shop-checkout/S09-a-shop-first-screen-en-360.png) · [S09-b 320×568 Kiswahili](3-shop-checkout/S09-b-shop-first-screen-sw-320.png)
- **Likely source:** `src/views/ShopView.tsx` (header and blurb), `src/components/shop/shop.css`, `src/components/product/ProductCard.tsx`, `src/components/product/mobile-card.css`.
- **Fix:** on phones drop the blurb (or keep it to one line), put the count inside the sticky bar, and use a shorter photo (4:3) with two-line names. **Size:** M

### S10 — "Only N left" makes cards uneven
- **Severity:** Medium · **Type:** design glitch
- **Where:** product cards (Shop, category, related products). **Sizes:** all. **Language:** EN and SW.
- **Steps:** open Laundry Care. The 5 L Ocean Breeze has 1 left.
- **What happens:** the "Only 1 left" / "Zimebaki 1 tu" line is pushed in above the price in that card only. Its price and "+" sit about 17 px lower than the card beside it, and in the full English shop list the "+" drops onto its own line under the price.
- **What should happen:** prices and "+" line up across a row whatever the stock note says.
- **Screenshots:** [S10/S11 Kiswahili 390](3-shop-checkout/S10-S11-uneven-cards-and-toast-sw-390.png) · [S10 full shop list](3-shop-checkout/S10-shop-full-page-en-360.png) (4th row)
- **Likely source:** `src/components/product/AddToCartControl.tsx` line 135 (`max-lg:order-first max-lg:w-full`), `src/components/product/ProductCard.tsx`.
- **Fix:** reserve the same slot in every card for a stock note, or show it as a small badge on the photo. **Size:** S

### S11 — The "Added To Cart · View" pop-up covers the card you just added
- **Severity:** Medium · **Type:** usability
- **Where:** product cards on phones (first "+" of the visit). **Sizes:** all. **Language:** EN and SW.
- **Steps:** Shop → tap "+" on a card near the bottom of the screen.
- **What happens:** for 1.6 s the dark pill sits on top of that card's new − / 1 / + control, so the confirmation you would look for is hidden. It also lands right next to the neighbouring card's "+". Measured: the control's − and + buttons were under the pop-up.
- **What should happen:** confirm without covering the control, for example a pulse on the cart count, or the pop-up placed away from where the thumb just tapped.
- **Screenshot:** [S10/S11](3-shop-checkout/S10-S11-uneven-cards-and-toast-sw-390.png)
- **Likely source:** `src/components/product/AddToCartControl.tsx` (toast, `shop-float`).
- **Fix:** move the pop-up to the top of the screen, or drop it and rely on the cart badge. **Size:** S

### S12 — Filter & Sort puts Category last, and Back after filtering loses your place
- **Severity:** Medium · **Type:** usability
- **Where:** Shop → Filter & Sort sheet. **Sizes:** all (worst on short screens). **Language:** EN and SW.
- **Steps:** Shop → Filter & Sort. Separately: scroll down the shop, filter, then press Back.
- **What happens:** the sheet lists 4 sort options, then 20 brand chips, then Category. At 360×640 the Category heading sits 821 px down, so it is hidden until you scroll inside the sheet. After filtering from deep in the list, Back returns to the full list at the **top**, not where you were (checked twice).
- **What should happen:** Category first (the filter people use most), then Sort, then Brand (shortened, with "Show all brands"). Back returns to the previous scroll position.
- **Screenshot:** [S12](3-shop-checkout/S12-filter-sheet-en-360.png)
- **Likely source:** `src/components/shop/ShopSheet.tsx` (order of the three fieldsets); `src/components/shop/ShopControls.tsx` (`resetPosition`).
- **Fix:** reorder the sheet; store the scroll position before applying a filter and restore it on Back. **Size:** S

### S13 — Repeated and competing buttons
- **Severity:** Medium · **Type:** design glitch
- **Where:** Cart, Checkout step 1, Order Received. **Sizes:** all. **Language:** EN and SW.
- **What happens:**
  - **Cart:** two "Checkout" buttons in different styles (flat blue in the bottom bar, dark blue gradient in the summary) and two "Continue Shopping" (a link at the top and an outlined button at the bottom). [S13-a](3-shop-checkout/S13-a-cart-two-checkout-buttons-en-360.png)
  - **Checkout step 1:** an outlined "Continue" inside the card *and* "Continue To Delivery" in the bar, both on screen. The step names also appear twice: in the progress row ("1 Your Details · 2 Delivery · 3 Payment") and again as the three step cards. [S13-b](3-shop-checkout/S13-b-checkout-two-continue-buttons-en-360.png)
  - **Order Received:** the small "ORDER RECEIVED" label sits directly above the "Order Received" heading.
- **What should happen:** one main action per phone screen, in one style.
- **Likely source:** `src/views/CartView.tsx` (lines 69, 213, 222, 237), `src/views/CheckoutView.tsx` (`continueButton()`, the progress `<ol>`), `src/components/checkout/OrderReceived.tsx` line 57.
- **Fix:** on phones keep only the bottom-bar action; drop the progress labels or the step cards' duplicate titles; remove the eyebrow. **Size:** S

### S14 — Order Received doesn't confirm the phone number, and Track Order asks for it again
- **Severity:** Medium · **Type:** usability
- **Where:** Order Received → Track This Order. **Sizes:** all. **Language:** EN and SW.
- **What happens:** the receipt shows the items, total, area, address and payment, but **not the phone number** the shop will call, so a typo can't be spotted. The "Thank you, {name}. We will call you to confirm." line exists in both dictionaries (`confirmation.subtitle`) but is never shown. "Track This Order" fills in the order number but makes the shopper type the phone again, although it was typed a minute ago. A long block of returns policy sits between the receipt and the Track button.
- **What should happen:** "Thank you, Asha. We will call 0712 884 210 to confirm." and a Track button that shows the status straight away.
- **Screenshots:** [S14-a receipt](3-shop-checkout/S14-a-order-received-full-en-360.png) · [S14-b Track asks for the phone again](3-shop-checkout/S14-b-track-asks-phone-again-en-360.png)
- **Likely source:** `src/components/checkout/OrderReceived.tsx`, `src/views/TrackOrderView.tsx` (only `?order=` is read).
- **Fix:** render the subtitle with the name and phone; save the last order (number and phone) so Track checks it at once; move the returns text behind a "Returns" link. **Size:** S

### S15 — The product photo is tiny on phones, and Zoom barely zooms
- **Severity:** Medium · **Type:** design glitch
- **Where:** product page. **Sizes:** all phones up to 740 px tall (320×568, 360×560/640, 375×667); larger phones get a bigger frame. **Language:** EN and SW.
- **What happens:** at 360×640 the photo frame is 131×206 px beside the title, and the bottle inside is about 70×110 px, no bigger than on a shop card, although this is the page meant to sell it. "Zoom Photo" opens a full-screen view at normal size, where the bottle fills about a third of the width, with no hint that you can pinch. Back closes the zoom (good), and pinching is supported.
- **What should happen:** a large, full-width photo on phones (about 260 px or more tall); zoom opens enlarged, or says "pinch to zoom".
- **Screenshots:** [S15/S16 product first screen](3-shop-checkout/S15-S16-product-first-screen-en-360.png) · [S15 zoom](3-shop-checkout/S15-zoom-opens-small-en-360.png)
- **Likely source:** `src/components/product/pdp-mobile.css` (the `max-height: 740px` rules from line 175), `src/components/product/PhotoZoom.tsx`.
- **Fix:** stack photo then title on phones; open zoom at about 2× centred on the pack. **Size:** M

### S16 — The product page's sticky bar shows the basket total, cut off at 320 px, and leaves a hole in the price box
- **Severity:** Medium · **Type:** design glitch
- **Where:** product page sticky Add bar. **Sizes:** all; cut-off at 320. **Language:** EN and SW.
- **What happens:** when the product is already in the basket, the bar's big number is the **whole basket** ("TSh 68,600 · 6 items"), right under a product priced TSh 22,000, so it reads like this product's price. At 320 px it is cut to "TSh 68…". While the bar is showing, the inline Add row inside the price box is hidden, which leaves an empty band in the box ([S15/S16](3-shop-checkout/S15-S16-product-first-screen-en-360.png)). On the 3-size product at 320 the size buttons are squeezed and the 5 L price is cut ([S16](3-shop-checkout/S16-bar-total-cut-off-sw-320.png)).
- **Likely source:** `src/components/product/PdpAddBar.tsx` (`line1`/`line2` when `inCart`), `src/components/product/pdp-mobile.css` line 96 and lines 60–68.
- **Fix:** always show this product's price in the bar, with an "In cart: 2" note; keep the inline row visible; use two columns for 3 sizes at 320. **Size:** S

### S17 — Text under 14 px in many places, and one contrast failure
- **Severity:** Medium · **Type:** design glitch
- **Where / what (measured at all 16 size and language combinations):**
  - "BEST SELLER" / "INAYOUZWA ZAIDI" badge on cards: **10 px** (`ProductCard.tsx` line 66)
  - Brand name on cart lines and in the drawer: **10 px** (`CartView.tsx` line 118, `CartDrawer.tsx` line 142)
  - "Pay when your order arrives…" under the drawer's Checkout: **11 px** (`CartDrawer.tsx` line 258)
  - Brand name on cards: **12 px**
  - "+ Delivery" / "Delivery Fee At Checkout" / "Bila Ada Ya Usafirishaji" in the bottom bars: **12 px** (`CheckoutBar.tsx` line 72)
  - Delivery-area dropdown: **13 px** (S4); "Zoom Photo": **13 px**; "ORDER RECEIVED": **12 px**
  - Cart count badge on the header bag: **11 px** white on blue, contrast **3.68:1** (needs 4.5:1)
- **Evidence:** [sweep tally](3-shop-checkout/measurements/sweep-aggregate-16-combinations.txt) · [S17 big cart, 10 px brands](3-shop-checkout/S17-S24-a-big-cart-en-360.png)
- **Fix:** a 14 px floor on phones for all of these; a darker badge or larger badge text. **Size:** S

### S18 — On short phones, checkout's first screen is almost all header
- **Severity:** Low · **Type:** design glitch
- **Where:** Checkout. **Sizes:** 360×560, 320×568, 360×640, 375×667. **Language:** EN and SW.
- **What happens:** at 360×560 the first field only starts at about 460 px. Above it come the announcement bar, the full header (logo, EN/SW, search, bag, menu), breadcrumbs, title, subtitle and step progress, then the step card title.
- **Screenshot:** [S18](3-shop-checkout/S18-checkout-short-screen-en-360x560.png)
- **Likely source:** `src/views/CheckoutView.tsx` (breadcrumbs, subtitle, progress), `src/views/StorefrontLayout.tsx` (header and announcement on checkout).
- **Fix:** on phone checkout hide the announcement and breadcrumbs, use a slim header (logo, help) and drop the subtitle. **Size:** S

### S19 — Product names are small tap targets
- **Severity:** Low · **Type:** usability
- **What happens:** the product name link on cards is 16 px tall for one-line names ("Car Wash Shampoo", "Body Lotion", "Drain Flow Liquid") and 36–40 px for two lines. The photo is also a link, so the card can still be opened, but the obvious target (the name) is thin. "Need Help?" on Track Order is 43 px.
- **Evidence:** [sweep tally](3-shop-checkout/measurements/sweep-aggregate-16-combinations.txt)
- **Likely source:** `src/components/product/ProductCard.tsx` (`product-card-title-link`).
- **Fix:** make the whole card body one link area, or give the name link a 44 px minimum height. **Size:** S

### S20 — The empty search result still says "All Products"
- **Severity:** Low · **Type:** design glitch
- **What happens:** `/shop?q=zzzzqqq` shows the heading "All Products" with the "All Products" tab selected, above "0 Products — Nothing Here Yet". "Yet" suggests the item is coming.
- **Screenshot:** [S20](3-shop-checkout/S20-empty-search-en-360.png)
- **Likely source:** `src/views/ShopView.tsx` (heading), dictionaries `shop.emptyTitle`.
- **Fix:** heading "No results for 'zzzzqqq'" and copy "We couldn't find that". **Size:** S

### S21 — Report a problem: the error shows far from the field, and the dropdown covers the fields
- **Severity:** Low · **Type:** usability
- **Where:** Contact → Report A Problem With Your Order. **Sizes:** 360×640. **Language:** EN.
- **What happens:** with phone `123` the message "Enter a Tanzanian mobile number…" appears under "Send Report", while the phone field has scrolled off the top. The "Choose a problem" dropdown opens upwards over the order number and phone fields. The confirmation's `/contact#report` link opens the fold (good) but scrolled to it in only 1 of 2 runs.
- **Screenshots:** [S21-a dropdown](3-shop-checkout/S21-a-report-dropdown-covers-fields-en-360.png) · [S21-b error placement](3-shop-checkout/S21-b-report-error-away-from-field-en-360.png)
- **Likely source:** `src/components/checkout/ReportIssue.tsx`.
- **Fix:** show the error under the phone field and focus it; open the dropdown downwards; scroll to `#report` after the fold opens. **Size:** S

### S22 — Small checkout copy and consistency slips
- **Severity:** Low · **Type:** design glitch
- "Prices below are today's, taken from the shop just now." sits **under** the prices it describes ([S13-b](3-shop-checkout/S13-b-checkout-two-continue-buttons-en-360.png)); Kiswahili says the same ("hapa chini").
- The "Street And Directions" box has a lighter border and no blue focus ring, unlike every other field.
- The Delivery Notes placeholder is cut off: "Gate colour, floor, best time to ca" ([S22](3-shop-checkout/S22-notes-placeholder-cut-en-360.png)).
- Finished step summaries cut long names and addresses to one line ("Kariakoo (local) · Mikoche…"), and at 320 or in Kiswahili even "Asha Juma · 0…".
- **Likely source:** `src/views/CheckoutView.tsx` lines 597–606, 362, 782; dictionaries `checkout.priceUpdated`, `checkout.notesPlaceholder`.
- **Size:** S

### S23 — A shared product link opens with a full-screen language box first
- **Severity:** Low · **Type:** usability
- **What happens:** on a first visit from a WhatsApp-style product link, the shopper sees "Choose Your Language" covering the product before anything else, which costs one extra tap. The language buttons' "EN"/"SW" labels are 11 px. (The Home and navigation audit may also report this; it is listed here because it blocks product links.)
- **Screenshot:** [S23](3-shop-checkout/S23-language-box-on-product-link-en-390.png)
- **Likely source:** `src/components/layout/LanguageGate.tsx`.
- **Fix:** on deep links, use the link's language and offer a small, dismissible "Switch to Kiswahili" bar instead of a full-screen box. **Size:** S

### S24 — Big baskets are long to scroll, and the "+" goes grey without saying why
- **Severity:** Low · **Type:** design glitch / usability
- **What happens:** each cart line is about 200 px tall, so 14 lines need about 2,800 px of scrolling (cart page 3,924 px), and the drawer shows about 2½ lines. When a line reaches its stock limit (e.g. 1 left), its "+" turns grey in the drawer and cart with no "Only 1 left" note.
- **Screenshots:** [S24-a big cart](3-shop-checkout/S17-S24-a-big-cart-en-360.png) · [S24-b drawer, grey + without a reason](3-shop-checkout/S24-b-drawer-plus-disabled-no-reason-sw-390.png)
- **Likely source:** `src/views/CartView.tsx`, `src/components/cart/CartDrawer.tsx`.
- **Fix:** a compact line layout (photo, name and size on one row, stepper and total on the next); show "Only N left" beside a disabled "+". **Size:** M

### S25 — If prices can't be checked, the bar still says "Continue"
- **Severity:** Low · **Type:** usability
- **What happens:** with the network off, choosing an area makes the price check fail. The only sign is "We couldn't check your cart right now. Try Again" in the summary at the bottom of the page, while the bar still offers "Continue To Payment". The problem then shows up at step 3 as a disabled Place Order.
- **Screenshots:** [S25-a](3-shop-checkout/S25-a-offline-area-bar-still-continue-en-360.png) · [S25-b](3-shop-checkout/S25-b-offline-area-summary-en-360.png)
- **Likely source:** `src/views/CheckoutView.tsx` (`barLabel`, `quote` handling).
- **Fix:** when the quote fails, change the bar to "Try Again" and show the message near the area field. **Size:** S

## What already works (checked, keep it)

- **No sideways scrolling** on any screen at any of the 8 sizes, in either language (240 screens measured).
- **Fields are 56 px with 16 px text**, so phones won't zoom in, and the keyboards are right: phone shows the number pad (`type=tel`), email shows the email keyboard, quantity shows numbers.
- **Show More, then Back** returns to exactly the same spot with all 48 products still loaded, and focus moves to the first new card ([screenshot](3-shop-checkout/OK-showmore-back-keeps-place-en-360.png)).
- **Reduced motion is respected:** with it on, the filter sheet, drawer, "+" control, area list and step scroll jump straight to their end state (1–3 states instead of 9–19 frames of movement).
- **No duplicate orders after a network drop:** "Recover my original order" placed exactly one order in both runs.
- **The area dropdown behaves well by touch** (S4 is only about its size).
- **Track Order** (when online): found, not-found, wrong-phone and bad-phone results are clear, appear under the button and are scrolled into view.
- **The 404 page** for a wrong product address returns a real 404 with helpful links.
- **Stock limits** are enforced: the "+" stops at the last unit on cards, on the product page and in the drawer.
- **No console errors** during either full journey (only "preloaded CSS not used" warnings, and the expected 404 on the 404 page).

## Ruled out (looked like bugs, but are not)

- **"Track Order does nothing"**: my first script tapped the button within a split second of filling the phone, while the page was still auto-scrolling that field into view, so the tap was swallowed. With a human pause, or with real typing, tap, click and Enter all work (checked eight ways). Not a site bug.
- **Blank rows and a floating bar in full-page screenshots**: full-page captures show fixed bars in mid-page and lazy images or fade-in lists as empty. Each related claim above was checked on normal screen-sized screenshots instead.
- **Inline Add row "covered" on the product page**: this is deliberate (it is hidden while the sticky bar shows). Only the empty band it leaves is reported (S16).
- **Gap to the right of "Goes Well With"**: it is a sideways-swipe rail showing about 2.3 cards, not a broken grid.

## What I could not test

- **A real on-screen keyboard and real phones.** The keyboard was imitated by shrinking the screen; iOS Safari and Android Chrome behave differently with real keyboards (the bottom bar and the sticky header in particular). Real Safari was not tested at all, only Chromium.
- **Pinch-to-zoom on the product photo**: Playwright cannot do a two-finger pinch. I only confirmed that the code supports it and that Back closes the zoom.
- **WhatsApp links** ("Help", "Share On WhatsApp", "WhatsApp Us"): the local database has no WhatsApp number, so these buttons don't appear. Contact details are also empty locally.
- **Real slow networks and real low-end phones**: speed was measured with Chrome's network and processor slow-down, not on a device. The hosted site may also be faster or slower than the local build.
- **Text enlarged in the phone's settings** (accessibility font size) and **landscape phones**: not in this round's size list.
- **Screen readers** (TalkBack or VoiceOver): not tested. In passing: after a "not found" on Track Order, keyboard focus jumps to the top of the page instead of the message.
- **Kiswahili wording quality**: checked only for fit and truncation, not grammar or tone.
- **Stale stock on product pages**: product pages are cached for 5 minutes. In one offline run, a 5 L item that had just sold out still said "In Stock" from the cached copy. Checkout catches it, but I did not measure how long the product page stays wrong online.
- **The 8 admin-only database changes** were not applied locally (see How this was tested). The shop does not use them.
