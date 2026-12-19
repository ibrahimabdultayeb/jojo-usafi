# SF-VERIFY-R3 · Shop by need

**PASS · 40 of 40 slide checks.** All five combined photographs, brand lines and backgrounds passed in English and Kiswahili at 1440 × 900 and 390 × 844, with normal and reduced motion. No storefront changes.

![English desktop and phone contact strip](en-n.jpg)

## Combined build

After merging setup/granular-workspace-2026-12-09, a fresh npm run build completed at 6d21ebe965f7062d21c9167f31c7c467456d3151. Chromium tested the local production server on port 3002 against local Docker Supabase. This after-release check did not visit production.

## Slide checks

Each slide name links to a crop of the rendered desktop image. Clearances are the smallest measured gaps across locales and motion settings. The first value measures desktop text to product horizontally. The second measures the phone button to product vertically. Bounds include shadows above 10/255 alpha.

| Slide | Brand line in both languages | Gradient | Lowest text contrast | Desktop / phone clearance | Result |
| --- | --- | --- | ---: | ---: | --- |
| [Laundry](laundry.jpg) | Ozone · Tashu | #0a1b3d → #224f92 | 10.48∶1 | 201 / 71 px | PASS |
| [Kitchen](kitchen.jpg) | Chap Chap | #0c2147 → #25579e | 9.46∶1 | 141 / 51 px | PASS |
| [Washroom](washroom.jpg) | Quack · Zero Stain | #0f2752 → #2b5fae | 8.44∶1 | 307 / 85 px | PASS |
| [Housekeeping](housekeeping.jpg) | Flax · Multix | #0e244d → #2959a5 | 8.99∶1 | 218 / 71 px | PASS |
| [Personal](personal.jpg) | Softi · Bubbles | #0b1f44 → #245296 | 9.89∶1 | 103 / 71 px | PASS |

All ten served images matched the [approved image hashes](../OWNER-R3-A/inventory.json). The diffuse glow stays behind the groups. No visible white matte, outline or clipping appeared. Both bases have individual contact shadows. Caps, handles and label faces remain unobstructed, including the Softi pump and the openings in both Housekeeping handles. The phone groups clear the text above and controls below.

Gradient endpoint hues span 215.2° to 220.0°. The five backgrounds stay in the same blue family. All settled text passed AA using 4.5∶1 even for large headings. The check compared computed foreground colours against rendered pixels under each text range, including the glow and button background. An initial immediate capture produced spurious 1∶1 samples on phones. The full repeat allowed 250 ms for transparent text to repaint before sampling.

## Motion and browser checks

| Check | Result | Evidence |
| --- | --- | --- |
| Normal motion | PASS | Wheel scrolling selected slides 1–5 in sequence. Intermediate image opacities were sampled. The panel stayed below the 78 px desktop or 60 px phone header and moved up 240 px on the next 240 px of scrolling after slide five. |
| Reduced motion | PASS | Static panel with no pin. All five slides were reachable by controls and the page scrolled freely. |
| Controls | PASS | Hero link, next and previous arrows, and direct bar selection worked using desktop clicks and emulated phone taps. |
| Regression | PASS | Compared with 5617ea6. NeedCarousel and its transition rules are unchanged. Home source changes were limited to the two brand lines and palette, plus a test. |
| Browser health | PASS | No horizontal document overflow, console errors or uncaught page errors across eight runs. |

## Evidence

Each strip has five rows with desktop on the left and phone on the right. The traces include text, measured bounds, contrast, active slide, scroll release and browser errors.

| Language and motion | Contact strip | Desktop trace | Phone trace |
| --- | --- | --- |
| English · normal | [Five slides](en-n.jpg) | [1440](en1440n.json) | [390](en390n.json) |
| English · reduced | [Five slides](en-r.jpg) | [1440](en1440r.json) | [390](en390r.json) |
| Kiswahili · normal | [Five slides](sw-n.jpg) | [1440](sw1440n.json) | [390](sw390n.json) |
| Kiswahili · reduced | [Five slides](sw-r.jpg) | [1440](sw1440r.json) | [390](sw390r.json) |
