# Checkout fixes · 23 December 2026

## What changed

I reproduced all three issues after merging setup at `4d8f0266`.

- **Reviewing details.** The 320px Kiswahili summary gave the 110px name only 87px and the 233px address only 178px. The completed steps now use the full column for the name, phone, area, address, instructions and optional time. The tick and Edit share one button at least 44px tall.
- **Area picker.** The WebKit warning was on step 2, after correcting the phone. The row entrance added 14px to the scroll height. The observer changed the menu limit from 252 to 266px and back, resizing its own list. Only the animated checkout picker now measures the untransformed row container. Motion and input handling are unchanged.
- **Phone feedback.** Clearing the error removed a 46px block before Delivery. The error now replaces the hint in the same space on stepped checkout. The text width keeps both messages to two lines at the tested sizes.

## Before and after

| 320px · Kiswahili | Before | After |
|---|---|---|
| Payment review | ![Cut name and address](evidence/before-review-320-sw.png) | ![Full details and instructions](evidence/after-review-320-sw.png) |
| Four-digit phone | ![Error and hint stacked](evidence/before-phone-320-sw.png) | ![Error in the hint space](evidence/after-phone-320-sw.png) |

## Browser and order checks

**32/32 passed** on Chromium and WebKit in EN and SW at 320, 360, 390, 430, 768, 820, 1024 and 1440px. [Results by case](evidence/results.json).

- All 26 stepped cases passed wrong and corrected phone, Back, both edits, refresh, 120-character unbroken text and multiline address checks. No clipping or sideways scroll. The field below the phone moved 0px. Chromium’s 320px SW shift fell from **0.037 to 0**. WebKit reports positions only.
- WebKit 820px EN warnings fell from **5/5 to 0/5** repeats. Keyboard, touch and reduced motion passed. Frame samples at 820px retained 180ms open, 120ms close and 220ms highlight.
- The six one-page layouts matched the baseline through the checkout form pixel for pixel. Their existing 26px phone error line remains. Windows WebKit takes the stepped layout at 1024px with its scrollbar.
- Each offline submission showed recovery, then one receipt on reconnect. Local Supabase matched exactly 32 orders to the 32 test shoppers (JU-000087–118). No hosted writes.

## Build and handoff

`a51fb231` and `18aef743` cover CheckoutView, purchase.css, GlideSelect and the checkout test. Passed `npm run typecheck`, `npx eslint src`, `npm run i18n:check` (2,560 keys), `npx vitest run` (1,939 tests), `npm run build` and `node tests/qa/redesign-checkout-fixes.mjs --orders`. The browser test uses local Supabase and port 3406. Omit `--orders` for a run without orders.

Port 3406 stopped. No push or deployment. One earlier trace caught a separate 56px loading transition before the first tap. Recheck that transition after the Header changes merge.

## Cart and Checkout loading · 23 December 2026

**The main region now moves 0px during loading on both pages.** After merging setup `9183726e` with Header `fb365821`, I reproduced the Checkout jump in 192/192 visits from Cart and 48/192 cold visits below 1024px. The 48 cold cases were all slow Chromium. Chromium reported a clipped 56px rectangle. Frame measurements showed the regular header briefly returning to the page flow.

| Width | Checkout main, worst before → after | Cart main, both builds | Cart loader after route entry, before → after |
|---|---:|---:|---:|
| 320 | 60 → 0px | 0px | 142.1 → 0px |
| 390 | 60 → 0px | 0px | 280.1 → 0px |
| 768 | 66 → 0px | 0px | 370.1 → 0px |
| 820 | 66 → 0px | 0px | 448.1 → 0px |
| 1440 | 0 → 0px | 0px | 170 → 0px |

`e161c101` and `f3994b5f` reuse each heading during loading and align Lattice across loading stages. Cart previously switched from a full-page loader to a 192px block. Checkout now shows the payment note with prices, avoiding a 37.7px drop at 768px with one item. No spacer remains. The approved animations are unchanged. Short landscape screens keep the loader in normal flow.

The stepped header held at 56px, progress at y=72 and first field at y=217.8. The 68px fixed bar plus border replaces Cart’s 60px phone dock without pushing content. Navigating still switches once between Cart at y=56/64 and Checkout at y=0. Chromium can count that change on slow links. Both laptop pages start at y=116.

[Checkout loading](evidence/checkout-loading-390-sw.png) · [Checkout ready](evidence/checkout-ready-390-sw.png) · [Cart loading](evidence/cart-loading-390-sw.png) · [Cart ready](evidence/cart-ready-390-sw.png). Chromium, 390px, Kiswahili, 20 lines. Scripts were held briefly for the loading pictures.

### Remaining movement and ownership

**Both follow-ups are closed in `e5b6a550`.** Merging setup reported that the branch was up to date at `26164357`. The empty Checkout fix was present.

