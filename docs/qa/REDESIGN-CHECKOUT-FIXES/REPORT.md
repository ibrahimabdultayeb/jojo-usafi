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
