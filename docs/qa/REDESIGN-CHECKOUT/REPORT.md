# Mobile cart, checkout and receipt

23 December 2026 · Local production build `c850deff` on setup `f3cceae3`

**Two double-taps created two orders, one each.** The database stayed at `127.0.0.1:54321`. Both receipts persisted after refresh. Copy and automatic tracking worked.

| Local test | Order count | Placement requests | Matching rows after refresh |
| --- | --- | --- | --- |
| [390×844 EN · JU-000047](receipt.jpg) | 308 → 309 | 1 | 1 |
| [820×1180 SW · JU-000048](receipt-sw.jpg) | 309 → 310 | 1 | 1 |

## Design and screenshots

[Overview](overview.jpg) · [Full cart](full-cart.jpg) · [Large total](large-total-sw.jpg) · [Empty](empty-sw.jpg) · [Details](details.jpg) · [Glide Select](area-landscape.jpg) · [Delivery](delivery.jpg) · [Times](time-slots.jpg) · [Payment](payment.jpg) · [768 EN](tablet-en.jpg) · [820 SW](tablet-sw.jpg) · [Tracking and returns](track.jpg)

The comparisons show the mockup on the left and the site on the right. [Cart](compare-cart.jpg) · [Details](compare-details.jpg) · [Payment](compare-payment.jpg) · [Receipt](compare-receipt.jpg). The three-line basket is a layout test. Orders used one item. The receipt mockup uses sample details.

Two review passes adjusted photo scale, progress visibility, landscape dropdown clearance, tablet photos and folded phone numbers. The language switch stays in the slim header so changing language preserves the visible field. At 768–1023px the summary sits beside the form.

`CartView`, `CheckoutView`, `CheckoutBar` and `OrderReceived` share `purchase.css`. Below 1024px, `.jojo-storefront:has(.checkout-header)` hides the announcement and shared header while retaining the height Glide Select measures. `KeepFieldVisible` and `TimeChips` measure the visible header. The hook ends when the form unmounts. No edits to shared navigation, drawer, pricing, stock rules or order processing.

## Browser checks

- Chromium touch emulation passed in EN and SW at 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024 and 820×1180. Tested all steps, both edits, [errors](errors-sw.jpg), [resized keyboard space](keyboard.jpg), [offline retry](offline-sw.jpg), Back and six-line carts. Tested normal and reduced motion, scroll lock and footer hit targets.
- Across 196 screen states, 1,134 checks found a maximum offset of 0.008 CSS px. Measured icon-only controls and numbers on both axes, inline icons vertically against their row. No horizontal page overflow. All 18 laptop captures matched the baseline byte for byte across three pages, two languages and widths 1024, 1440 and 1920. Receipt comparisons used a local fixture.
- **11/14 original tests passed** with only the port changed to 3406. MOBILE-FIX-CHECKOUT-2 passed 5/5. MOBILE-FIX-CHECKOUT-1 passed 5/6, with one test targeting the hidden menu. CHECKOUT-BAR-FIX passed 1/3, with two T5 checks expecting a second Continue button. **[Three updated checks](checkout.test.mjs) passed** for single-action edits, language, history and Cart panel dismissal. Keep the original reports intact when adopting these checks.

## Verification and limits

`npm run build`, `npm run typecheck`, `npm test` (1,823), `npm run i18n:check` (2,546 keys) and `npm run lint` passed. ESLint reported 17 warnings outside the changes. No physical device or offline cold-start test. The two local orders remain. Port 3406 stopped. No live visits, push, deployment or migration.
