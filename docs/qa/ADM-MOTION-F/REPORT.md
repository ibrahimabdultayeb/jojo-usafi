# Admin dashboard and analytics motion

## Changes

- Overview keeps its resolved Suspense boundaries on date changes. The header selects the next range optimistically. The outgoing cards remain readable while the next range loads. `DashboardMotion` hands the selection fill back to the button after `GlideIndicator` finishes, preserving subpixel corner geometry. The custom form uses `Collapse`.
- `Figures` uses A2 `CountTo` for amounts, counts, percentages, comparisons and translated stock labels. Formatting the complete label in a single text run preserves kerning. `CardCover` uses A1 `Reveal` above the real card geometry for dashboard cards and Reports period summaries. Existing streaming fallbacks handle the initial data wait.
- `SeriesPath` interpolates normalized screen positions for unequal date ranges, keeping missing samples discontinuous and using the slow token for each morph. A2 `ChartLine` draws the first line. The area and dashed comparison fade in. Daily bars use the A2 bar animation with up to six 15 ms stagger steps. The A2 component emits an SVG rectangle, so the existing HTML bars use its CSS class. Reduced motion skips drawing and number interpolation.
- Trend and seller choices glide. Queue and seller rows use opt-in entry, exit and reorder on `AnimatedList`. Extra list rows and seller details use `Collapse`. Deliveries keep one semantic table and animate rows directly. The dashboard limits Collapse transitions to opacity and transform. The expanded space itself opens immediately.
- Website Journey navigates with Next links and router transitions. The four filters use `GlideSelect` with its existing form mirror for settled appearance. Sections use `Appear`, steps enter in sequence and empty text fades. No shared primitive changes, new packages, new copy or query changes.

## Settled parity

The baseline was the merged local setup commit `89a44848`. Both production builds ran sequentially on loopback port 3002 with the local QA owner, English, Chromium at 1×. Each row compares two full-page PNGs per build with sharp, counting any unequal RGB pixel. All four files in each row also have the same SHA-256 prefix.

| Screen | Viewport | Full height | Baseline repeat | Final repeat | Cross | PNG hash prefix |
|---|---|---:|---:|---:|---:|---|
| Overview | 1440×900 | 2706 | 0 | 0 | 0 | a2edabc31707 |
| Reports | 1440×900 | 4691 | 0 | 0 | 0 | a1577f2fe71f |
| Website Journey | 1440×900 | 3286 | 0 | 0 | 0 | c6f07468e6c0 |
| Overview | 390×844 | 5970 | 0 | 0 | 0 | bb521dd83c7e |
| Reports | 390×844 | 5609 | 0 | 0 | 0 | 3cc643c39c4a |
| Website Journey | 390×844 | 6070 | 0 | 0 | 0 | b3789bfa9719 |

**Controls.** With live waves and changing local data, initial baseline repeats differed by 36,466 / 41,306 / 31,272 pixels on desktop and 9,742 / 10,646 / 7,819 on mobile in table order. Local stock, order counts and report length also changed between runs. For parity only, Chromium reported an unfocused document so PatternWaves stayed at frame zero. A temporary test adapter reused successful local REST read responses for matching requests on both builds. No pixels were masked or thresholded. The zero counts apply to that controlled comparison. The motion runs used a fresh server without the adapter.

## Motion evidence and CLS

Authenticated local Chromium. Each link opens one JPEG with five R0 sample targets (0, 60, 120, 200 and 400 ms) and a settled capture. The two CSS expansion runs use the R0 playback control at 0.3×. Count and path runs use real time. Actual frame times are on the strips. Capture latency sometimes skipped much of the animation, especially on range changes. WebGL was disabled for the foreground motion run.

| Action | Desktop | Mobile | Desktop reduced | Mobile reduced |
|---|---|---|---|---|
| Overview entry | [1440-full](1440-full-load.jpg) | [390-full](390-full-load.jpg) | [1440-less](1440-less-load.jpg) | [390-less](390-less-load.jpg) |
| 7 to 30 days | [1440-full](1440-full-range.jpg) | [390-full](390-full-range.jpg) | [1440-less](1440-less-range.jpg) | [390-less](390-less-range.jpg) |
| Trend to Orders | [1440-full](1440-full-metric.jpg) | [390-full](390-full-metric.jpg) | [1440-less](1440-less-metric.jpg) | [390-less](390-less-metric.jpg) |
| Custom dates | [1440-full](1440-full-custom.jpg) | [390-full](390-full-custom.jpg) | [1440-less](1440-less-custom.jpg) | [390-less](390-less-custom.jpg) |
| Show all | [1440-full](1440-full-more.jpg) | [390-full](390-full-more.jpg) | [1440-less](1440-less-more.jpg) | [390-less](390-less-more.jpg) |
| Journey to 30 days | [1440-full](1440-full-journey.jpg) | [390-full](390-full-journey.jpg) | [1440-less](1440-less-journey.jpg) | [390-less](390-less-journey.jpg) |

