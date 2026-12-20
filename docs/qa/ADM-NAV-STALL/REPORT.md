# Admin client navigation stalls

## Reproduction

The local setup branch was at `1354e25b`. The other comparison build was a clean archive of `2d2186a` from before the motion round. Both used production Next.js 15.5.25, React 19.2.8 and local Supabase at 127.0.0.1:54321. The current build with the saved `jojo-usafi.reduce-motion=true` preference is the third control. PatternWaves can still paint a static frame with that preference.

Each width ran ten cycles of five actual UI actions. In order these were 30 days on Overview, filtered Orders from the Overview queue, Reports → Website Journey, Orders and Products from the desktop sidebar or mobile navigation. The Orders filter uses the stage link because the on-page Orders list filters locally. Setup loads were excluded. Each action had to reach its exact destination, have a main heading and retain the document. The original harness was resumed when a setup link was missing. Only triggered actions count. [Per-attempt request outcomes and times](attempts.csv).

| Build | Width | Commits | Range | Filter | Journey | Orders | Products | Median / p95 ms | Aborts on success / miss |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Main | 1440 | 44/50 (88%) | 9 | 10 | 5 | 10 | 10 | 1047 / 2687 | 18 / 1 |
| Main | 390 | 41/50 (82%) | 9 | 10 | 2 | 10 | 10 | 1039 / 3770 | 19 / 4 |
| Pre-motion | 1440 | 45/50 (90%) | 10 | 10 | 5 | 10 | 10 | 452 / 590 | 19 / 0 |
| Pre-motion | 390 | 45/50 (90%) | 10 | 10 | 5 | 10 | 10 | 445 / 721 | 20 / 3 |
| Motion off | 1440 | 40/50 (80%) | 8 | 10 | 2 | 10 | 10 | 876 / 2927 | 28 / 5 |
| Motion off | 390 | 45/50 (90%) | 8 | 10 | 7 | 10 | 10 | 1062 / 3738 | 21 / 3 |
| Fixed | 1440 | **50/50 (100%)** | 10 | 10 | 10 | 10 | 10 | 1089 / 2685 | 18 / 0 |
| Fixed | 390 | **50/50 (100%)** | 10 | 10 | 10 | 10 | 10 | 1266 / 3641 | 29 / 0 |

Times cover Playwright action setup through the observed commit, including opening the mobile selector. There was a 3 s commit wait **after** the action returned. A miss means the route remained pending at that check. This bounded loop does not establish the duration of every miss. The earlier [motion investigation](../ADM-MOTION-F/REPORT.md) separately observed waits exceeding 30 seconds. Percentiles use nearest rank among successes. The two viewports ran concurrently on a shared machine, so these times include scheduling and browser contention. The runs measure completion reliability. They are unsuitable as isolated speed benchmarks.

## Request traces and cause

All measured navigation RSC requests returned 200. No auth redirects, concurrent server actions or outstanding network requests at the outcome check. Chromium sometimes reported `net::ERR_ABORTED` after headers, including on successful transitions. On main 10 of the 15 missed navigations had already received a finished request. A request abort alone cannot explain the stall.

A separate local Chromium diagnostic recorded the Flight reader, React root and retry listener while applying a Journey category. It observed the following sequence.

1. The stream ended, including a failing run with 44 Flight chunks, none pending or blocked. React still had pending and suspended lane masks of 26624, zero pinged lanes and no pending stylesheet commit.
2. In an instrumented failure, the page fragment resolved and React retried. A child under the dashboard div then resolved synchronously during that retry. React was rendering those same lanes with exit status 4 (suspended with delay). The callback removed its listener, but the render-context branch could neither restart the stack nor retain that ping. Completing the render suspended the work again without a wakeup. Two failing traces showed this extra in-render ping. Two successful controls did not.
3. This matches [React issue 37830](https://github.com/facebook/react/issues/37830). With the correction, all four instrumented runs hit the same in-render branch and committed with the busy flag cleared. An additional uninstrumented keyboard selection and Apply committed the housekeeping category at both widths with the same heading object.

The failing path also occurred through a plain Next link, without RangePicker's transition wrapper. The dashboard range boundaries are stable, TrendSelection and DashboardMotion store state, and NavigationFeedback tracks pending links. The measured route reads do not trigger a refresh, revalidation, server action or after-response job that must complete for the client to resume. The prior prefetch-suppression experiment still stalled. Completing the entire payload in a single delivery masked the race in the earlier investigation. None of the 50-action loops buffered or intercepted the browser response.

## Fix and validation

[Next configuration](../../../next.config.ts) registers [one compatibility loader](../../../scripts/admin-react-ping.cjs) for the production App Router browser renderer. In the affected render-phase branch only, it records the wakeup in React's existing `workInProgressRootPingedLanes` mask for the admin root. React's normal retry logic then retains it. The server, development renderer and storefront behaviour are unchanged. Neither AdminShell nor NavigationFeedback required an edit. There are no timers, duplicate requests, forced reloads or framework files edited on disk.

**Maintenance risk.** This depends on the private bundled React DOM implementation in Next 15.5.25 and the project's webpack production build. A different renderer path or Turbopack could bypass the loader. The replacement rejects an unexpected handler. On framework upgrades, check the built client bundle, run the focused test and repeat the browser matrix without the loader. Remove the loader and config rule once upstream retains this ping. The deployed bundle was not touched.

**Reproduction.** Use the local override and disposable owner from the task instructions. Build and start the project, then run `node docs/qa/ADM-NAV-STALL/loop.cjs fixed 3000 50 3002` from the root. Each new run needs a unique label. The label `off` sets the saved motion preference. The harness checks the loopback Supabase URL. It writes per-width JSON in a scratch directory under `tmp/navStall`. The earlier comparison build ran on port 31872 and the current one on 3002.

**Checks passed.** `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (906 keys), `npm test --silent` (1,043 tests) and `npm run build`. The build retained unrelated warnings. `node --test docs/qa/ADM-NAV-STALL/ping.test.cjs` passed all three cases including the unchanged storefront branch and a source-drift guard. The generated App Router chunk contained the admin-only branch.

## Pixel comparisons and C6 scores

Two full-page PNGs per screen, version and width. Sharp compared decoded RGB values at 1× with no pixel masks or tolerance. For these screenshots only, the existing wave canvas stayed at its initial frame via the browser focus signal, and matching successful local REST reads were replayed for equal data. Both repeat comparisons and the cross-build comparison returned zero. The navigation tests used live local reads.

| Screen | Desktop full size | Changed pixels | Mobile full size | Changed pixels |
|---|---|---:|---|---:|
| Overview | 1440×2706 | 0 | 390×5970 | 0 |
| Orders | 1440×2675 | 0 | 390×10207 | 0 |
| Reports | 1440×4691 | 0 | 390×5609 | 0 |
| Website Journey | 1440×3286 | 0 | 390×6070 | 0 |

| C6 navigation | Motion F → Now | Evidence |
|---|---:|---|
| Overview | 7 → **9** | All range and filtered-order transitions committed. |
| Reports | 6 → **9** | 20/20 Journey links across both sizes. |
| Website Journey | 6 → **9** | Both keyboard Apply tests and four instrumented filter runs completed in place. |

C6 is a judgement of navigation only. Commit times still varied and this was local Chromium with one staff role. Production latency, other browsers and other roles were not measured.
