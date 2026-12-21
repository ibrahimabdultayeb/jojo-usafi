# Overview chart kit verification

**Ready for review · 21 December 2026**

The chart kit passed the offline Chromium checks in English and Kiswahili. The production build and all 1,141 unit tests passed. The wider project lint check still has 15 errors in older QA scripts.

[Revenue at 1,440 px](desktop.png) · [Gross profit at 1,440 px](profit.png) · [English at 390 px](en390.png) · [Kiswahili at 390 px](sw390.png) · [Kiswahili at 1,024 px](sw1024.png)

## What changed

The private admin kit demonstrates the date range control, daily comparison bars, mini charts, rolling numbers and meters using fixed sample data. The live Overview, permissions and database are unchanged. The screenshots use this branch's existing currency formatter, which still prints `TSh`.

The branch is `granular/jojo-frontend-c4b3e9`. The chart work starts after `8b04a401` and ends at `3f6ba2c9`. Verification code and screenshots are in `f5a4f6bd` and `d936d36d`.

- [Chart components and unit tests](../../../src/components/admin/charts/) include the range control, daily bars, mini lines, meters, calendar adapter, motion and scoped Navy rail colours.
- [ChartsShowcase](../../../src/components/admin/kit/showcase/ChartsShowcase.tsx) and its CSS module supply the interactive example in [KitShowcase](../../../src/components/admin/kit/showcase/KitShowcase.tsx). The [English](../../../src/lib/i18n/dictionaries/en.ts) and [Kiswahili](../../../src/lib/i18n/dictionaries/sw.ts) dictionaries supply the labels.
- [Renderer](build.mjs), [test cases](fixture.tsx) and [browser assertions](verify.mjs) reproduce the evidence without a local server.

## What the browser verified

| Check | Observed result |
| --- | --- |
| Keyboard | Arrows moved the reading across all four charts. Shift and an arrow moved the boundary seven days. Home and End reached the limits and allowed a single day. Custom focused the first handle. |
| Drag and touch | Dragging the start extended 7 days to 21. Moving the selection preserved all 21 days. A touch drag at 390 px shortened it to 14 days and kept the start fixed. A tap selected the first day. |
| Pending edits | Two quick arrow presses produced one settled change. A cancelled drag restored the original dates. A completed drag committed once on release. Changing the preset or disabling the control discarded pending keys. |
| Motion | When 7 days expanded to 30, the 18 December bar narrowed from 32.37 to 15.42 to 7.55 px across three samples. Toggling comparison mid-transition restored all seven earlier bars. |
| Reduced motion | The highlight stayed in its new position throughout the fade. The outgoing layer was inert, hidden from assistive technology and then removed. The chart retained focus and the numbers stopped rolling. |
| Data and access | A failed comparison kept the current series. A failed current period showed a retry link and no plot. Seven recorded zeros remained distinct from missing costs. The mini line left gaps. The order staff example used daily orders for its range history. |
| Meters and table | The browser read 25% preparing, 85% completed, 37.5% seller share, and 5 and 0 days of cover out of 7. The daily table showed seven rows with one selected date. |

At 390 px before JavaScript started, the last bar ended at 341.91 px inside the plot edge at 363 px. After hydration, all 14 layouts passed at **390, 430, 768, 1,024, 1,440, 1,920 and 3,440 CSS pixels** in both languages. The page stayed within its width, visible ruler labels did not overlap and all three grips measured at least 44 × 44 px. The screenshots show the sample kit. The interaction results come from browser assertions.

## Checks and limitations

| Command | Result |
| --- | --- |
| `node docs/qa/ADMIN-UI-CHART-KIT/verify.mjs` | Passed on Chromium 153.0.8010.12. No browser warnings, errors or external requests. Rebuilds the local preview in `tmp/overview-charts-offline/index.html`. |
| `npm run typecheck` | Passed including the final TypeScript fixture. |
| `npm test -- --reporter=dot` | 1,141 passed. |
| `npm run i18n:check` | 1,756 keys in sync. |
| `npm exec --offline -- eslint --max-warnings=0 $edited` | All 24 changed JavaScript and TypeScript files passed. The file list uses the PowerShell command below. |
| `npm exec --offline -- eslint src` | No errors. Existing warnings in QuickAdvance, PdpAddBar and PhotoZoom. |
| `npm run build` | Passed at `f5a4f6bd`, including the admin kit route and 226 static pages. The later changes only typed the test fixture, updated its import and saved evidence. |
| `npm run lint -- --ignore-pattern 'tmp/**'` | Failed with 15 errors and 12 warnings. All errors concern CommonJS imports in five unchanged scripts under ADM-NAV-SPEED, ADM-NAV-STALL, AUDIT2-A and UI-23. |

To recreate the changed file list in PowerShell, run the following from the project root.

```powershell
$edited = @(git diff --name-only 8b04a401..d936d36d | Where-Object { $_ -match '\.(mjs|tsx?|jsx)$' })
```

Chromium used fixed examples and emulated touch. The tests inspected retry links and accessible values. They did not exercise a real retry, a signed-in staff session, database policies, a physical phone or a screen reader. No shared-data mutation suite or deployment ran.

## Next step for the Overview rebuild

Use the shared **TZS** constant from the main copy in [KpiCard](../../../src/components/admin/overview/KpiCard.tsx) and check the shared formatter for consistent uppercase currency in the chart readouts. Use the existing shared animated list for every list.

Connect the controls to role-filtered shop dates on the server. Preview local changes while dragging and load data once on commit. Keep the previous confirmed period clearly identified while a request is pending. Verify slow and failed requests, retry, role restrictions and focus in the integrated Overview before release.
