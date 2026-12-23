# Tablet rotation on Home and Shop

**The jump was real.** At 744×1133 the rail moved from 346px to 692px and changed Kitchen to Washroom. At 700px the right shelf item ended up 1,040px above the viewport. [Original event traces](traces.json) · [Portrait and landscape after the fix](at-744.jpg)

## Results

| Position | Original build | Fixed, after layout settled |
| --- | ---: | ---: |
| Shop by Need | 62/864 (7.2%) | 0/864 |
| Curated shelf | 210/864 (24.3%) | 0/864 |
| Shop | 268/864 (31.0%) | 0/864 |
| **All positions** | **540/2,592 (20.8%)** | **0/2,592** |

At 744px alone the count fell from 270/1,296 to zero. The original count includes early readings and may overstate persistent failures. Even 650ms can expire before a busy browser paints. The final test requires three unchanged frames and keeps all visibility, link and selection checks. In a separate 1.3-second check at 744px, 6/12 failed before. One early reading failed under competing load after the fix. The isolated repeat passed 12/12 and the frame-based repeat passed 16/16.

## Cause and fix

A pending frame could lose the last swipe. Resize could then read the new layout or let a late snap replace the original item. WebKit also combined two turns into a single resize and reported a coarse pointer with zero touch points, skipping position keeping.

Home now saves the visible section and actual rail position before the turn. The shared helper follows width changes, waits for unlock, aligns on the second frame and checks for late reflow and snapping. New touch, pointer, wheel or keyboard input cancels correction.

**Shop handoff.** ShopView and its grid are unchanged. Keep the saved product rendered when paging changes the column count. WebKit reported a Shop hydration error in some original runs. After waiting for the Shop history entry, all 30 final batches completed without browser errors.

## Local checks

[Rates by case](rates.csv) cover 2,880 turns per build at 700×1080, 744×1133, 768×1024 and 834×1194, EN and SW, normal and reduced motion. Each target and case had 32 turns per browser and load. Cases covered ordinary turns, delayed fonts and images, simulated swipes, quick pairs and staged resizes. Each quick pair has one final check. Chromium used native 4×, 6× and 10× throttling. WebKit used scheduled main-thread work at 75%, 83% and 90% duty. No physical devices were used.

Home passed 32/32, rotation 28/28 under load and Back, input and scroll-lock checks 8/8. Chromium touch drags also passed 60/60 turns in isolation after one early miss under load. Desktop matched setup `1347e54c` pixel for pixel at rest at 1024, 1440 and 1920px in both languages. Slides and logos still animated.

Typecheck, ESLint (17 existing warnings), 2,561 translation keys, 1,892 unit tests and production build passed. Reproduction scripts are `tests/qa/mobile-rotation-stress.mjs` and `tests/qa/mobile-rotate.mjs`. Local Supabase only. Port 3406 stopped.
