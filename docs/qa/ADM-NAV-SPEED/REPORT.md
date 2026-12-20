# Admin navigation speed

**The motion round did not double the median across the five actions.** Compared with the pre-motion archive, the merged build took 128 ms longer on desktop and 17 ms longer on mobile. Both differences are below the 150 ms threshold. Two actions did regress substantially. Changing the Overview range and opening Website Journey each took over a second longer. The fix is confined to [CountTo](../../../src/components/admin/motion/CountTo.tsx).

## Before and after

All times are milliseconds. First feedback is the first visible state change after the click. Commit means the destination heading is visible and the URL matches. The 95th percentile (p95) shows the slow end of the observed timings.

| Screen | Build | Completed | First feedback median | First feedback p95 | Commit median | Commit p95 |
|---|---|---:|---:|---:|---:|---:|
| 1440×900 | Pre-motion `2d2186a` | 30/35 | 14 | 298 | 357 | 496 |
| 1440×900 | Merged `7803ad9e` | 35/35 | 51 | 153 | 485 | 2,082 |
| 1440×900 | Fixed `edf83fce` | 35/35 | 63 | 81 | 408 | 669 |
| 390×844 | Pre-motion `2d2186a` | 30/35 | 15 | 214 | 362 | 428 |
| 390×844 | Merged `7803ad9e` | 35/35 | 50 | 61 | 379 | 1,736 |
| 390×844 | Fixed `edf83fce` | 35/35 | 78 | 104 | 510 | 1,342 |

The archive stalled without feedback on five Journey attempts per width. Its table values describe successful observations only. Counting those misses as six seconds or longer puts its overall commit median at 361 ms on desktop and 363 ms on mobile, with p95 at least six seconds on both. The timing comparison with the two successful archive Journey samples per width is especially uncertain.

## Median time to reach each destination

| Action | Desktop archive | Desktop merged | Desktop fixed | Mobile archive | Mobile merged | Mobile fixed |
|---|---:|---:|---:|---:|---:|---:|
| Overview, 7 to 30 days | 234 | 1,747 | 381 | 175 | 1,543 | 708 |
| Filtered Orders | 444 | 377 | 378 | 412 | 362 | 393 |
| Reports to Journey | 234 | 1,848 | 597 | 175 | 1,440 | 565 |
| Orders navigation | 362 | 393 | 480 | 363 | 378 | 552 |
| Products navigation | 355 | 378 | 404 | 362 | 365 | 410 |

Both slow actions improved at both sizes. The mixed desktop median improved by 77 ms, while the mixed mobile median increased by 131 ms. The mobile run included a cluster of slow commits across several destinations. The measurements show faster counters and lower p95, with no evidence of a general mobile median improvement. The runs were sequential on the same computer, so other load could still vary over time.

## How the timings were collected

Production Next.js on loopback port 3002 with local Supabase and the same disposable owner. The servers, builds and browser widths ran sequentially. Each build ran 1440×900 first and 390×844 second, in Chromium with motion enabled. Seven measured cycles followed one warm-up cycle. Each cycle started from fresh source pages and used the same five actions as ADM-NAV-STALL. Orders filtering means the queue link to the new and awaiting-confirmation stages. Mobile used bottom navigation for the two sidebar destinations. No order was advanced.

The timer starts inside the page when the destination is selected. Opening the mobile picker, Playwright actionability waits and the setup page load are excluded. The old mobile native selector uses its change event. A commit requires the matching URL and a visible main heading on a browser frame. Range changes reuse the Overview heading. For other actions the heading must also change. First feedback is the first frame with an updated selection, content dimming, a visible loader, disappearance of the old heading or destination content. This is a browser rendering estimate. It excludes pointer-down styling and does not measure physical display latency.

Each attempt had six seconds to reach the destination. The tables use the median and nearest-rank p95 of observed events. Misses remain in the success denominator. Browser requests were streamed normally. See [timings.csv](timings.csv) for the event-level observations and [speed.cjs](speed.cjs) for the loop. These are local timings from a shared computer. They should not be read as production service levels.

## What took the time

In a separate diagnostic I measured the bounding-box reads made by animated numbers. In the comparison run, only those reads returned empty rectangles. This sends the counters through their existing offscreen path. All other motion, data, routing and loading behaviour stayed enabled. Times below are medians of three measured runs per action after warming up, in milliseconds.

| Width | Action | Counter reads | Time in reads | Response finished, normal / bypass | Commit, normal / bypass |
|---|---|---:|---:|---:|---:|
| 1440 | Overview range | 83 | 1,501 | 206 / 180 | 1,899 / 315 |
| 1440 | Journey | 106 | 1,373 | 195 / 170 | 1,852 / 416 |
| 390 | Overview range | 83 | 1,279 | 155 / 143 | 1,548 / 227 |
| 390 | Journey | 106 | 1,116 | 167 / 168 | 1,534 / 378 |

Each CountTo component measured its position and wrote text before the next counter measured its own position. Chromium repeatedly recalculated styles and layout. For example, browser layout passes during desktop Journey fell from 120 to 12 with the bypass. The server had already finished. There was no timer holding the route for an exit animation.

## Fix and verification

