# UI-09: Kiswahili storefront layout fixes

## Outcome
Merged setup/granular-workspace-2026-12-09 without rebase/force at 033dfe3. UI-08 was committed; the working tree was clean before and after the merge.

- **K-2:** ProductCard.tsx:38,41,51 lets the badge row wrap and keeps each pill label on one line. The inherited nowrap also covers Design's injected sold-out pill.
- **K-3:** showroom.css:522 uses a mobile grid for the smaller tiles: headings span both columns, brand copy and art occupy separate columns below them, and the CTA spans the bottom row. The wide laundry tile keeps its side-by-side composition with copy limited to 58%. No language override or Showroom.tsx change.
- **K-4:** FilterTabs.tsx:11 uses a ref and layout effect to reveal the active radio within its horizontal strip on mount/value changes. ResizeObserver handles width/font changes. Only scrollLeft changes; pixel rounding keeps the entire tab inside the viewport. Tab order is unchanged.

K-1, K-5, dictionaries and checkout were not edited.

## Checkpoints
- 53a1916: K-2, after six passing badge cases.
- 7ab4415: first K-3 geometry fix.
- 3c41641: K-4, after 28 passing geometry cases; hydration errors recorded separately.
- 6a69570: K-3 visual refinement, after screenshots exposed awkward word splitting in the first fix. The final grid preserves whole words and passes all eight geometry cases.
- The final evidence commit contains this report and the reproducible capture/check scripts.

## Verification
Production build plus next start on automatically selected free ports; Chromium with real CSS pixels.

| Check | Result |
| --- | --- |
| Badge + sold-out simulation, EN/SW at 390/430/768 | PASS: six cases; both pills one line, height <=23 px, right inset >=12 px; boxes do not intersect |
| Tile text/image boxes, EN/SW at 390/430/768/1440 | PASS: eight cases, every eyebrow/heading/brand/CTA overlapsImageBox is null |
| Direct filtered URLs, EN/SW at 390/430 | PASS geometry: 28 cases per motion setting; five categories, Kitchen and Multix brand; selected tab fully inside strip, page scrollY remains zero |
| npm run build | PASS on final source |
| npm run lint | PASS |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS: 541 tests, 41 files |
| npm run i18n:check | PASS: 363 keys |
| git diff --check | PASS |

**Design rerun: PASS.** Five badge simulations and all six final overlap cases pass, with no recorded page errors in Design's run. [acceptance.json](acceptance.json) gives the consolidated results. The original scripts were copied byte-for-byte to this directory and pointed at the owned server using UX02_BASE. capture.mjs completed its full matrix before the final mobile-grid refinement. Its built-in UX02_ONLY mode refreshes both affected 390 captures afterwards; 768/1440 CSS was unchanged. capture-extra.mjs is rerun for all six of its locale/width cases on the final build. check.mjs additionally covers 430 and both languages at 768.

The separate retain-images.mjs limits image writes to four JPGs; it does not change Design's measurement logic. The original JSON retains its generated-image inventory, including images deliberately not saved. Only the four files in img/ are retained, q72 and each under 150 KB. No build output or terminal logs are committed.

## Evidence and known limitations
Evidence is local production-browser geometry, visual inspection, DOM badge simulation and offline regression checks. It is not a live sold-out-data test, authenticated order test or release approval. Design's scripts retain their original bypassCSP setting; the focused checks run without a CSP bypass.

The focused tab checker deliberately also fails on page errors. Its geometry assertions pass, but its overall exit status is **FAIL** because intermittent React hydration error #418 was observed on some English filtered-page visits, under both normal and reduced motion. There were three affected cases in each final motion run. Exact routes/errors are retained in tabs.json and tabs-reduced-motion.json. No causal baseline has been established; this is not silently classified as pre-existing or fixed. It needs a separate hydration investigation. No timeout or retry was added to the application to hide it.

First-render tab measurements are taken after the streamed duplicate shell is removed, without waiting for a scrolling animation; useLayoutEffect runs before the hydrated paint. This is not a no-JavaScript scrolling claim.

The initial K-3 narrowing passed geometry but split English words awkwardly. Visual review caught it; the final mobile grid removes that forced wrapping. The screenshot header over the section's top is the existing sticky header, not a tile collision.

Design's badgeSimulation.overlap compares horizontal positions only and can be true for correctly stacked rows. check.mjs additionally checks two-dimensional pill boxes. This limitation does not affect the line count, height or right-edge measurements.

No database writes, real orders, translations or deployment. Every owned server stopped in finally; the final process check found no remaining UI-09 runner or Next server in this copy.

## Next useful task
Design rechecks K-2/K-3/K-4 using the retained evidence. Lead assigns the intermittent hydration error for investigation and schedules the separate Content-led K-1/K-5 work.
