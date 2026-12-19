# Shop by need · OWNER-R5-A

All five pairs use the R4 photographs. The largest transparent WebP is 148,052 bytes. Only the ten product images changed in the storefront. The parallel pattern changes are outside this comparison.

![English desktop and phone captures](contact.jpg)

## Angles and spacing

Open a slide for R4 above R5, desktop left and phone right. Angles describe the simulated turn as seen by the viewer. The two overlap columns divide the same maximum shared row by each pack’s visible width at 50% alpha, excluding shadows.

| Comparison | Front left | Rear right | Shared pixels | Front R4 → R5 | Rear R5 |
|---|---|---|---:|---:|---:|
| [Laundry](laundry-comparison.jpg) | Ozone 1.5 L right 15° | Tashu Ocean Paradise 5 L left 13° | 86 | 38.5 → 32.0% | 19.3% |
| [Kitchen](kitchen-comparison.jpg) | Chap Chap Orange Fresh 750 ml right 10° | Same scent 5 L right 17° | 76 | 49.5 → 42.2% | 17.4% |
| [Washroom](washroom-comparison.jpg) | Quack 750 ml left 11° | Zero Stain 1 L right 12° | 0 | 0 → 0% | 0% |
| [Housekeeping](housekeeping-comparison.jpg) | Flax Lavender 1 L left 16° | Multix Blue Fresh 5 L straight 0° | 76 | 38.5 → 32.1% | 16.6% |
| [Personal](personal-comparison.jpg) | Softi Rose 500 ml left 10° | Bubbles Bubblegum 5 L left 15° | 64 | 39.6 → 32.8% | 14.5% |

Washroom retains 33 px between visible bounds. R4 height estimates carry over, including Flax at 522 px versus 568 px before R4. The angles are perspective inputs applied to front photos. No unseen label details were generated. A curved projection, shorter far edge, shaded falloff and off-centre highlight suggest depth. The projection anchors near the floor, with separate contact shadows and a soft shadow from the front pack on the rear one.

[Inspect 2× crops](edges-2x.png) in slide order, two backgrounds per pair. The final two columns show floor contact.

## Sources and checksums

[Full source list, SHA-256 hashes, output bytes and geometry](inventory.json). The two masks and ten photo copies in tmp/r5a matched prior R4 and Washroom R3 records. Image Studio stayed untouched. Geometry lists rear first, then front, with positive angles pointing right. Peak measures shared pixels.

## Local verification

Base b34738e, image commit d4df002. English Chromium screenshots at 1440×900 and 390×844 used local builds on port 3002. Full-size before and after JPEGs are beside this report. Browser assertions checked the active slide, decoded filename and page width. The second fresh run matched all ten after product regions pixel for pixel. Fresh disk reads confirmed alpha, margins, 1440×847 and 720×424 dimensions and size limits. All ten HTTP responses matched disk SHA-256.

Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm test --silent` (101 files, 1,026 tests) and `npm run build`. Vitest warned about future Vite configuration compatibility. Local Docker only. No reset, hosted database, deployment or push. Both local servers stopped by PID. Review the groups again when the larger patterns are integrated.
