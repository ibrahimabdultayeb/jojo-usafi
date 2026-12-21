# Thinner scrollbars

## What changed

The storefront and admin now use an **8 px rounded scrollbar** in Chromium. The thumb darkens on hover. The dialog track stops before the rounded corners. Hidden scrollbars and the custom shelf control are unchanged.

The storefront blue stays at **5.37:1** contrast. The old admin thumb measured 2.91:1 against its light grey track. Darkening it from `#8392AA` to `#808FA7` brings it to **3.02:1** without changing the track or other controls.

## Before and after

Each link opens a 1440 px wide Chromium screenshot. The Opening hours dialog uses a shorter window so its content scrolls.

| Screen | Before | After |
| --- | --- | --- |
| Home | [15 px](before-home.png) | [8 px](after-home.png) |
| Shop, 95 products | [15 px](before-shop.png) | [8 px](after-shop.png) |
| Orders, 25 rows | [15 px](before-orders.png) | [8 px](after-orders.png) |
| Opening hours dialog | [15 px](before-dialog.png) | [8 px](after-dialog.png) |

## Layout and browser checks

At 390 and 1440 px, the page gained exactly 7 px of space. No horizontal page scrollbar appeared. The shop kept two columns on phones and five on desktop. Some text wraps differently with the extra room. Hovering moved no measured content. Restoring the original scrollbar rules after capture reproduced the original positions and sizes in all eight checks.

The drawer and Glide Select menu also measured 8 px. I used temporary overflowing content in the browser to test Journey lists and the horizontal order tabs. Both measured 8 px. Firefox was unavailable, so its thin fallback remains unverified. Safari was not tested.

I compared local production builds of `819a607c` and `32ef3877` using Chromium and an isolated Supabase catalogue with synthetic orders. No live database, push or deployment was involved. Typecheck, build and all 1,679 tests passed. ESLint reported 11 existing warnings and no errors.

[Before measurements](before.json) · [After measurements](after.json) · [Browser checks](capture.mjs)
