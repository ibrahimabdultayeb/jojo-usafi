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

## 23 December 2026 · Classic scrollbars and panel turns

**Reproduction on setup `9918e594`.** With touch and classic scrollbars at 1440×900, I switched the same Home item from Kiswahili to English, returned to Kiswahili through Menu and pressed Back. In 3/6 Chromium trials the item moved from 106px to 3,473px below the top. The six WebKit baseline trials kept it visible. Both engines showed the root changing from 1,432px to 1,440px and back while the window stayed 1,440px. The [new unit test](../../../src/lib/a11y/rotation.test.ts) failed on the original helper. It prepared the stale position twice.

**How turns are identified.** [The shared helper](../../../src/lib/a11y/rotation.ts) uses screen orientation, the older iOS angle when needed, and screen dimensions. A window resize, a split-view divider, a pinch, a scrollbar or a height change alone cannot start a correction. The root still determines when the panel has released scrolling. Home saves the section, shelf card and Need selection. Shop saves the family and its index before paging. No styling, motion or panel logic changed.

Three browser findings affected the implementation.

- In WebKit a staged return reached 1016×1004 while still reporting landscape. The shelf crossed its breakpoint before the orientation event. Tracking opposing changes in the two screen dimensions preserved the earlier sample. A second unit regression caught the overwritten sample.
- In WebKit with reduced motion, the incoming Shop grid already had its final geometry while visibility still read as hidden. The first candidate lost 8/28 cases. [Shop's rotation hook](../../../src/components/shop/paging/rotation.ts) now checks the active server page size before placing the saved family. The stress test had timed out waiting for the old product tile markup. It now checks the visible active grid, its 12 or 24 cards and the product link.
- In Chromium at 4×, 2 of the 144 Shop checks changed product on a quick return. A targeted 744px trial turned back immediately after the 24-card grid mounted. It sent the shopper to page 2 in 5/5 attempts. The new grid now retains the saved family until placement or fresh input. The same five trials then stayed on page 1 with the original family. The [rotation suite](../../../tests/qa/mobile-rotate.mjs) includes this timing at 744px.

### Verification on app commit `32c7505a`

The checks used fresh Playwright assertions on local production builds at `127.0.0.1:3406` using Supabase at `127.0.0.1:54321`. The production website and database were not used.

- **Language and Back** · 20/20 Chromium and 20/20 WebKit repeats of the 1440×900 touch case. A focused copy of [the Back suite](../MOBILE-FIX-BACK/check.mjs) repeated the Kiswahili Home visit with classic scrollbars enabled. It checked the same product, visibility, rail, query and cart 3.1 seconds after closing Menu. Scroll Y matched before and after unlock in every repeat. The product stayed at the same top offset in 39 cases and shifted by 35px in one WebKit translation. It stayed visible. The unmodified full suite also passed 30/30 per engine.
- **Panels during turns** · 7/7 per engine. The shelf kept its item behind Menu and Cart. Kitchen stayed selected behind Menu, Search and Language, including a separate turn where Search became an inline field at 1024px. Shop kept family 19 behind Menu and landed on page 2 after closing. The phone Search and Language cases used 390×844. Tablet turns used 768×1024 and the reverse.
- **Delayed Shop** · 2/2 per engine. Local copies of [Backend's test](../REDESIGN-SHOP/rotation.mjs) targeted 3406 and selected each engine. Both languages verified a delayed request (520ms), 24 cards before and 12 after, page 2 and the same visible family. For WebKit the local runners removed the HTTP upgrade directive on loopback documents only.

**Rotation and input** · 28/28 in each engine, including the new quick return, filter drafts, offline retry, Back and Forward, Kitchen selection, shelf and order steps. On `b30af3fc`, the first WebKit run with browser anchoring enabled passed 27/28 and the unchanged repeat passed 28/28. In the missed case the grid moved down 14px and the browser moved scroll Y from 550 to 564, preserving the same screen position without a second app scroll call. Six of eight isolated traces showed this. Disabling native anchoring in the test gave 8/8 at exactly 550px. The WebKit runner now does that only for the simulated wheel assertion, then restores the previous setting. All product and panel checks retain browser anchoring.

### Stress coverage by commit

| Target | App commit | Chromium | WebKit |
| --- | --- | ---: | ---: |
| Shop by Need | `b30af3fc` | 432/432 | 432/432 |
| Home shelf | `b30af3fc` | 432/432 | 432/432 |
| Shop grid | `32c7505a` | 432/432 | 432/432 |

The 2,592 observations cover 2,880 turns. Quick pairs have a single final observation. The last app change was confined to Shop's saved family. Home, Need and the shared helper are identical at both commits. The Shop counts replace the earlier grid runs.

[Stress runner](../../../tests/qa/mobile-rotation-stress.mjs) · For each engine and each load of 4, 6 and 10, I ran `node tests/qa/mobile-rotation-stress.mjs <engine> <load> 4` and repeated Shop with `4 all shop` after the final handoff fix. The four rounds covered both languages and both motion settings, ordinary turns, loading, swipes, quick pairs and staged resizes. Chromium used native CPU throttling. WebKit used scheduled work at 75%, 83% and 90% duty. With the local environment and `JOJO_QA_PORT=3406`, the other suites were `node tests/qa/mobile-rotate.mjs <engine>` and `node docs/qa/MOBILE-FIX-BACK/check.mjs <engine>`.

**Code checks** · `npm run typecheck`, `npx --no-install eslint src`, `npm run i18n:check` (2,560 keys), `npm test -- --maxWorkers=3` (1,946 tests in 180 files), and `npm run build` (228 pages) passed. Vitest printed existing Vite configuration and React prefetch warnings. No authenticated workflow, physical iPhone or iPad, screenshot comparison or production check was run. Pinch, keyboard, browser chrome, split-screen and the legacy Safari angle are simulated unit cases.

**Handoff** · Port 3406 stopped. Port 3000 retained its original process. No push, deployment or migration. After integration, rerun the scrollbar and panel checks alongside the related navigation changes and confirm zoom, keyboard and split-screen behavior on physical Safari devices.

## 24 December 2026 · Input after an iPad turn

**Shop kept the shopper’s 550px scroll position in all 12 WebKit repeats at 768×1024.** The [English landscape capture](after-input-550.jpg) is from an extra check at 1.3 seconds. The automated check at [line 207](../../../tests/qa/mobile-rotate.mjs#L207) still uses 500ms.

On setup `bcde5f1f`, all four English and Kiswahili cases with normal and reduced motion landed at 1251px. In one trace WebKit reported the turn at 6ms, the wheel and scroll to 550 at 96ms and the new grid at 102ms. The layout change started a second correction. At 360ms it added 701.64px. After the fix, the same event order (6ms, 114ms, 120ms) left the page at 550px.

- **Regression test** · `48deca84` reproduced a second correction for wheel, touch start and touch move. Three new cases failed and 19 passed. With `e89b2dd3` all 22 passed. Run `npx --no-install vitest run src/lib/a11y/rotation.test.ts`.
- **Fix** · After input, Shop accepts a late breakpoint at that same window width without moving the page. A new width or turn can still restore the current product. Touch start also releases a pending product placement across a page-size change. `isPageLocked()` keeps input inside an open panel from cancelling the page’s reading position. No edits to `scroll-lock.ts`.

### Local verification on `e89b2dd3`

| Check | Chromium | WebKit |
| --- | ---: | ---: |
| [Mobile rotation](../../../tests/qa/mobile-rotate.mjs), three complete runs | 28 + 28 + 28 passed | 28 + 28 + 28 passed |
| [Visible scrollbar and panels](../SCROLLBAR/check.mjs) | 23/23 | 23/23 |
| [Panel Back and Forward](../MOBILE-FIX-BACK/check.mjs) | 6/30 | 30/30 |
| New input during a 650ms delay loading 24 products | 4/4 | 4/4 |

The 168 rotation cases included quick returns, open filters, repeat visits and Home rails. [Delayed Shop rotation](../REDESIGN-SHOP/rotation.mjs) kept product 19 visible on page two in both languages. WebKit kept the same product centred on all ten 390→768px resizes at a fixed height of 844px, alternating touch and mouse.

With local Supabase on 54321 and `JOJO_QA_PORT=3404`, ran `node tests/qa/mobile-rotate.mjs <engine>`, `node docs/qa/MOBILE-FIX-BACK/check.mjs <engine>`, `node docs/qa/SCROLLBAR/check.mjs http://127.0.0.1:3404 <engine>` and `node docs/qa/REDESIGN-SHOP/rotation.mjs`. Playwright simulated the devices. `npm run typecheck`, `node node_modules/eslint/bin/eslint.js src`, `npm run i18n:check` (2,560 keys), `npm test -- --maxWorkers=3` (2,001 tests in 182 files) and `npm run build` (228 pages) passed.

### Separate Chromium issue with Search

Back moved the page after closing Search on Home, Shop and product pages without a turn. The first Chromium run failed 24 of 30 cases. I repeated the same unmodified suite on a separate build of setup `bcde5f1f` and again on the fixed build with the other suites stopped. Setup failed 22 cases. The fixed build failed 24 again. Both 768px Home cases passed on setup and failed here. All failures were at the Search dismissal check on [line 186](../MOBILE-FIX-BACK/check.mjs#L186).

To isolate it, I opened Search on Shop at 390×844 and 360px down, typed `multix`, pressed Page Down and went Back 100ms later. The lock held the page at 360px, then Chromium continued the key scroll after dismissal. It settled at 405px on setup and 409px on the fix. Wheel alone or no input stayed at 360px on both. The key reached the focused input without being cancelled. This needs separate attention in keyboard handling for the visible scrollbar lock. I left the lock unchanged.
