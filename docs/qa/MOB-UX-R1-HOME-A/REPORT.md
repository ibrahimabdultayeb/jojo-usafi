# Mobile Home A | Round 1

## Shop paths and trust copy

Compared 2952c152 with 8b446886. Below 1024 px, Shop All Products stays above a 44 px snap-scrolling category row. All Categories jumps to Shop By Need, with the shop as fallback when the section is off. The six destinations follow the menu's order and visibility rules, including Kitchen's collection query. The strip does not prefetch six shop pages. Keyboard focus brings each link fully into view.

Below the photo the existing hero.proofPay, hero.proofGenuine and hero.proofDelivered dictionary entries supply all three messages in both languages. The [360 English](proof-360-640-en-0.png) and [390 Kiswahili](proof-390-844-sw-0.png) captures show the full hero section, including content below the fold. The local test announcement above it was outside this change.

The compact landscape layout puts shopping actions beside the copy. Mobile Shop By Need subtracts the root scroll padding from its anchor offset and reserves the shared bottom-bar height plus the safe inset. The previous cart bar remains a fallback. The existing pinned animation and short-phone spacing remain in place.

## Touch and layout checks

Playwright Chromium used touch emulation in EN and SW under normal and reduced motion. The 56 px dock was simulated with the shared root variable and attribute. This checks the reserved geometry, not the other worker's dock UI. No physical-device or authenticated test ran.

| Viewport | Bottom of first chip from screen top | Cases |
| --- | ---: | ---: |
| 360 x 640 | 450 px | 4 |
| 390 x 844 | 467 px | 4 |
| 390 x 734 | 463 px | 4 |
| 412 x 915 | 477 px | 4 |
| 844 x 390 | 281 px | 4 |
| 768 x 1024 | 490 px | 4 |
| 320 x 458 | 369 to 389 px | 4 |

[All 28 measurements](touch.json). The minimum target was 44 px. The smallest gap from the CTA to any control was 20.53 px in Kiswahili landscape. After the anchor jump the controls cleared the simulated dock by at least 7.68 px. Every second-bar tap selected Kitchen. No horizontal page overflow or overflowing trust text was measured.

A sustained press stopped automatic logo travel in every case. Normal motion resumed after drag release. Reduced motion used native horizontal scrolling. A rapid synthetic fling followed by a scripted jump sometimes produced touch events without a click. Direct anchor taps passed 28/28, as did the final sequence with a 250 ms hold before drag release. Check fast flings again on hardware. Tab focus exposed all seven chips in both languages at 360 px. Touching Kitchen loaded the matching English and Kiswahili shop URLs.

## Desktop comparison

Playwright Chromium on port 3003 used English, reduced motion, the same local catalogue and the first Need slide. Captures waited for fonts and decoded images and used the same scroll offset. All nine PNGs matched byte for byte.

| Viewport | Hero changed pixels | Logos | Shop By Need |
| --- | ---: | ---: | ---: |
| 1280 x 800 | 0 | 0 | 0 |
| 1440 x 900 | 0 | 0 | 0 |
| 1920 x 1080 | 0 | 0 | 0 |

## Rubric and checks

The independent review scored the whole Home page 7.8. My Round 1 estimate for the hero, logos and Shop By Need is **9.0/10**. The scopes differ. The combined page still needs independent review after integration.

| Criterion | Home baseline | Home A estimate |
| --- | ---: | ---: |
| First impression | 9 | 9 |
| Hierarchy | 8 | 9 |
| Findability | 8 | 10 |
| Thumb reach | 7 | 9 |
| Readability | 8 | 9 |
| Product presentation | 8 | 9 |
| Purchase path | 7 | 9 |
| Feedback | 8 | 9 |
| Polish | 8 | 9 |
| Performance feel | 7 | 8 |

The biggest gain is a direct category path without opening the menu. The full row still takes a swipe to explore. The dark blue and white chip and trust text exceed AA contrast. The performance score reflects interaction observations only. No new throttled load measurement was taken.
All five checks passed on 8b446886 with the local catalogue. Ran `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (854 keys), `npm test --silent` (1,029 tests) and `npm run build`. The next check is a physical phone with the integrated dock, especially rapid swipes and the safe inset.