The R0 observer sums layout shifts. The CLS columns exclude shifts immediately after input. The raw columns include them. Entry starts at document commit. Range starts on selecting 30 days.

| Viewport | Motion | Load CLS | Range CLS | Load raw | Range raw |
|---|---|---:|---:|---:|---:|
| 1440×900 | Full | 0.0006 | 0 | 0.0006 | 0.0014 |
| 1440×900 | Reduced | 0 | 0 | 0 | 0.0017 |
| 390×844 | Full | 0 | 0 | 0.0002 | 0.0166 |
| 390×844 | Reduced | 0 | 0 | 0.0002 | 0.0176 |

The four paired range runs kept the KPI node mounted and visible. The first chart and count had an intermediate value in full motion and only endpoints in reduced motion. Additional checks went to 30 days and back to seven, expanded the seller list and switched its ranking to Revenue. The date form and Show all intentionally displace following content. The worst input-inclusive shifts were 0.1376 and 0.1509 respectively. Switching to Orders also moved content at desktop size (0.0957). These are visible movements even when excluded from CLS.

### Navigation finding

**Open issue.** Normal streamed client navigation intermittently stalled locally. A successful HTTP status did not guarantee completion. In a direct filter test at each width the server returned 200, the form stayed busy and the query string was unchanged after 30 seconds. Some requests were aborted by Chromium. Another trace read a complete 43,613-character React Server Component response while the form remained pending. An Overview range test also timed out on mobile. Ordinary client navigation did succeed in other runs, including a desktop Apply and a 30-day switch back to seven days.

As a control, the existing Reports → Website Journey link stayed on Reports in both the original and final builds at both widths after a 3.8-second observation. This establishes a shared symptom. The exact cause is unresolved. Test this in the shared navigation layer before sign-off. Compare streamed response completion, Next router commits and cancellation in a second environment. Keep the range and filter state visible on failure.

For the **24 recorded strips** the Playwright harness fetched each non-prefetch Next navigation response from the local server and delivered its unchanged body in one piece. This isolated the foreground transitions. In all four runs Journey switched to 30 days and Apply added the selected category, retaining the same main heading DOM object. No browser or network workaround was added to the application. The strips verify the transitions under this control. They do not establish reliable ordinary navigation. A separate unbuffered desktop range observation gave 0.0014 CLS and the completed mobile range gave 0.

## Scores and verification

R0 order is continuity, feedback, loading, lists and filters, overlays, navigation, timing, stability, reduced motion and accessibility, polish. Means exclude inapplicable criteria. These are judgement scores, with the unresolved navigation behaviour included.

| Screen | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | R0 → Now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Overview | 9 | 9 | 9 | 9 | 8 | 7 | 9 | 8 | 10 | 9 | 5.1 → **8.7** |
| Reports | 9 | — | 8 | 8 | — | 6 | 9 | 10 | 9 | 9 | 5.1 → **8.5** |
| Website Journey | 8 | 8 | 8 | 9 | 9 | 6 | 9 | 9 | 9 | 8 | 3.7 → **8.3** |

All three are below 9. Overview retains visible movement on expansion. Reports has period covers and number tweens, with the existing route and list treatment for its other sections. It has no standalone line or area chart. Journey still needs reliable completion and error recovery. Data-unavailable states were reviewed in code, not forced by taking down the shared service.

**Passed** on the final code with the local override at `http://127.0.0.1:54321`

- `npx tsc --noEmit` and `npx eslint src --quiet`
- `npm run i18n:check` with 899 keys
- `npm test --silent` with 1,043 tests in 106 files
- `npm run build` with existing nonblocking warnings

24 JPGs, largest 67,405 bytes. No shared reset, hosted QA, push or deployment.
