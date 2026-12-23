# Storefront motion · 23 December

## Changes

On local build `8fd92abf`, the arrow waits 80 ms inside a 9 px margin, then swaps once over 620 ms. Menu and cart share the desktop right-side layers and stagger. Phones keep 44 px of dimmed page for dismissal. Below 1024 px the bottle links retain their names and press feedback without the circles.

## Local checks

The production build ran at `127.0.0.1:3405` after `. ./scripts/dev/Use-LocalSupabase.ps1` selected local port 54321. Signed-out checks used two cart items in browser storage. Port 3405 was stopped and checked. No orders, hosted testing, push or deployment.

- `npm run typecheck`, `npm run lint` (18 existing warnings, zero errors), `npm run i18n:check` (2,529 keys), `npm test` (1,783 passed) and `npm run build` passed.
- `node docs/qa/MOBILE-FIX-BACK/check.mjs` passed 60/60 and `node docs/qa/SCROLL-LOCK/check.mjs` passed 4/4. An earlier 320 px WebKit SW language switch lost its shelf position. Both subsequent full runs passed.
- `node docs/qa/OWNER-DEC23-MOTION/check.mjs` passed 16/16 across EN and SW in Chromium and WebKit. In 4,432 samples over 80 sequences, the drawers travelled horizontally and each arrow ran forward once despite four rapid exits and re-entries. Checks covered keyboard, tap, cancelled touch, reduced motion, focus and the dimmed edge.
- The same script's `film` run captured the images below. The category tap test held navigation to observe the full animation. The `cues` run verified normal Shop by Need tap navigation in Chromium at 430, 1023, 1024, 1920 and 3440 px.

## Performance and limits

In 390 px Chromium with 4× CPU slowdown, first openings averaged 54–58 fps for menu and 56 fps for cart across two trials. The `pace` run reached 60 fps on four repeat openings. All six swipes dismissed without triggering the arrow. These are browser frame callbacks. Check first opening on a physical budget phone before release.

The captures show the existing TSh formatting. The separate TZS change is outside these three motion fixes.

## Evidence

[Compare the four screen sizes offline](index.html)

| Viewport | Bottle links | Menu, cart and enlarged arrow |
| --- | --- | --- |
| 320 × 568 | [Chromium SW](chromium-sw-320-hero.webp) | [Filmstrip](chromium-sw-320-motion.webp) |
| 390 × 844 | [WebKit EN](webkit-en-390-hero.webp) | [Filmstrip](webkit-en-390-motion.webp) |
| 768 × 1024 | [WebKit SW](webkit-sw-768-hero.webp) | [Filmstrip](webkit-sw-768-motion.webp) |
| 1440 × 900 | [Chromium EN](chromium-en-1440-hero.webp) | [Filmstrip](chromium-en-1440-motion.webp) |

Browser screenshots show entry, open and exit. The enlarged arrow samples the browser animation at fixed times. [Frame data](frames.csv) records real-time positions in CSS pixels and item opacity for both languages and engines at each size.
