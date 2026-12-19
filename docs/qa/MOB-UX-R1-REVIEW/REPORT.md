# MOB-UX R1-REVIEW — how the customer website feels on a phone

Review only; no app code changed. Local production build of live (`80397ba` + docs), port 3006, local Docker DB (not reset), cart used only in the browser, checkout filled but never submitted. Chromium with touch emulation, 3× DPR. Screens: 390×844 EN and SW, 360×640 EN, 390×734 (browser bar visible) EN; plus phone-like load measurements (4× CPU slow-down, 1.6 Mbit/s, 150 ms latency). 74 screenshots, all under 150 KB, in this folder (`390-en-*`, `390-sw-*`, `360-en-*`, `390bar-en-*`). Long pages are "contact sheets" (consecutive screens side by side). SW search step timed out in the script (the EN search worked, SW layout otherwise matches EN).

## What the Owner will notice first
The site FITS and looks polished (strong hero, good Shop By Need slides, clean cards, the cart drawer and the add-to-cart glide are very good). It does not yet make the **next step obvious or reachable with a thumb**: on the product page neither the price nor the Add To Cart button is on the first screen; the shop is one 21,000 px scroll with filters that scroll away; checkout is four screens of form with the Place Order button at the very end; the contact page opens with a complaint form and no way to call or chat; the menu and search are plain.

## Scores (each criterion 0–10; page = average)

Criteria: **1** first impression · **2** hierarchy · **3** navigation/findability · **4** thumb-friendliness · **5** readability · **6** product presentation · **7** path to purchase · **8** feedback/delight · **9** consistency/polish · **10** performance feel.

| Page / section | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | **Score** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Home | 9 | 8 | 8 | 7 | 8 | 8 | 7 | 8 | 8 | 7 | **7.8** |
| Shop (all products) | 7 | 7 | 6 | 6 | 8 | 7 | 7 | 6 | 8 | 6 | **6.8** |
| Category / brand filtered | 7 | 7 | 6 | 6 | 8 | 7 | 7 | 6 | 8 | 7 | **6.9** |
| Search | 7 | 7 | 7 | 8 | 8 | 4 | 6 | 6 | 7 | 8 | **6.8** |
| Product page | 6 | 6 | 7 | 5 | 8 | 9 | 6 | 8 | 8 | 9 | **7.2** |
| Cart drawer | 8 | 9 | 7 | 8 | 8 | 7 | 9 | 8 | 8 | 9 | **8.1** |
| Cart page | 8 | 9 | 7 | 7 | 8 | 7 | 8 | 7 | 8 | 9 | **7.8** |
| Checkout | 7 | 6 | 6 | 5 | 8 | 6 | 5 | 6 | 7 | 8 | **6.4** |
| Track order | 7 | 8 | 6 | 7 | 8 | 7 | 7 | 6 | 8 | 9 | **7.3** |
| Contact | 5 | 4 | 6 | 5 | 8 | 7 | 5 | 6 | 7 | 9 | **6.2** |
| Menu + language | 7 | 8 | 7 | 7 | 9 | 6 | 6 | 7 | 8 | 9 | **7.4** |
| 404 | 8 | 8 | 8 | 7 | 8 | 8 | 7 | 7 | 8 | 9 | **7.8** |
| **Whole site** | | | | | | | | | | | **7.2** |

Kiswahili: same scores; strings are longer but nothing clips (the add-to-cart row, chips, size buttons and menu all fit at 360 and 390).

