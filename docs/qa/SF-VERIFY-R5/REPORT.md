# Shop by need · Combined R5 verification

**PASS** across all 40 slide states. Fresh local production build of `84fb78bbc04b209d45d69f678f38ec90cfc6188c` on port 3002 with local Docker. Chromium tested English and Kiswahili at 1440×900 and 390×844 with normal and reduced motion. No storefront changes or live-site requests.

![Five English slides with desktop left and phone right](en-n.jpg)

[English reduced](en-r.jpg) · [Kiswahili normal](sw-n.jpg) · [Kiswahili reduced](sw-r.jpg). Each strip is under 150 KB.

## Visual review

The turns read naturally at display size. Brand labels remain readable, with soft contact shadows and restrained shading where packs overlap. The orange button and linework pick up the Chap Chap packaging. The pairs sit to the right on desktop and below the phone copy without clipping. Small package fine print is outside the readability check.

| Pair | R4 → R5 overlap | Minimum phone gap below button | Lowest copy ratio |
|---|---:|---:|---:|
| [Laundry](laundry.jpg) | 38.5 → 32.0% | 86 px | 10.37 |
| [Kitchen](kitchen.jpg) | 49.5 → 42.2% | 62 px | 7.73 |
| [Washroom](washroom.jpg) | 0 → 0% | 101 px | 8.42 |
| [Housekeeping](housekeeping.jpg) | 38.5 → 32.1% | 80 px | 8.82 |
| [Personal](personal.jpg) | 39.6 → 32.8% | 87 px | 8.95 |

Overlap uses the [original layer measurements](../OWNER-R5-A/REPORT.md). All ten served hashes matched the R5 inventory. Desktop packs cleared copy by at least 138 px.

Patterns measured 132% desktop and 122% phone with soft fades and no visible hard cuts. Toggling motifs changed zero of 4,422,850 opaque product pixel samples above a two-level tolerance. Raw JSON motif warnings came from 2–6 differing pixels within button or copy rectangles. A repeat located differences at rounded button edges. [Isolated drawings](masks.json) confirmed at least 41 px horizontal clearance from desktop copy and 18 px above the first visible pattern below phone buttons.

## Contrast and interaction

All visible carousel text passed AA. Computed foregrounds were checked against rendered backgrounds with text hidden. Kitchen minima were 9.29:1 for the category, 9.10:1 for the brand and 7.73:1 for navy on #ff9514. Hover measured 11.71:1.

[Motion samples](motion.json) show Laundry at 47% of the first scroll step and Kitchen at 53%, with a 3D transform and partial opacity before settling. Steps measured 495 px desktop and 464.25 px phone. Next, previous, direct selection, all five stops and release after the final slide passed. Reduced motion removed pinning and showed the selected pack immediately.

[ArrowSwap samples](arrows.json) cover hover, exit, keyboard focus and blur. The two paths moved horizontally under normal motion and stayed still with reduced motion. No horizontal overflow, console errors or uncaught page errors. The R5 source diff only changes colour and pattern styling.

## Browser records

| Language | Desktop normal / reduced | Phone normal / reduced |
|---|---|---|
| English | [Normal](en1440n.json) · [Reduced](en1440r.json) | [Normal](en390n.json) · [Reduced](en390r.json) |
| Kiswahili | [Normal](sw1440n.json) · [Reduced](sw1440r.json) | [Normal](sw390n.json) · [Reduced](sw390r.json) |
