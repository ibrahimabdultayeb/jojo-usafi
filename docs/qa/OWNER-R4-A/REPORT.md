# Shop by need · OWNER-R4-A

Four updated pairs and the unchanged Washroom group. The ten transparent WebPs keep the existing paths, 1440 × 847 and 720 × 424 dimensions. The largest is 143,822 bytes. No layout, palette, button, copy or animation changes.

![Five groups on the local build, desktop and phone](contact.jpg)

## Photographs and placement

Each comparison shows the original above the revision. Desktop is on the left and phone on the right.

| Slide | Front left | Rear right | Overlap on 1440 px master |
| --- | --- | --- | ---: |
| [Laundry](laundry-comparison.jpg) | Ozone 1.5 L | Tashu Ocean Paradise 5 L | 107 / 278 px · **38.5%** |
| [Kitchen](kitchen-comparison.jpg) | Chap Chap Orange Fresh 750 ml | Chap Chap Orange Fresh 5 L | 91 / 184 px · **49.5%** |
| [Washroom](washroom-comparison.jpg) | Quack 750 ml | Zero Stain 1 L | 0% · unchanged |
| [Housekeeping](housekeeping-comparison.jpg) | Flax Lavender 1 L | Multix Blue Fresh 5 L | 95 / 247 px · **38.5%** |
| [Personal care](personal-comparison.jpg) | Softi Rose 500 ml | Bubbles Bubblegum Punch 5 L | 78 / 197 px · **39.6%** |

The real Orange Fresh 750 ml photo was available as EP02-C06. Both Kitchen labels now show the same scent. The Bubbles catalogue name is Bubblegum and its label reads Bubblegum Punch. All four rear cans use the current 2048 px Image Studio detail photos with the matching registered body and cap masks. The brand names, closures and handles remain visible. No generated artwork or label changes.

## Overlap and light

Measured before flattening the layers. The numerator is the widest shared horizontal run of the two pack silhouettes at 50% opacity, excluding shadows. The denominator is the front pack’s full visible width at the same threshold. The 720 px version uses the same composition. Flax went from 568 to 522 px tall, **8.1% smaller**. Each source was scaled uniformly. The scale uses the previous set’s visual estimates. Manufacturer measurements were unavailable.

The group centres stay near x=1022. The front bases sit at y=786 and the rear bases at y=772. Each pack has its own soft floor contact. A narrow shadow and a broader feathered shadow follow the front silhouette down and right onto the rear pack only, keeping the upper-left light direction consistent. The original Washroom pair already uses matching floor shadows and has no overlap. Both Washroom files are byte-identical to the originals.

[Inspect the 2× shadow and edge crops](edges-2x.png). The rows follow the table order, first navy then mid blue for each slide. Columns show the front closure, upper overlap, rear handle or shoulder, lower overlap and the two bases. The Washroom overlap columns show the gap instead.

## Browser comparisons

English Chromium screenshots from local production builds of `18e794d` and `d63f9c3` on port 3002 with local Docker data. These captures use the background in this branch. The parallel background and button work is outside this comparison.

| Slide | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| laundry | [Before](before-1440-laundry.jpg) · [After](after-1440-laundry.jpg) | [Before](before-390-laundry.jpg) · [After](after-390-laundry.jpg) |
| kitchen | [Before](before-1440-kitchen.jpg) · [After](after-1440-kitchen.jpg) | [Before](before-390-kitchen.jpg) · [After](after-390-kitchen.jpg) |
| washroom | [Before](before-1440-washroom.jpg) · [After](after-1440-washroom.jpg) | [Before](before-390-washroom.jpg) · [After](after-390-washroom.jpg) |
| housekeeping | [Before](before-1440-housekeeping.jpg) · [After](after-1440-housekeeping.jpg) | [Before](before-390-housekeeping.jpg) · [After](after-390-housekeeping.jpg) |
| personal | [Before](before-1440-personal.jpg) · [After](after-1440-personal.jpg) | [Before](before-390-personal.jpg) · [After](after-390-personal.jpg) |

## Sources and hashes

[Full inventory](inventory.json) includes both sizes of all five original groups and the revised placement data. Image Studio paths start at `C:/Users/ADMIN/Jojo-Usafi/image-studio/`. The two Washroom exports are reused directly from the merged baseline. Their original source photographs are listed in the [round 3 inventory](../OWNER-R3-A/inventory.json).

