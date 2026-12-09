# AP-03 - filtered shop hydration diagnosis

Status: cause isolated; minimal fix applied in StorefrontLayout only. Final verification in progress.

## Baseline

Merged setup/granular-workspace-2026-12-09 cleanly to 66b1f57 (only brain/TASKS.md differs from requested 0103c70). Both have identical application source. Saved checkpoints before temporarily checking out 2a30ea5 in this copy, then returned to granular/jojo-accessibility-performance-8d8c55. No stash, reset, rebase, force operation, extra worktree or external symlink.

Production builds passed for both revisions. The adapted UI-09 tab checker preserves seven destinations in order, EN/SW, 390/430 CSS pixels, localStorage locale selection, GET-only browser traffic, direct navigation, and network-idle observation. Each revision has five runs under EACH motion setting: 280 filtered visits. Pre-UI-09 geometry is recorded, not used to fail the hydration baseline.

| Source | Normal errors per 28 visits, runs 1-5 | Reduced errors per 28 visits, runs 1-5 | Total |
| --- | --- | --- | --- |
| 2a30ea5, pre-UI-09 | 3, 4, 5, 0, 2 | 2, 0, 3, 2, 0 | 21 / 280 |
| 66b1f57, current application = 0103c70 | 4, 2, 4, 4, 4 | 4, 3, 2, 2, 4 | 33 / 280 |

Every observed baseline error was on EN; SW had zero. **The error predates UI-09.** These timing-sensitive samples do not establish that UI-09 increased its rate.

## Exact mismatch and component

There is no observed differing user-visible text. The original URL says args[]=HTML, not args[]=text. Production instrumentation immediately before React's hydration throw captured:

- Component: StorefrontLayout, src/views/StorefrontLayout.tsx, main#main.
- Expected host element: <main id="main" class="relative z-0 flex w-full flex-col bg-white">.
- Actual hydration candidate: comment node with exact data "$" or "$~", already INSIDE that main.
- Last two host hydration attempts: main -> MAIN (parent BODY), then main -> #comment (parent MAIN).
- Before the second attempt, main child reconciliation threw React's internal suspension exception (#460), with the streamed child's _payload.status equal to "blocked".
- No focus event had happened when the mismatch was recorded.

trace-suspension.json retains four failures with the blocked-payload event, the exact candidate, host history and stack. Instrumentation only changes the browser's fetched React bundle, logs, and immediately rethrows; no installed dependency or application bundle is edited. This supplementary trace used the pre-UI-09 build, proving the same mechanism there. It is separate from the uninstrumented baseline.

A development build was attempted. The original readiness check raced with the streamed duplicate and failed a strict locator assertion after 17 cases. A second EN development run recorded 15 cases without reproducing hydration, then was stopped with its process tree. These are NOT passing full matrices, nor a captured development React diff. The precise mismatch evidence comes from production throw-site instrumentation instead.

## Cause

React claims the main host element and moves its hydration cursor to main.firstChild. Reconciling the streamed Flight children can suspend before reaching the route's own loading boundary. The host is retried while the cursor is still inside it, so React expects another main against the Suspense comment and reports #418. This is a streaming/hydration retry failure in the installed Next 15.5.25 / React 19.2.8 combination, not evidence of a time/locale/random string changing.

The first failed claim is before ShopControls and its StableText or tab counts. LoadingLink labels in the preceding header hydrate successfully in the recorded host history. Cart state starts empty and reads storage in an effect; locale is a layout prop. Neither generated cart text nor the new FilterTabs layout effect explains this captured failure. The duplicated shop shell is consistent with the resulting client regeneration alongside pending server segments; it is not itself proof of differing label text.

## Fix

fix.patch adds a keyed Fragment around children inside main and imports Fragment. It adds no DOM and no Suspense/loading boundary. A key matters: the installed reconciler unwraps an unkeyed top-level Fragment, whereas a keyed Fragment has its own fiber. Streamed-child reconciliation can then retry on that fiber without reclaiming main.

Applied only to src/views/StorefrontLayout.tsx, which is outside every protected Frontend file listed in AP-03. No ShopControls, FilterTabs, Header, PageLoading or other reserved file was edited.

A separate Suspense trial also produced 0 / 280 errors, but was rejected because an outer loading boundary would change the deliberately preserved product loading/404 semantics. It was never applied to the working source.

## Verification and handoff

- Original production baseline: FAIL as expected, 21 / 280 #418 visits.
- Current production baseline: FAIL as expected, 33 / 280 #418 visits.
- Keyed Fragment production trial: PASS, 0 / 280 hydration or page errors, five runs per motion setting on an isolated copy of current application source.
- npm test: PASS, 569 tests across 45 files.
- npm run typecheck, npm run lint, npm run build: PASS on the applied source. Final root-build browser regression and product status/loading checks: pending.
- check.mjs is the retained regression command. It exits nonzero for #418/hydration console messages, page errors, incomplete coverage, or non-200 shop responses. It owns and stops its server.
- No screenshots, authenticated tests, database writes, deployment or release approval.