### Why points were lost (per page)
- **Home (7.8)** — Strong first screen (9), but the main action ("Shop All Products") sits mid-screen, not near the thumb, and the secondary "Browse Categories" is a text link (4: 7). The six categories are only reachable after scrolling ~1,000 px of slides or via the menu (3: 8). The page is 7,400 px with videos/slides: on the slowed phone profile FCP 1.0 s, LCP 1.8 s, load 4.9 s, 828 KB (10: 7). Carousel arrows are small; cards in the shelf are cut at the edge with no hint of how many there are (8: 8).
- **Shop (6.8)** — 95 products render as one 21,056 px page (10: 6), the filter chips and sort scroll away so changing category at product 40 means scrolling to the top (3: 6, 4: 6). Only 3 of 6 category chips are visible, brand filtering is hidden (3). Photos use ~35 % of the card height and names take 3 lines with an empty band before the price (6: 7). No skeletons while images load, no confirmation after the "+" (8: 6).
- **Category / brand (6.9)** — same as Shop; the "Brand: Multix ×" chip is a good pattern. Result count and Only-1-left urgency are good.
- **Search (6.8)** — suggestions are text only: no photo, size or price (6: 4); nothing shown before typing (no popular searches or categories); the previous page's content peeks behind the results.
- **Product (7.2)** — photo and size buttons are excellent (6: 9). But at 390×844 the first screen is breadcrumb (two lines) + a 343 px photo + thumbnails: the name, price and Add To Cart are all below the fold (1: 6, 2: 6, 4: 5, 7: 6). The primary action is mid-page, not in the thumb zone, and scrolls away while reading details.
- **Cart drawer (8.1)** — best screen: clear, big Checkout button at the bottom. Loses a little for the large empty middle with one item and no suggestion or "add more" prompt (6, 3).
- **Cart page (7.8)** — clear summary; Checkout button is not sticky once there are several items; "Continue Shopping" is a text link.
- **Checkout (6.4)** — one long form (4 screens at 390 wide, then the summary and Place Order at the very end). No steps/progress (2: 6), no running total near the button (7: 5), the primary action is at the bottom of a long scroll (4: 5). The preferred-delivery-time control is a scroll wheel inside a scrolling page (awkward on touch: 4, 8). Fields are good (large, labelled, "Required/Optional" tags, helper text).
- **Track order (7.3)** — simple and clear; loses for no "recent order" shortcut and for the sticky "View Cart" pill sitting over a page unrelated to buying.
- **Contact (6.2)** — page title says "Talk To Us" but the first and largest thing is "Report A Problem With Your Order" (a form). There is no tap-to-call or WhatsApp button, no opening hours/delivery-areas summary at the top (1: 5, 2: 4, 7: 5). (Phone/WhatsApp values are placeholders until the Owner sets them in admin, so the buttons must only appear when real values exist.)
- **Menu + language (7.4)** — clean and readable, but the lower half of the panel is empty; no search box, no Track/Cart shortcuts, no help (6, 7).
- **404 (7.8)** — good recovery path (category cards); the two buttons are not full width and sit high.
- **Everywhere** — the dark "View Cart · 1 item" pill is a good idea but shows on informational pages (Track, Contact, 404) and covers the last 70 px of content; the draft banner ("PROOF DRAFT") takes 54 px on every first screen (remove before launch; ignore in rating).

## Prioritised recommendations

Owner areas: HOME-A (hero, logos, Shop By Need) · HOME-B (shelf, Surfex, ordering, closing, footer) · NAV (header, menu, search, cart drawer, dock, WhatsApp, language) · SHOP · PDP · FLOW (cart page, checkout, order received, track, contact, 404). All below 1024 px only; laptop untouched; same products, prices, brand and approved copy.

### P1 — big win

**P1-1 PDP — price and Add To Cart on the first screen, plus a sticky Add bar** (screens `390-en-09-pdp-first-screen`, `390-en-10-pdp-scroll`)
Problem: at 390×844 the first screen shows only breadcrumb + photo + thumbnails; price/CTA are 1.2 screens down and scroll away.
Change (below 640 px): (a) breadcrumb collapses to one line: "‹ Housekeeping" back link (44 px high) instead of the 2-line trail; (b) photo frame height capped at 260–300 px (`max-height: 34svh`, still contained and centred) so brand, name, price and the size chips appear above the fold; (c) a **sticky bottom Add bar**: 64 px tall + safe-area, white with a top shadow, shows `TSh 42,000 · 5LT` on the left and a 48 px high pill button "Add To Cart" on the right (button uses the same width-glide to "View Cart"); it appears only while the inline Add row is off-screen (IntersectionObserver) and disappears when it scrolls into view; when the item is in the cart it becomes the existing "View Cart · N item" bar (one component, no double bars). Sold out: the bar shows "Out Of Stock" disabled. Size changes update the bar.
Effect: the buy action is always one thumb-tap away; fewer scrolls to buy; expected strongest conversion gain. Criteria 1,2,4,7.
Owner: **PDP** (with **NAV** for the shared bottom-bar slot, see rules).