- **Lattice on Back.** The earlier strict run caught a 38px jump and [5 of 36 focused returns](evidence/back-to-cart.csv) moved 34–38px. In this pass I reproduced two jumps in 72 returns. Both came before the canonical link existed. `WorkspaceLoader` now marks Cart and Checkout with the locale-independent path on the first render. Their styles use that marker. Link overlays and other pages get no marker.
- **Compact header.** At 360–1023px the compact wordmark now reserves 6.167em. The wordmark stays hidden below 360px. Laptop styling keeps its existing 6.016em. Checkout uses its own centred title, so I also reserved the measured Manrope width for each translation and aligned the text to the start of that space.

| Font swap | Horizontal movement before | After |
|---|---:|---:|
| [Search, English](evidence/fixed-cart-header-360-en.png) and [Kiswahili](evidence/fixed-cart-header-360-sw.png) | 7.34px | 0px |
| [Checkout, English](evidence/fixed-checkout-header-320-en.png) | 4.48px | 0px |
| [Checkout, Kiswahili](evidence/fixed-checkout-header-320-sw.png) | 3.20px | 0px |

[904 font comparisons](evidence/compact-fonts.csv) covered every integer width from 320 through 430px, plus 768 and 820px, in both languages and engines. I held the fonts back, then loaded them. The control and title boxes held position and size. The font swap still changes the shape of the letters. Both prompts fit before and after. The smallest space left inside the loaded search field was 13.66px in English and 34.14px in Kiswahili.

[Strict measurements](evidence/route-loader.csv) include 72/72 slow returns to Cart (320, 768, 820px) and 480/480 paired journeys across the full matrix. Lattice and the destination main region moved 0px. Eight of the focused returns caught the original timing with no canonical link yet. A network change interrupted stylesheet requests in one earlier run. The full repeat used the same assertions.

Header passed 36/36. Both delayed hydration cases passed. The old desktop check timed out because Shop now imports draggable tabs only below 1024px. The updated test verifies the category links at 1440px, then resizes to 820px for the original motion assertions. It also checks for stray purchase markers. Separate delayed starts on Cart, Checkout, Contact and Shop in both languages and engines found no hydration warnings. No Shop code changed.

The Header and hydration runs used in-memory port overrides for 3406. Run `tests/qa/cart-checkout-loading.mjs` with a new output path and `12 12 --back-to-cart` for one set of 36 returns. Typecheck, ESLint on src and the changed tests, i18n (2,560 keys), Vitest (1,939 tests) and build passed. Local Supabase only. No migrations, orders, push or deployment. Port 3406 stopped.

### Original loading checks

[All 320 combinations](evidence/loading.csv) had three repeats per build, 960 page visits each. Fresh starts and both link directions, EN/SW, 1 and 20 saved lines, normal and slow. Slow used 150ms and 200KB/s with 4× CPU slowdown in Chromium. WebKit used per-response delays and native CPU. WebKit clicked the same links after 93 baseline tap attempts reported cancelled navigation. Mobile Chromium tapped.

No [Cart photo shift](../REDESIGN-STARTUP/REPORT.md) in Chromium, including 36 extra slow starts without frame reads. Both browsers recorded stable mobile offsets and up to 1px laptop rounding during row motion. All 16 laptop comparisons matched in the visible purchase area and overall dimensions. Some below-fold captures differed at entering rows and lazy photos.

Run `node tests/qa/cart-checkout-loading.mjs new-run.jsonl 3` on local port 3406. An earlier WebKit connection reset and a tap timeout both passed on repeat.

Passed typecheck, ESLint on src and the new test, i18n (2,560 keys), Vitest (1,940), build, 32/32 checkout cases without orders and 8/8 reduced-motion empty and retry checks. Local Supabase only. Port 3406 stopped. No push or deployment.

## Empty Checkout and saved carts · 23 December 2026

After merging setup `79968908` in `e1842253`, the [earlier form flash](../REDESIGN-STARTUP/REPORT.md) did not recur in 32 empty Checkout starts. The existing draft loader was already in place. **All 24 narrow empty visits still jumped** when the full header returned. The main region moved 60px at 320/390 and 66px at 820. Cart showed the right state and held its position in all 96 starts, so its code is unchanged.

`f82be49e` keeps the slim header through the empty state and shows steps only after the storage checks. Receipt and recovery take priority. Checkout waits for the cart read and the tab read, allowing the tab read to fail visibly. Waiting for product details here would hide Retry. Waiting indefinitely for blocked session storage would strand the shopper.

| 320px Kiswahili before | After |
|---|---|
| ![Empty checkout with the full header](evidence/before-empty-320-sw.png) | ![Empty checkout with the stable slim header](evidence/after-empty-320-sw.png) |

[Results by case](evidence/restoration.csv) from `tests/qa/checkout-restoration.mjs` on the local production build cover the following checks.

- **576/576 views** across 192 cases, each checked cold, on refresh and on browser Back. Both pages, 0/1/20 lines, 320/390/820/1440px, EN/SW, Chromium/WebKit, normal and 700ms delayed scripts. No incorrect empty or filled view, and 0px movement of the main region. The 1440px Kiswahili empty screenshots matched pixel for pixel.
- **40/40 additional checks** at 390px covered blocked or corrupt storage, failed lookups with a tap on Retry, and tab fixtures for Order Received and offline recovery. Both fixtures appeared directly after loading with product lookup blocked. The fixtures never submitted an order.
- Passed typecheck, ESLint on src and the new test, i18n (2,560 keys), Vitest (1,939), build and 32/32 checkout tests without orders. Local Supabase only. Port 3406 stopped. No push or deployment.

