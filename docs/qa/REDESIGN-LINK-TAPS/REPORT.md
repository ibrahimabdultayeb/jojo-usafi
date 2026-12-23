# WebKit link taps after idle

**Release question still open.** All 356 delivered idle taps navigated. I could not reproduce [Journey item A](../REDESIGN-JOURNEY/REPORT.md) even on its exact commit. This leaves the onset and cause unresolved. The six earlier misses clustered in two runs, so these clean batches cannot rule out a device or timing problem. No application changes.

## Three local production builds

| Build | Home to Shop | Cart to Checkout | No added load / added load | Dead by 20 s | Click to history, median / p95 / max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Release `f4bfd2d2` | 59 | 60 | 60 / 59 | 0/119 | 356 / 3,911 / 7,021 |
| `413fa9fa` | 58 | 59 | 60 / 57 | 0/117 | 383 / 3,062 / 7,910 |
| Merged `8ca5a194` | 60 | 60 | 60 / 60 | 0/120 | 261 / 2,428 / 6,632 |

Windows, Playwright 1.63.0 WebKit, 390 × 844, mobile touch, EN, one EP01-A02 in local cart storage. Following the [Journey probe](../REDESIGN-JOURNEY/tools/probe-webkit-links.mjs), wait for network idle plus 3, 4.5 or 6 seconds, scroll the first visible link into view, tap and poll the destination path every 250 ms for 20 seconds. The release predates the category marker, so its equivalent link used `a.need-card` for the same laundry category.

Ten interleaved rounds, two contexts per build, six alternating links per context, staggered starts. Every other round added ten CPU workers. Other activity varied on this shared machine. Four scroll timeouts under load happened **before input** and are excluded above. The longest action-to-URL check took 13.9 seconds.

The original repeat probe with only the port changed also passed on Journey `ea49dad6` (60/60 at 3, 3.5, 5, 5.5 and 6 seconds) and merged (36/36 at 3, 5 and 6 seconds, one generic page error). Merged controls passed 12/12 in Chromium after idle and 12/12 in WebKit after 0.3–1 second.

## What the traces show

- All 356 trusted clicks reached capture uncancelled. Next's React click handler called `preventDefault` before window bubble, followed by one destination history push each. No post-tap page or console errors or failed navigation requests through the URL check. Five release samples still had prefetches outstanding. On merged, all 180 tracked post-action requests finished.
- During setup between trials, logs included 22 page errors, 13 console errors and six request failures, including cancellations and chunk loads. No delivered tap failed in those sessions. Chromium also cancelled three requests after action start and reached every destination.
- Separate browser-only instrumentation of merged scripts traced React and router dispatch on **72/72**. Home uses plain Next Link. On all 36 Checkout taps, `onNavigate` ran, `deferPanelNavigation` returned false and navigation proceeded. The early Add selector matched neither link. Checkout pending state and overlay appeared after dispatch. Neither path used `ShopReturnLink`. Separate menu and breadcrumb checks recorded a real panel deferral and resume, the return link handler and correct Back destinations.
- Normal 5-second server keep-alive, 65-second keep-alive and forcing LoadingLink prefetch to stay false on intent each passed 24/24. All 36, 36 and 24 respective post-action requests finished. Server logs showed connection closures near 5 seconds, with no stuck Shop or Checkout server component (RSC) responses.
- **Forced network failure looked different.** Holding RSC responses beyond 20 seconds left both URLs unchanged, but the clicks had been handled and the router had issued requests. Checkout offered loader recovery, Home did not. After release, both navigated once at 27.4 and 29.0 seconds from action start. Forced connection resets triggered full document navigation on both links. History grew by one in all four tests.

## Decision and checks

No trace identifies the application, Next, the local server or WebKit as the source of the earlier misses. A fixed timeout could interrupt a working transition, as the delayed controls demonstrate. I kept the existing loaders and navigation intact. **Before release**, repeat both paths on a real iPhone in Safari on Wi-Fi and cellular after 3–6 seconds idle. Capture the click target, cancellation, network and history in Web Inspector on a miss before trying Enter. Stop at Checkout. No physical iPhone was tested here.

Early double Add 24/24, hydration and motion 2/2, scroll 4/4, drawers 12/12. **Original Back suite 11/60.** 48 checks expected a discarded search draft (`multix`) to survive closing search. Header restores the route query, empty on these routes. One WebKit 1440 SW Shop case lost the direct history marker. A temporary copy changing only that draft expectation passed 30/30 Chromium and 30/30 WebKit, including the history case. The single history failure remains unexplained. Original tests untouched.

Typecheck, ESLint on `src`, i18n (2,560 keys), Vitest (1,939 tests) and production build passed. Only local Supabase at `http://127.0.0.1:54321`. No order placed, live access, migration, push or deployment. Test servers stopped, port 3000 untouched.

## Evidence and replay

[Trial timings, example events, controls and checks](evidence.json) · [HTTP observer](observe-server.cjs) · [Merged-build trace hooks](trace-8ca5a194.mjs) · [Panel controls](positive.mjs) · [Network controls](delay.mjs)

For the [comparison](taps.mjs), use the local environment above and separate production servers on loopback ports 34102 (release), 34103 (413fa9fa) and 3402 (merged). Create an empty `tmp/lt` for logs. For the extra trace comparison, run a second merged server on 34104 with `--keepAliveTimeout 65000`. Trace hooks depend on the compiled chunks from this build.

```sh
node docs/qa/REDESIGN-LINK-TAPS/taps.mjs series old,pre,main 10 tap
node docs/qa/REDESIGN-LINK-TAPS/taps.mjs trace main,long 2 trace
node docs/qa/REDESIGN-LINK-TAPS/taps.mjs cold main 2 cold
```