**P1-2 SHOP — sticky filter bar + bottom-sheet filters** (`390-en-03`, `04`, `05`)
Problem: category chips/sort scroll away; only 3 chips visible; brand filter hidden.
Change: after the page title scrolls out, a 52 px sticky bar under the header holds the category chips (horizontal scroll, active chip scrolled into view, 44 px high) and a "Filter & Sort" button with a badge showing the number of active filters. The button opens a bottom sheet (rules below) with: Sort (radio list), Brand (checkbox chips), Category (chips), a live "Show 18 Products" primary button and "Clear". The existing result-count text stays. Keep the existing "Brand: Multix ×" chip.
Effect: change category/sort at any point of a long list; discoverability of brands. Criteria 3,4.
Owner: **SHOP**.

**P1-3 SHOP — don't render 95 products at once** (`04-shop-scroll`, page 21,056 px; LCP 2.0 s on slow phone)
Change: show 24 products, then a full-width "Show More Products (71 left)" button (44–48 px) that appends 24 more (keeps scroll position; the URL keeps `?page=`/count so Back works); a round "back to top" button (44 px, bottom-right above the dock) appears after 2 screens. Sorting/filtering resets to the first 24.
Effect: faster first render and less to scroll; criteria 10,3.
Owner: **SHOP**.

**P1-4 SHOP — better product cards on a phone** (`390-en-03`)
Problem: photo area is only ~100 px of a 245 px card, names wrap to 3 lines leaving an empty band, price and "+" are small in the corner.
Change: keep the 2-column grid and approved card content; photo frame taller (aspect 1:1.05, photo `object-contain` at ~75 % of the frame), name limited to 2 lines (`line-clamp-2`, 15 px/20 px bold), size chip stays, price 17 px bold, the "+" becomes a 44 px circle with a 2 px white ring and slight shadow, whole card tappable (already) and a 120 ms press scale (0.98). After adding, show the quantity pill (already) AND a small cart-badge "bump" in the header (see P1-6). Out-of-stock shows the existing "Out of stock" button; no dimming.
Effect: clearer products, quicker scanning, fewer wasted pixels. Criteria 6,8.
Owner: **SHOP**.

**P1-5 NAV — a mobile bottom dock (Home · Shop · Search · Cart · Help)** (all screens)
Problem: every navigation action is at the top; the menu is a full-screen takeover.
Change (below 768 px): 56 px dock (+ safe-area) with 5 items: Home, Shop, Search (opens the search sheet), Cart (badge with count; opens the drawer), Help (WhatsApp / Contact — when a real WhatsApp number is configured, otherwise links to Contact). Active item in brand blue with a 3 px top indicator; labels 12 px (icons 24 px, 44 × 56 tap). Hidden on Cart, Checkout and when the keyboard is open; hides on scroll-down and returns on scroll-up (150 ms). The existing floating "View Cart" pill and the WhatsApp support button are replaced by the dock's Cart/Help items on phones (one system, see rules); the PDP Add bar (P1-1) sits above the dock only on product pages and replaces it there (dock slides away while the Add bar shows).
Effect: thumb-zone navigation; criteria 3,4,8.
Owner: **NAV**.

**P1-6 NAV — search that sells** (`390-en-08-search-typed`)
Change: full-screen sheet from the search icon (or dock). Before typing: "Popular Searches" chips (Bleach, Detergent, Dish Soap — taken from best sellers) and the 6 category chips. After 2 letters: result rows 64 px high with a 44 px photo, name, size, price and a "+" button (add directly); max 6 rows then "See All 14 Results". Keep the existing close button and keyboard handling; show recent searches (last 5, local only) with a clear link. Empty result: "No Match For 'xyz'" + category chips + Contact link.
Effect: products found and bought from search in two taps. Criteria 3,6,7.
Owner: **NAV**.