## Delivery notes, order names and Escape · 23 December 2026

I reproduced [Journey findings 1–3](../REDESIGN-JOURNEY/REPORT.md#minor-ranked) after merging setup at `8ca5a194`. The fixes are on `granular/jojo-qa-902893` through `0ab2faaa`.

**Delivery.** At 320px the Kiswahili example needed 367px inside a 258px space. Checkout now displays the full example below the input and associates it with the field for screen readers. It stays there while typing. The wording and translation keys are unchanged.

| Language | Text shown under the field |
|---|---|
| Kiswahili | Rangi ya geti, ghorofa, muda mzuri wa kupiga simu |
| English | Gate colour, floor, best time to call |

**Order Received and Track Order.** Both responses omitted the brand even though the order lines held it. After successful placement, replay or order-and-phone verification, the server reads just SKU, brand and variant from that order. It matches by SKU and keeps the labels in the tab receipt. The two views wrap the full name beside the price. Older tab receipts still open with their original text. If the extra read fails, the confirmed order still appears with the names returned by the original request.

**Sharing.** The receipt's WhatsApp links refer to the order number. Track Order offers a general help message. None lists products. I checked both dictionaries and tested the receipt share link with a local fixture because WhatsApp was disabled on the local storefront. No message was sent.

**Escape.** GlideSelect handles Escape only while the list is open. A native dialog now hosts its own list so the browser can receive clicks on its options. At 1024px in Windows WebKit, hiding the scrollbar temporarily changes the layout width from 1016px to 1024px and hides the trigger. If the first focus attempt fails, GlideSelect retries on the frame after scroll unlock, provided focus hasn't moved. The underlying Shop layout switch remains outside this change.

### Pictures from the local runs

| Case | Before | After |
|---|---|---|
| Delivery, Kiswahili, Chromium at 320px | ![Cut example](evidence/before-hint-320-sw.jpg) | ![Whole example under the input](evidence/after-hint-320-sw.jpg) |
| Receipt, same size | ![Missing brands](evidence/before-receipt-320-sw.jpg) | ![Multix and Chap Chap on the receipt](evidence/after-receipt-320-sw.jpg) |
| Tracking, same size | ![Names without brands](evidence/before-tracking-320-sw.jpg) | ![Branded lines on Track Order](evidence/after-tracking-320-sw.jpg) |
| Size list after Escape, English, WebKit at 1440px | ![List stayed open](evidence/before-escape-1440-en.jpg) | ![List closed and button focused](evidence/after-escape-1440-en.jpg) |

Additional views include [English delivery](evidence/after-hint-390-en.jpg), [landscape Kiswahili](evidence/after-hint-844-sw.jpg), [a recovered receipt](evidence/recovered-390-en.jpg) and [a refreshed receipt](evidence/refreshed-1440-en.jpg).

### Verification and handoff

- **28/28 guest checkout journeys** in Chromium and WebKit, English and Kiswahili, at 320×568, 390×844, 768×1024, 820×1180, 844×390, 1024×768 and 1440×900. [Results by case](evidence/journey-minor.csv). Playwright ran on Windows. Mac Safari and physical phones were not tested.
- Each journey placed a two-brand order on local Supabase, refreshed the receipt, then restored the original pending attempt in the test tab. The server returned `replayed: true` and the database still held one order for that test shopper. The tests checked both names, the saved brands, the order number and Track Order. A separate 320px tab fixture tested wrapping with a 120-character word.
- **16/16 extra checks** at 360, 430, 1920 and 3440px covered the hint and Escape without placing orders. Across all 44 cases, typing and leaving the field moved the next control by 0px. The gap below the example stayed at 16px. The tests used touch on narrow screens, keyboard navigation, and reduced motion at 768px.
- **8/8 nested checks** using a real GlideSelect inside test-only sheet and native dialog wrappers at 390 and 1440px. The first Escape closed the list and focused its button. The second closed the parent and returned focus to the opener. Normal motion retained 180ms opening, 120ms closing and a 220ms highlight transition.
- **Project checks passed** at `0ab2faaa` with `npm run typecheck`, `npx eslint src`, `npm run i18n:check` (2,560 keys), `npx vitest run` (1,941 tests across 180 files) and `npm run build` (228 pages). One earlier Vitest run matched the digits `255` inside a random session ID in `src/lib/analytics/tracker.test.ts:139`. The full rerun passed with no change to analytics.
- **Local data only.** The final 28 orders were JU-000198–225. Including reproduction and intermediate checks, 62 labelled QA orders remain in local Supabase. Port 3406 stopped and 3000 stayed running. No migration, push or deployment. The next useful check is a mouse and Escape smoke test on Mac Safari after integration.
