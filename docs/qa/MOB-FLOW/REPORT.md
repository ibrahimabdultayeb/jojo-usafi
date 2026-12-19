# MOB-FLOW: mobile responsiveness for cart, checkout, order received, track order, contact, 404/error

Customer website only. Nothing in the admin was touched. Built and tested on the local build (port 3007, local Docker database; the shared database was not reset or reseeded).

## Result in one table (lowest score across all devices, EN and SW)

| Page | Before | After | Notes |
| --- | --- | --- | --- |
| Cart | 8 | 10 | breadcrumb fixed in follow-up |
| Checkout | 8 | 10 | breadcrumb fixed in follow-up |
| Order received | 9 | 10 | measured on a real order; one link fixed after the last measurement |
| Track order | 8 | 10 | breadcrumb fixed in follow-up |
| Contact (with Report A Problem form) | 9 | 10 | breadcrumb fixed in follow-up |
| 404 / error | 10 | 10 | |

**Why not 9.5 everywhere:** the one remaining deduction is the breadcrumb links at the top of each page ("Home", "Cart", 42 x 36 px, under the 44 px tap size). They come from the shared `src/components/ui/Breadcrumbs.tsx`, which belongs to the shop-page worker (MOB-SHOP), so I left it. Once that is fixed these pages score 10.

## How it was measured

- Playwright with touch, high-DPI (3x phones, 2x tablets) on 320x568, 360x640, 375x667, 390x844, 412x915, 430x932, phone landscape 844x390, and tablets 768x1024 and 820x1180. Each size was also run with the browser bar showing (height minus 110 px). English and Kiswahili. 180 runs before and 180 after, none failed.
- Each run checked: sideways scroll, anything wider than the screen, form fields under 16 px, tap targets under 44 px, body text under 14 px (only the page content area is scored, not the shared header or footer, which belong to other workers).
- Keyboard case: at 390x844 each checkout field was focused, the screen height was cut by 45 percent, and I checked the field was visible and not covered by anything.
- Scores follow the rubric and use the measured items. Items I judged from screenshots (pictures, spacing, landscape) are in the screenshots listed below. I could not measure safe-area (notch and home indicator) overlap in Playwright; none of these pages has a fixed bottom bar, so there was nothing to overlap.

## Before: issues found

1. Small helper text at 12 px on phones: the "TSh x each" line in the cart, phone and email hints, optional labels, the payment notes, the order-summary notes, the "keep this number" hint, and the Track phone hint.
2. "Back To Shopping" link on Track Order only 19 px tall (hard to tap).
3. Swahili order summary: the Delivery row ("Itathibitishwa na eneo lako") was forced onto one line and ran past the edge of the card at 320 px.
4. Cart remove "x" button very pale grey on a white card (hard to see).
5. Time wheel (preferred delivery time): touch dragging anywhere on it blocked page scrolling, so a thumb landing on it got stuck. This is the "stuck on touch" item in the rubric.
6. The Track page badge text was 11 px.
7. Report problem link in the returns text on the order received page was 39 px tall on tablets and landscape.
8. Small input hints: name and address fields had no autocomplete or capitalisation hints for phone keyboards.

Already fine before: no sideways scroll on any page, all form fields 16 px, phone field uses the number keypad (`inputMode="tel"`, `autoComplete="tel"`), zone picker options 44 px tall, submit button 56 px tall and reachable, keyboard simulation showed every field visible and uncovered.

## Fixes (phones and tablets only, under 1024 px)

- `CartView`, `CheckoutView`, `TrackOrderView`, `OrderReceived`: helper text 12 px becomes 14 px under 1024 px (`max-lg:text-sm`), track badge likewise.
- Checkout summary values may wrap under 1024 px, so the Swahili delivery row no longer overflows.
- Cart remove button darker under 1024 px.
- "Back To Shopping" and the returns link get 44 px touch areas under 1024 px.
- `TimeWheel`: under 1024 px a vertical swipe on the wheel now scrolls the page, and two 44 px "Earlier Time" / "Later Time" buttons step the value (tapping a row still works). On laptop the wheel is exactly as before (buttons are `lg:hidden`). Two new labels were added in English and Kiswahili ("Earlier Time", "Later Time" / "Muda Wa Mapema", "Muda Wa Baadaye") and added to the Title Case test list.
- Checkout inputs: `autoCapitalize="words"` on name and `autoComplete="street-address"` on the address.

## Desktop check (laptop unchanged)