**P1-7 FLOW — checkout with a sticky total and clearer steps** (`390-en-15`, `16`, `17`)
Problem: four screens of form; Place Order only at the end; delivery-time wheel inside a scrolling page.
Change: (a) a sticky bottom bar (68 px + safe-area): "Total TSh 42,000" and "Place Order" primary button; it shows "Choose Your Area To See Delivery" disabled until the area is chosen (existing validation rules unchanged); (b) three numbered section headers ("1 Your Details · 2 Delivery · 3 Payment") with a thin progress line that fills as sections are completed; completed sections collapse to a one-line summary with an "Edit" link; (c) replace the scroll wheel for preferred time by the existing time slots as wrapping 44 px chips ("No Preference" first); (d) keyboard hints: phone `inputmode="tel"` + `autocomplete="tel"`, name `autocomplete="name"`, address `street-address`; (e) remember details on this phone (localStorage, opt-out) for repeat orders.
Effect: lower abandonment on the longest page. Criteria 2,4,7.
Owner: **FLOW**.

**P1-8 FLOW — contact that leads with ways to talk to us** (`390-en-19`)
Change: top of page: three 56 px action cards in a column — "Chat On WhatsApp", "Call Us" (tap-to-call) — each shown only when the real number is configured in admin settings (never the placeholder) — and "Track Your Order"; below: "Where We Deliver" (collapsed list), "Returns And Refunds" (accordion); the report-a-problem form moves under an accordion titled "Report A Problem With Your Order" (open when arriving from the order page or `#returns`). Approved copy reused; new labels in EN/SW Title Case.
Effect: the most common need (ask a question) is one tap; criteria 1,2,7.
Owner: **FLOW**.

