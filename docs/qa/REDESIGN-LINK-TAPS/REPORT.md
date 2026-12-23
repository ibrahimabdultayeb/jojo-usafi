# WebKit link taps after idle

## Link recovery · 24 December 2026

**Implemented in `64af9c55` after merging `ac233f48`.** Unclaimed storefront clicks now have a fallback. The cause of the original intermittent misses remains open. [Journey section 3](../REDESIGN-JOURNEY/REPORT.md) and the reported HTTPS misses justify keeping the physical iPhone check. All runs here were local. No live visits, orders, submissions or hosted data.

[The listener](../../../src/lib/a11y/link-recovery.ts) shares the early Add script in [StorefrontLayout](../../../src/views/StorefrontLayout.tsx). It adds 1,430 bytes of script text (634 bytes gzipped alone) and uses the existing CSP. It observes clicks at window bubble. It never cancels them. Only a trusted, unclaimed primary, unmodified, same-origin HTTP(S) link without a target or download qualifies. It skips the current address and fragment-only changes.

After 450 ms it rechecks cancellation, visibility and the address. Another click, a history traversal, document departure or a new navigation cancels recovery. The fallback uses an ordinary page load, replacing the temporary history entry only for an open panel at the current address. Next transitions that already prevented the click can take as long as necessary.

### WebKit idle taps on the local production build

| Link | Arrivals | Fallbacks | Full loads | Median / p95 to URL |
| --- | ---: | ---: | ---: | ---: |
| Cart → Checkout | 104/104 | 0 | 0 | 344 / 408 ms |
| Home → category | 104/104 | 0 | 0 | 353 / 613 ms |
| Menu → Contact | 104/104 | 0 | 0 | 964 / 1,024 ms |
| Drawer → View Cart | 104/104 | 0 | 0 | 967 / 1,006 ms |

[Idle probe](idle.mjs) · [Trial data and controls](recovery-results.json). Each row includes 26 taps per language and width (EN/SW, 390/820px), after 3, 4.5 or 6 seconds idle. No extra click listener was installed. A test-only counter ran inside the fallback branch. It counted one recovery on each of four forced controls. The first counter prototype broke Next's length-prefixed stream and was discarded. The measured run used a byte-preserving substitution.

### Forced failures and safeguards

[Browser tests](forced.mjs) passed **28/28**. A real tap reached an anchor with the React click prop removed just before delegated dispatch. At window bubble the test temporarily removed the href to block native following without preventing the click. The eight disabled controls stayed put. All 16 enabled combinations (four links, two languages, two engines) made exactly one destination document request. History depth, one Back, panel dismissal, scroll unlock, cart contents and checkout draft passed.

Chromium and WebKit also recovered a Home tile before hydration and let a native Checkout request finish once with the response held for 1.8 seconds. Both browsers reported departure before the response arrived. One exploratory WebKit run reported an RSC access-control error while leaving Cart. The final slow controls let intent prefetch settle before tapping. Three additional WebKit slow controls passed with the intent update removed.

### Cause and remaining risk

Before installing the fallback, 48 WebKit taps with normal prefetch and 48 interleaved taps with LoadingLink's pointer, touch and focus intent updates removed all navigated. Of these, 64 ran without extra event tracing. No naturally failing session was available for a causal comparison. In a session with deliberately dead taps, both intent settings reproduced the signature with recovery off and recovered with it on. The original touch anchor stayed connected through the click. A forced missing handler proves the fallback works for that signature. It cannot identify why the original handler was missed. Prefetch, router and loader behaviour remain unchanged.

Repeat on physical Safari after idle before release. This fallback requires an eligible click to reach window bubble. It deliberately leaves prevented clicks and navigations that have already started alone.

### Regression checks

The [Back suite](../MOBILE-FIX-BACK/check.mjs) passed 30/30 in each browser. Before the test update, all 30 WebKit checks timed out waiting for hidden overflow. The merged lock intentionally keeps the classic scrollbar where hiding it would cross a breakpoint. The suite now requires suspended scroll anchoring and either hidden overflow or the matching scrollbar geometry. It still checks wheel and keyboard movement, history, dismissal and unlock.

