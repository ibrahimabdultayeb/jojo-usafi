# Shop by need · R6 straight packs

All ten packs face forward again. The R5 orange and larger patterns are unchanged. Each comparison shows R5 above R6, desktop on the left and phone on the right.

![Straight packs in the English storefront](contact.jpg)

## Spacing and shadows

| Slide | Front and rear | Front shift from R4 | R5 overlap | R6 overlap |
|---|---|---:|---:|---:|
| [Laundry](laundry-comparison.jpg) | Ozone 1.5 L + Tashu Ocean Paradise 5 L | 18 px left | 32.0% | 89 / 278 = 32.0% |
| [Kitchen](kitchen-comparison.jpg) | Chap Chap Orange Fresh 750 ml + 5 L | 13 px left | 42.2% | 78 / 184 = 42.4% |
| [Washroom](washroom-comparison.jpg) | Quack + Zero Stain | None | 0% | 0%, 30 px clear |
| [Housekeeping](housekeeping-comparison.jpg) | Flax Lavender 1 L + Multix Blue Fresh 5 L | 16 px left | 32.1% | 79 / 247 = 32.0% |
| [Personal](personal-comparison.jpg) | Softi Rose 500 ml + Bubbles Bubblegum 5 L | 13 px left | 32.8% | 65 / 197 = 33.0% |

Overlap is the widest shared row of the two silhouettes at 50% opacity divided by the front pack width on the 1440 px master. Whole pixels account for the small differences from R5.

I used the R4 photos, sizes, rear positions, floor lines, individual contact shadows and soft shadow cast onto each rear pack. Flax stays 522 px tall, down 8.1% from 568 px. No rotation or perspective was applied. Both Washroom files are identical to R4. Comparing the full-size alpha channels against R4 after accounting for each shift found no differences in the separate silhouettes above the shadow area, excluding the shared region.

[2× edge and shadow crops](edges-2x.png) · [Source and output hashes with positions](inventory.json)

## Local verification

**PASS.** English Chromium captures compare fresh local production builds of 945ec4e and 9996722 at 1440×900 and 390×844. The R5 baseline matched the released asset hashes. Full viewport JPEGs accompany the comparisons.

The [desktop](en1440n.json) and [phone](en390n.json) checks confirmed the active slide, image selection, decode, bounds and no horizontal overflow or console errors. The groups clear desktop copy by at least 224 px and phone buttons by at least 80 px. Hiding the 132% desktop and 122% phone patterns changed no opaque pack or text pixels beyond a two-level colour tolerance. No cropping or pattern collisions were visible.

All ten WebPs decoded with transparency at 1440×847 or 720×424. The largest was 146,514 bytes. Fresh HTTP responses matched disk SHA-256 hashes. The product regions matched pixel for pixel across two independent browser runs.

Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm test --silent` (1,026 tests in 101 files) and `npm run build`. Vitest warned about a future Vite loader default. Both port 3002 servers were stopped by PID. Local Docker only. No reset, push or deployment.