**P1-9 HOME-A — a shop path inside the first screen** (`390-en-01`, `360-en-01`)
Change: keep headline, copy and the "Shop All Products" button. Under the buttons add a one-row horizontal chip strip of the six categories (44 px chips with the same names as the menu, snap scrolling), replacing the underlined "Browse Categories" link (the link text becomes the strip's first chip "All Categories" scroll anchor to Shop By Need). Reduce hero top padding by ~16 px and keep the photo block starting at about 70 % of the screen so the strip is visible at 390×844 and 360×640. Add a three-item trust row below the photo (uses approved copy only: "Pay When It Arrives" · "Genuine Stock" · "Dar es Salaam Delivery").
Effect: a one-tap path to the right shelf from the very first screen. Criteria 1,3,7.
Owner: **HOME-A** (trust row copy: HOME-B/FLOW confirm).

**P1-10 NAV — one consistent bottom-bar system and a richer menu**
Change: (a) bottom-bar rules (below): the "View Cart" pill is retired in favour of the dock's cart item + the PDP Add bar, and never appears on Track, Contact, 404, Cart or Checkout; (b) menu (`22-menu-open`): add a 48 px search field at the top, "Track Order", "Cart (n)" and "Chat On WhatsApp" (when configured) as a 2×2 grid of 56 px tiles above "Shop By Category" (chips with category photos optional P2), move the language switch to the bottom of the panel as a full-width segmented control (so the thumb reaches it), and use the empty space for "Delivering across selected Dar es Salaam areas".
Effect: fewer taps to the common tasks; removes empty space and overlapping floaters. Criteria 3,4,9.
Owner: **NAV**.

### P2 — good improvements
- **PDP** — tap the photo to open a full-screen zoom (pinch/double-tap, close button 44 px); "Goes Well With" as a horizontal snap rail (2.3 cards visible) instead of a long grid; Delivery & Payment card collapses to a 2-line summary "Pay when it arrives · Dar es Salaam delivery" with "Details" (reduces scrolling before Product Details); quantity changes show "TSh 84,000" live in the Add bar.
- **SHOP** — skeleton cards (grey photo + two bars, 400 ms min) while products/images load; "Added" micro-feedback: header cart badge bumps (scale 1.15, 200 ms) and a 1.6 s toast "Added To Cart · View" above the dock for the first add of a session; lazy-load below the first 6 images and set `sizes` for 2-column.
- **NAV** — cart drawer: when only 1–2 items, show a "You May Also Need" 2-item mini rail (best sellers of the same category) to fill the empty middle; swipe-down to close on the drawer/menu/sheets (≥ 80 px drag); announcement bar: dismissible for the session.
- **FLOW** — cart page: sticky Checkout bar when the list is longer than one screen; "Continue Shopping" becomes a 44 px secondary button; order-received page: big success check, order number with a "Copy" button, WhatsApp-share of the order (when configured), "Track This Order" button prefilled; Track Order: remember last order number/phone locally ("Check Order JU-10428").
- **HOME-B** — shelf cards 2.3 visible with dots/progress and 44 px arrows; "Surfex" video poster first and `preload="none"` (saves data); "How Ordering Works" steps as a compact horizontal stepper; footer link groups as accordions (open one at a time) to shorten the page by ~500 px; closing band CTA full width.
- **HOME-A** — brand logo strip auto-scrolls slowly with pause on touch; Shop By Need slide dots enlarged to 44 px tap zones and swipe hint ("Swipe") only on first visit.
- **All** — press feedback (see rules), consistent "‹" back affordance on sub-pages.

### P3 — nice to have
- "Add To Home Screen" prompt after the second visit (PWA manifest) — good for repeat shoppers on Android.
- Order-again from a past order number; saved addresses.
- WhatsApp "Share This Product" on the PDP (very natural in Tanzania).
- Low-data mode: honour `Save-Data` (no hero video, smaller images).
- Haptic tick (`navigator.vibrate(8)`) on add to cart on Android.
- Recommend NOT doing (not a fit): swipe galleries on the PDP (there is one picture per product; size thumbnails already switch), infinite autoplay carousels, push notifications, account sign-up walls.

## Mobile design rules (below 1024 px; laptop rules unchanged)

**Type scale** (Plus Jakarta/Manrope as today): body 16/24 (never below 14), secondary 14/20, captions/chips 12/16 only for decorative labels, button 16 bold (14 when compact), H1 30/34 (28 at ≤ 360), H2 22/28, H3 18/24, price 24–28 black. Line length ≤ 38 characters in cards, ≤ 65 elsewhere. Inputs 16 px.
**Spacing scale** (4-based): 4 · 8 · 12 · 16 · 24 · 32 · 48. Page side padding 16 (20 on ≥ 414). Section gap 32 (24 inside cards). Card padding 16. Gap between cards 12. Gap between label and field 6, between fields 16.
**Radii**: 12 inputs and small cards, 16 cards, 24 hero/feature panels and sheets (top corners), full pill for buttons, chips and quantity steppers.
**Buttons**: primary = brand blue (or ink) pill, 48 px high (56 for the main CTA of a screen), full width inside cards and sheets, 16 px bold; secondary = white pill with 2 px border; text links ≥ 44 px tap area (padding, not size). Icon buttons 44 × 44 minimum (48 in the header and dock). Disabled = 40 % opacity and an explanation line, never silently.
**Cards**: white on slate-50 page sections, 1 px slate-200 border, soft two-layer shadow, 16 radius, whole card is the link, photo area white; price in ink, brand in blue 12 caps allowed, size chip outlined; no hover-only information.
**Bottom sheet / drawer**: slides up in 280 ms (`cubic-bezier(.32,.72,0,1)`), max height 88 svh, top radius 24, 4 × 36 px grab handle, backdrop slate-950 at 40 %, close button 44 px in the header, header 56 px sticky, footer action area sticky with `padding-bottom: max(16px, env(safe-area-inset-bottom))`, drag-down ≥ 80 px or backdrop tap closes, focus is trapped and restored; body scroll locked. Use for: filter & sort, search, cart (existing drawer keeps its look), language.
**Sticky bars** (one bottom system, never two stacked): header 64 px (z-40); announcement bar 40 px scrolls away (z-10); **bottom dock** 56 px + safe area (z-50) on Home, Shop, Track, Contact, 404; **PDP Add bar** 64 px + safe area replaces the dock on product pages; **checkout total bar** 68 px + safe area replaces the dock on Checkout; no bottom bar on Cart (its own button) . The WhatsApp/support button is not a floating circle on phones: it lives in the dock's "Help" item (desktop keeps its circle). Page content gets `padding-bottom` equal to the bar height so nothing is hidden. Z-order follows the existing contract: 10 announcement, 40 header, 50 floating actions/dock/bars, 60 modal surfaces (drawer, menu, sheets), 70 skip link. Bars hide while the keyboard is open.
**Motion**: tap feedback 100–120 ms (`scale(.97)` + slightly darker background); state changes 200 ms ease-out; sheets/drawers 280 ms `cubic-bezier(.32,.72,0,1)`; width/size glides 380 ms same curve; cross-fades 200–300 ms; page scroll glides 380–700 ms eased and cancelable. Animate transform/opacity (and the two widths we already animate); never animate layout of whole sections. Reduced motion (system or the footer toggle) = instant swaps, no parallax or autoplay.
**Feedback**: every tap shows a state within 100 ms; add-to-cart: quantity pill + header badge bump; loading > 300 ms shows a skeleton, > 1 s a centred loader in the content area (never a blank box); errors appear next to the field and in a summary at the top; toasts 2 s, one at a time, above the bottom bar.
**Images**: product photos `object-contain` on white with 8–12 % padding, quality 85–90, sizes hints per layout (2-col card 50vw), hero images ≤ 120 KB on phones.
**Accessibility**: visible 2 px brand focus ring, contrast AA, labels above fields, `inputmode`/`autocomplete` on every field, 44 × 44 targets with 8 px spacing.

## Notes for the build workers
- Recommended order: NAV (dock + sheet + bar contract) first, because PDP, SHOP and FLOW bars depend on it; then PDP / SHOP / FLOW in parallel; HOME-A/B last.
- Each item must keep ≥ 1024 px pixel-identical (use `max-lg:` / `@media (max-width:1023.98px)`), reuse existing EN/SW strings where possible, and add any new label in Title Case in both languages (sentences stay sentence case).
- Phone/WhatsApp buttons depend on real numbers entered in admin settings; until then they must not render (the code currently has a placeholder number).
- Measure again after the build with this same script (`tmp/adm-product-edit/ux.mjs` approach: 12 pages × 4 phone configs + slow-phone vitals).

## Measurements used (slow-phone profile: 4× CPU, 1.6 Mbit/s, 150 ms)

| Page | FCP | LCP | Load | Transferred | Page height | CLS |
|---|---|---|---|---|---|---|
| Home | 1.0 s | 1.8 s | 4.9 s | 828 KB | 7,416 px | 0.001 |
| Shop | 0.5 s | 2.0 s | 2.7 s | 288 KB | 21,056 px | 0 |
| Product | 0.5 s | 0.5 s | 0.6 s | 101 KB | 3,498 px | 0 |
| Cart | 0.3 s | 0.3 s | 0.3 s | 63 KB | 1,942 px | 0 |
| Checkout | 0.3 s | 0.8 s | 0.4 s | 44 KB | 3,150 px | 0 |
| Track order | 0.3 s | 0.4 s | 0.4 s | 29 KB | 2,302 px | 0 |
| Contact | 0.3 s | 0.4 s | 0.4 s | 44 KB | 2,991 px | 0 |

(SW values within ±10 %.) The home page is the only heavy one (video/slides); everything else is fast and stable.

## Screenshot index (docs/qa/MOB-UX-R1-REVIEW/)
`01-home-first-screen`, `02-home-scroll`, `03-shop-first-screen`, `04-shop-scroll`, `05-shop-sort-open`, `06-category-laundry`, `07-brand-filter`, `08-search-typed`, `09-pdp-first-screen`, `10-pdp-scroll`, `11-pdp-other-size`, `12-pdp-added`, `13-cart-drawer`, `14-cart-page`, `15-checkout-first-screen`, `16-checkout-filled`, `17-checkout-scroll`, `18-track-order`, `19-contact`, `20-contact-scroll`, `21-404`, `22-menu-open`, `23-after-language-switch` — prefixed `390-en-`, `390-sw-` (SW search missing), `360-en-` (same set) and `390bar-en-` (home, product, cart, checkout first screens).