[CountTo.tsx, lines 25–52](../../../src/components/admin/motion/CountTo.tsx#L25-L52) now lets all the counters measure before they write text. The writes run in a microtask before paint. Unchanged values and reduced motion skip position checks. Cleanup cancels obsolete work. The animation duration is unchanged and navigation never waits for the animation to finish.

| Width | Action | Median time reading positions, before → fixed | Median layout passes, before → fixed |
|---|---|---:|---:|
| 1440 | Overview range | 1,501 → 42 ms | 88 → 11 |
| 1440 | Journey | 1,373 → 22 ms | 120 → 16 |
| 390 | Overview range | 1,279 → 45 ms | 96 → 26 |
| 390 | Journey | 1,116 → 18 ms | 118 → 21 |

The fixed diagnostic used real geometry with animation enabled. During a range change the observed counter remained mounted and reached the accessible value in all four width and motion combinations. It showed intermediate values with motion on and went directly to the final value with reduced motion.

## Settled appearance

I compared full-page screenshots of the merged and fixed builds using the same local read responses and a stationary background for these visual checks only. No pixels were masked. Each group covered filtered Orders, Orders, Products, Overview at 30 and 7 days, Reports and Journey. I took two captures per page per build, then reloaded Journey to check variation between page loads.

| Width | Motion | Changed pixels in first comparison | Screens with an exact match across builds |
|---|---|---:|---:|
| 1440 | On | 0 | 7/7 |
| 1440 | Reduced | 175,182 on Journey | 7/7 after reload |
| 390 | On | 0 | 7/7 |
| 390 | Reduced | 0 | 7/7 |

Two desktop screens varied between captures. With motion on, the second merged Reports capture differed from the first by 55,577 pixels. Both fixed captures matched the first merged capture. With reduced motion, the first two fixed Journey captures differed from the merged captures. Of eight additional fresh loads of the fixed build, one matched the merged PNG byte for byte and seven matched the other rendering. This reproduces the full difference without changing builds. Every screen produced an exact match, but these two screens did not give consistent pixel parity on every capture.

TypeScript, ESLint, translation checks, all 1,043 tests in 106 files and the production build passed. No push or deployment.

## Follow-up on Overview and Journey (ADM-NAV-SPEED-2)

I profiled the two actions on `c400ef97` with the same production loop, local Supabase and one width at a time, mobile first. Each row excludes one warm-up and uses ten clicks. The browser recorded the last matching route response, long frames and layout measurements. All times are medians in milliseconds. The gap was measured per click, so the columns need not add up.

| Width | Action | Response finished | Gap to visible heading | Click to commit | Completed |
|---|---|---:|---:|---:|---:|
| 390 | Overview range | 152 | 209 | 358 | 10/10 |
| 390 | Journey | 163 | 306 | 471 | 10/10 |
| 1440 | Overview range | 169 | 104 | 271 | 10/10 |
| 1440 | Journey | 168 | 293 | 452 | 10/10 |

The earlier 708 ms mobile Overview median did not repeat. There was still a real mobile cost. The position checks ran together, but each animated number read the viewport height between text updates. That forced Chromium to recalculate styles. No image or font downloads finished during these 40 trials.

I timed the height reads separately, then reused just the first height for each click. These short diagnostic runs used two normal and three bypass clicks per case. The columns show normal → bypass.

| Width | Action | Time reading height | Style recalculation | Gap after response |
|---|---|---:|---:|---:|
| 390 | Overview range | 144 → 18 | 214 → 96 | 247 → 119 |
| 390 | Journey | 80 → 0 | 155 → 90 | 312 → 250 |
| 1440 | Overview range | 0 → 0 | 84 → 93 | 101 → 113 |
| 1440 | Journey | 0 → 0 | 105 → 105 | 288 → 283 |

[CountTo.tsx](../../../src/components/admin/motion/CountTo.tsx#L28) now checks the current viewport alongside the element bounds before any queued text writes. There is no cached screen size in the shipped code, no animation delay and no change to the tween.

| Width | Action | Feedback | Response finished | Gap before → fixed | Commit before → fixed | Fixed successes |
|---|---|---:|---:|---:|---:|---:|
| 390 | Overview range | 16 | 147 | 209 → 99 | 358 → 250 | 10/10 |
| 390 | Journey | 29 | 148 | 306 → 258 | 471 → 404 | 10/10 |
| 1440 | Overview range | 27 | 167 | 104 → 104 | 271 → 270 | 10/10 |
| 1440 | Journey | 29 | 161 | 293 → 283 | 452 → 450 | 10/10 |

The fixed height reads rounded to 0 ms in every case. On mobile the median time spent recalculating styles fell from 180 to 76 ms on Overview and 137 to 76 ms on Journey. Desktop changes were within 2 ms of the original commit medians.

Journey also hits React's 300 ms retry window after the loading screen appears. In a browser-only comparison I served the same local React bundle with just that retry window set to zero for the bypass. Three measured clicks per variant gave the following medians.

| Journey | Gap after response, normal → bypass | Commit, normal → bypass |
|---|---:|---:|
| 390 | 258 → 140 | 422 → 296 |
| 1440 | 283 → 173 | 447 → 346 |

This explains part of the remaining gap. Changing the framework or restructuring the loading boundary is outside this small fix. Neither change was shipped.

Both destinations matched exactly at 390 and 1440 with normal and reduced motion. Two full-page captures per build gave zero changed pixels in all eight comparisons and all repeats, with background movement paused and no masks. TypeScript, ESLint, translations, 1,043 tests and the production build passed. No orders changed.
