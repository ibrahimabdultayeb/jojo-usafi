# Mobile shop review

Local Chromium, base `e802edf`. Each row covers both listed heights, English and Kiswahili, motion on and reduced. Scores use the mobile plan's deductions out of ten. Separate interaction samples are listed below.

## Device scores

| Width × heights | Breadcrumbs | Title / intro | Filters | Brand / sort | Grid and cards | Cart | Results count | Loading / empty | Back / end |
|---|---|---|---|---|---|---|---|---|---|
| 320 × 568/458 | 9 | 10 | 9 | 10 | 6 | 9 | 9 | 10 / 9 | 10 |
| 360 × 640/530 | 9 | 10 | 9 | 10 | 8 | 9 | 9 | 10 / 9 | 10 |
| 375 × 667/557 | 9 | 10 | 9 | 10 | 8 | 9 | 9 | 10 / 9 | 10 |
| 390 × 844/734 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |
| 412 × 915/805 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |
| 430 × 932/822 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |
| 844 × 390/280 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |
| 768 × 1024/914 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |
| 820 × 1180/1070 | 9 | 10 | 9 | 10 | 8 | 7 | 9 | 10 / 9 | 10 |

## Findings and changes

- Breadcrumb links measured 36 px high. Result counts were 12 px.
- The category strip already scrolled, with 44 px buttons and stable loading widths. Extra space below the strip separated it from sort. The edge cue depended on support for scroll timelines. Sort and brand controls already fit.
- At 320 px seven of 95 cards clipped content. Brand and pack could not wrap. Small metadata and uneven card heights affected the grid. The first cart button and stepper targets measured 42 px high. At 390 px and above adding the first item increased row height by 36 px. The 120 px quantity control exceeded the 104 px content area at 320 px but stayed inside the card border.
- The empty panel spent 128 px on vertical padding alone, especially costly in landscape. No page-level horizontal overflow. The grid renders all results without pagination.

## Desktop comparison

Before images captured at 1280 × 800, 1440 × 900 and 1920 × 1080.

## Evidence and verification

See [baseline geometry](before.json), [interaction samples](before-flow.json) and adjacent JPEGs.