Early double Add passed 24/24, drawer and retry checks 12/12, scroll lock 4/4 and hydration/motion 2/2. Typecheck, ESLint on `src`, 2,560 translation keys and 1,984 Vitest tests including [36 recovery cases](../../../src/lib/a11y/link-recovery.test.ts) passed. The final production build passed. Port 3402 was stopped and 3000 was untouched.

To replay against a local production build with local Supabase on 127.0.0.1:54321 and the app on 127.0.0.1:3402, run `node docs/qa/REDESIGN-LINK-TAPS/forced.mjs` and `node docs/qa/REDESIGN-LINK-TAPS/idle.mjs`. The [harness](links.mjs) blocks other origins and removes the HTTPS upgrade directive only for loopback WebKit.

## Earlier investigation · 23 December 2026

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

## Back follow-up on merged `be4baf6c`

**The missing direct marker did not recur.** The original 1440 × 900 WebKit case opened `/sw/shop?brand=multix&sort=price-asc` in a fresh context, scrolled halfway, exercised Menu and Cart, pushed the second visit and opened Cart again. One Back closed Cart. The next Back had to return to the exact Shop URL with `history.state.testPage === "direct"`. All 144 visits also completed both language switches and the item, scroll visibility and cart checks.

| Local build | No added workers | 10 CPU workers | Lost markers |
| --- | ---: | ---: | ---: |
| Merged `be4baf6c` | 36/36 | 36/36 | 0/72 |
| Earlier `413fa9fa` | 36/36 | 36/36 | 0/72 |

The comparison used the original suite before the search edit. Each of 24 rounds ran three cases per build together, alternating load and varying which build started first. Half of each group recorded history calls and popstate events for diagnosis on failure. The earlier single loss remains unexplained. No navigation code changed.

The [Back suite](../MOBILE-FIX-BACK/check.mjs) now checks the [approved Header behaviour](../REDESIGN-HEADER-FIXES/REPORT.md). It confirms the draft is `multix` before closing, then checks the active query or an empty field and the mobile prompt. In each Shop case, `chap chap` must appear on results, clear on Cart and return with the results after one Back. On mobile it must also reappear after dismissing a different draft. The direct marker and other existing assertions remain in place.

### Full suite and separate Home issue

With the local environment and `JOJO_QA_PORT=3402`, I ran `node docs/qa/MOBILE-FIX-BACK/check.mjs chromium` and the same command with `webkit`. At `fe1d2425`, **Chromium passed 29/30 and WebKit 30/30**. All 48 prior draft checks and all 20 Shop-to-Cart-to-Back checks passed. The first parallel run at `ef992be3` passed 28/30 and 29/30 respectively. It had two Home visibility failures and one new results check that matched two inputs. That duplicate did not recur in 15 focused visits. The new check now waits for the grid, cart count and exactly one search input before asserting the value.

**Still failing intermittently on Home.** At 1440 × 900 with touch enabled, switch from Kiswahili to English at the product shelf, switch back through Menu and press Back to close it. In Chromium the shelf item moved from 106px to 3,473px below the viewport top and stayed offscreen for a further 3.1 seconds. This was separate from the Shop marker. WebKit also showed the Home issue during focused repeats.

The language switch restored scroll Y to 3,907. The scrollbar disappearing and returning changed the root width from 1,432 to 1,440 and back. The window stayed 1,440px wide. [Rotation handling](../../../src/lib/a11y/rotation.ts) treated this as a turn. [HomeMotion](../../../src/components/home/HomeMotion.tsx) then restored an earlier position at Y 575. In five paired Chromium trials, the current logic kept the product visible 3/5 times. A browser-only substitution using `window.innerWidth` for all eight width reads in `keepOnRotation` passed 5/5. Keep the overflow lock checks on the root element. This candidate needs real rotation and panel regression tests before adoption. No storefront changes were made.

Follow-up checks passed for `npm run typecheck`, `eslint src`, `npm run i18n:check` (2,560 keys), `npm test -- --maxWorkers=3` (1,939 tests) and `npm run build`. Only local Supabase on 127.0.0.1:54321 was used. Both test servers stopped. Port 3000 was untouched.