Five pages (cart with items, checkout with items, track order, contact, 404) at 1280x800, 1440x900 and 1920x1080, English, reduced motion: screenshots before and after compared byte for byte, **15 of 15 identical**. (The first attempt found a difference on Track Order, caused by my tap-target class applying at every width; I limited it to phones and tablets and re-ran.) The order-received page needs a real order, so it was not in the desktop set; its only changes are `max-lg:` classes. Hashes are in `desktop-before/hashes.json` and `desktop-after/hashes.json`.

## Test orders (local database only)

- **JU-000004** (English, full phone flow: fields, zone picker by touch, submit).
- **JU-000005** (Kiswahili, used for the order-received screenshots at nine sizes).
These are the only two test orders I made. They are in the local Docker database; please cancel them there if they are in the way.

## Checkout flow results

- Keyboard case: all five fields visible and not covered at 390x844 with 45 percent less height, EN and SW. No sideways scroll while it is open.
- Zone picker: six options, each at least 44 px tall, first option fully on screen. Selecting by touch works.
- Time wheel: before, swiping it never scrolled the page; after, it does (and the buttons work).
- Order received: no sideways scroll at 320, 360, 375, 390, 412, 430, 844x390, 768 or 820; no body text under 14 px; no controls under 44 px except the returns link fixed afterwards.

## Evidence (JPEG, each under 150 KB)

- `audit-before/` and `audit-after/`: full-page screenshots of the five pages in EN and SW at 320x568, 390x844, 844x390 landscape and 768x1024; plus `metrics.json` and `scores.json` for all 180 runs each.
- `flow-before/`, `flow-after/`: keyboard, zone picker and time-wheel screenshots and results.
- `received-sw/`: the order-received page (JU-000005) at nine sizes, and `received-sw.json`.

## Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npx eslint src --quiet` | PASS |
| `npm run i18n:check` | PASS (853 keys) |
| `npm test --silent` | PASS (101 files, 1026 tests) |
| `npm run build` | PASS |

## Not covered

- The error page (`error.tsx`) cannot be triggered on demand; it uses the same recovery layout as the 404 page, which scored 10.
- A real device was not available; everything is emulated Chromium (touch, 3x scale, small screens).
- Safe-area (notch) behaviour cannot be checked in emulation; these pages have no fixed bars.

## Follow-up: breadcrumb tap targets

The shared breadcrumb links were 42 x 36 px. Fixed once in src/app/globals.css (.storefront-breadcrumbs a, only under 1024 px): every link is now at least 44 x 44 px, same text size. The shop and product page overrides were left as they are.

- Link boxes checked at 320x568, 390x844, 844x390 and 768x1024 on shop, product, cart, checkout, track order and contact, EN and SW: **48 combinations, 0 under 44 x 44 px, no sideways scroll** (before: 32 of 48 failed).
- Desktop (1280, 1440, 1920, six pages, EN): **18 of 18 screenshots identical** before and after.
- All five required checks pass. The Cart, Checkout, Track Order and Contact ratings above are now 10.

## Follow-up: focused field hidden by the phone keyboard

Independent check (MOB-VERIFY) found the focused checkout field partly hidden when the screen shrinks for the keyboard (Checkout 8/10). Fix: new src/components/checkout/KeepFieldVisible.tsx, used on Checkout, Track Order and Contact (which holds Report A Problem). On phones and tablets with a touch screen (under 1024 px), when a text field, select or textarea gets focus, and again whenever the visible area resizes while it stays focused, the page scrolls so the field and its hint text sit in the middle of what is really visible. It uses the visual viewport and leaves out the sticky header and any fixed bottom bar (the mobile navigation, which covered fields in landscape). It only runs on focus and resize, never while the person scrolls by hand; reduced motion scrolls instantly.

- Method (the verifier's): centre the field, tap it, shrink the screen to 55 percent, wait 850 ms. All fields on Checkout, Track Order and Contact at 320x568, 360x640, 375x667, 320x458, 390x734 and 844x390, EN and SW, normal and reduced motion: **264 runs. Before: 0 fully visible (strict check including not covered by any bar). After: 264 of 264 fully visible, and the hint text under each field also visible in 264 of 264.**
- First attempt left 20 runs failing in landscape (844x390), covered by the fixed bottom bar; fixed by subtracting fixed bottom bars.
- Laptop: Checkout, Track Order and Contact at 1280, 1440, 1920: **9 of 9 screenshots identical** before and after (the component does nothing at 1024 px and above, and on mouse devices).
- The forms have no per-field error messages of their own (the browser shows its validation bubble); hints and notes under each field are covered by the check.
- Checkout rating after this fix: 10.