| Source | SHA-256 |
| --- | --- |
| `18e794d/public/showroom/needs/washroom.webp` | `8121e5f4ee4b0b552f2ab9201663ec1834067ea885b216eca61bf91686a09ad3` |
| `18e794d/public/showroom/needs/washroom-720.webp` | `d623dc9c80911f435bcb5d195ec74fbb8d7b9fff2cce95a99c9a0a99dc6f7b6a` |
| `Image Studio/masters/multix-reference-v5/body-plastic-mask.png` | `757bb3d748152bf455596529f1e8285e1c5e829f87db35ce8ad9c28888076cce` |
| `Image Studio/masters/multix-reference-v5/cap-mask.png` | `b037ac327ea1534588f8c58e7af7151723a59dd7dd85cad1adb422e058946c49` |
| `Image Studio/5l-lime-and-lotion/detail/EP06-C02.webp` | `ccff11c645cd27c7f25436c2433718d16b1ca952f197f7e362e0a4bedf92343a` |
| `public/showroom/ozone-15l.webp` | `88a3840a1816d87ea3f767648c52ab032c33fa7f65045265a549920e0fb294c6` |
| `Image Studio/5l-lime-and-lotion/detail/EP02-C02.webp` | `45af8fa2a425446455630dd2875aec967251635748e03c3073e8417522a90935` |
| `Image Studio/catalogue-v3/retail/1600/EP02-C06.webp` | `adaf73bacd8d8aba6bed4c96ec8a77b6f4d2d100ac4ae5d87de59ae8b9b93722` |
| `Image Studio/5l-lime-and-lotion/detail/EP01-D02.webp` | `8f9fe83ff35f7456d7b5404b1c4283991039e353c135d322aee163491c2ab689` |
| `Image Studio/catalogue-v3/retail-recovered/2048/EP03-A04.webp` | `0330eea2774755f105fdeabb4863a49972f106af5109b53dbafc00f3e98075f7` |
| `Image Studio/5l-lime-and-lotion/detail/EP10-A02.webp` | `a4b1fbcced155cc269f7833d15c8556ef399dc984e582b1abcee1815739e5b4f` |
| `Image Studio/catalogue-v3/retail/1600/EP09-C07.webp` | `9f94516c026b6e34e6ebc77b52856f05fc27d16dd9e18a62a4986e5b0f5b5c9c` |

| WebP | Bytes | SHA-256 |
| --- | ---: | --- |
| `washroom.webp` | 126828 | `8121e5f4ee4b0b552f2ab9201663ec1834067ea885b216eca61bf91686a09ad3` |
| `washroom-720.webp` | 45386 | `d623dc9c80911f435bcb5d195ec74fbb8d7b9fff2cce95a99c9a0a99dc6f7b6a` |
| `laundry.webp` | 140022 | `be61dfc10cbfaecd976f7254ca546f9ee1369e2f58000c5a2466ae6fad57f43f` |
| `laundry-720.webp` | 50030 | `5a2e7f36e71c01d2e08618f0e5088b6311d527a9ab09189cbdbcf4a8b6e21366` |
| `kitchen.webp` | 136078 | `2b616c0374344744e11543de3ce17a299e7f6cc6fe0888a55635abfab6864128` |
| `kitchen-720.webp` | 53148 | `b6535820afb017893b760a4ae573056987d232309797ddbc7ca4147df0b9f62e` |
| `housekeeping.webp` | 143822 | `6d2af36f772746aebe57778097a133251fb17ab770f9de046e25816e937cd6ef` |
| `housekeeping-720.webp` | 53668 | `ab15ccc2905e6e94ee9a7ff9d6e724cc4c5d4d14a951016ccb113379ca99f64a` |
| `personal.webp` | 101772 | `6862ce2bc888cd5fa8dcca83b57bea67da3e74dc792a2dd2ba6f87a12f8881e3` |
| `personal-720.webp` | 39256 | `b815dfb9237e1f7af42363a8aec64f7ea74ee8b8c55ac8d394b9313c6a6143d9` |

## Verification

All ten WebPs passed a fresh decode, dimensions, alpha, clear left margin, file size and SHA-256 checks. The local server returned the exact saved bytes. A second clean browser run reloaded all five slides at both sizes. The largest mean absolute difference in the product regions was 0.000 on a 0–255 colour scale. Both runs checked the active category, image filename, successful decode and page width.

| Final check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npx eslint src --quiet` | PASS |
| `npm test --silent` | PASS · 101 files, 1,026 tests |
| `npm run build` | PASS · Next.js production build |

Vitest emitted a configuration compatibility warning for a future Vite default. No reset, deployment or push.
