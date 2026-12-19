# Shop by need · OWNER-R3-A

Five pairs now share a floor, a common scale and a soft contact shadow under each bottle. All ten transparent WebPs retain their original names in `public/showroom/needs/`. No storefront code, animation, copy or background changes.

![All five new groups at desktop and phone sizes](contact.jpg)

## The five groups

Each comparison shows the previous slide above the revised one, with desktop on the left and phone on the right. Heights are **working estimates in millimetres**, based on typical pack sizes and the proportions of the actual photographed containers. Manufacturer measurements were unavailable.

| Comparison | Front left · estimated height | Rear right · estimated height | Why these packs |
| --- | --- | --- | --- |
| [Laundry](laundry-comparison.jpg) | Ozone 1.5 L · 279 | Tashu Lavender Dream 5 L · 310 | The lavender can picks up the violet tones in the blue Ozone bottle. The open handle distinguishes it from the smaller laundry pack. |
| [Kitchen](kitchen-comparison.jpg) | Chap Chap Lemon Fresh 750 ml · 247 | Chap Chap Lemon Fresh 5 L · 310 | The shop had the real 600 ml + 150 ml free pack. Both labels are Lemon Fresh. Multix now appears only in Housekeeping within this set. |
| [Washroom](washroom-comparison.jpg) | Quack 750 ml · 278 | Zero Stain 1 L · 243 | The angled nozzle stands above the shorter handled bottle. A 24 px gap separates their bounding boxes. |
| [Housekeeping](housekeeping-comparison.jpg) | Flax Lavender 1 L · 246 | Multix Lemon Fresh 5 L · 310 | The two handles stay visible and the larger can sits just behind Flax. |
| [Handwash & Hygiene](personal-comparison.jpg) | Softi Rose 500 ml · 202 | Bubbles Bubblegum 5 L · 310 | Pale rose and deeper pink share a hue. Both read clearly against the blue background, including the pump. |

## Scale and edges

The 1440 × 847 master uses 2.31 px per estimated millimetre. The common 5 L can is 716 px tall. Each pack was resized uniformly from its full silhouette. The rear and front bases are at y=772 and 786, a 14 px depth offset. Group centres sit at x≈1022, matching the existing 71% image anchor. The shadows have a tight dark centre and a broader falloff to the right to match the hero’s upper-left light.

The approved 5 L photographs use their registered body and cap masks. The small Lemon photo came from local Docker storage because the Image Studio register still lists that SKU as awaiting supplier material. Its white surround was isolated along the bottle outline. The original Ozone and Quack cutouts had pale side fringes. The outer blue wall pixels were blended with adjacent blue plastic while retaining the original alpha. No label was repainted, reconstructed or generated.

[Inspect the 2× edge crops](edges-2x.png). Each slide has a navy row followed by a mid-blue row, in the order above. Columns show the front closure and wall, rear handle or shoulder and wall, then both bases.

**Copy note.** The existing Kitchen brand line still reads Chap Chap · Multix in English and Kiswahili. The revised photograph shows only Chap Chap. The copy remains unchanged in this image-only update.

## Browser comparisons

English Chromium captures from two local production builds on port 3002, using the shared Docker database. The first used `5ba5b6d` and the second used `c593a9c`. The screenshots use the backgrounds on that branch. Any later palette changes by the other worker need a separate visual check.

| Slide | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| laundry | [Before](before-1440-laundry.jpg) · [After](after-1440-laundry.jpg) | [Before](before-390-laundry.jpg) · [After](after-390-laundry.jpg) |
| kitchen | [Before](before-1440-kitchen.jpg) · [After](after-1440-kitchen.jpg) | [Before](before-390-kitchen.jpg) · [After](after-390-kitchen.jpg) |
| washroom | [Before](before-1440-washroom.jpg) · [After](after-1440-washroom.jpg) | [Before](before-390-washroom.jpg) · [After](after-390-washroom.jpg) |
| housekeeping | [Before](before-1440-housekeeping.jpg) · [After](after-1440-housekeeping.jpg) | [Before](before-390-housekeeping.jpg) · [After](after-390-housekeeping.jpg) |
| personal | [Before](before-1440-personal.jpg) · [After](after-1440-personal.jpg) | [Before](before-390-personal.jpg) · [After](after-390-personal.jpg) |

## Source and export inventory

[SHA-256 inventory and exact pack placement](inventory.json). Image Studio paths start at `C:/Users/ADMIN/Jojo-Usafi/image-studio/`. Local Docker paths are relative to the public storage endpoint. The inventory includes all ten original comparison files.

| Source | SHA-256 |
| --- | --- |
| `Image Studio/masters/multix-reference-v5/body-plastic-mask.png` | `757bb3d748152bf455596529f1e8285e1c5e829f87db35ce8ad9c28888076cce` |
| `Image Studio/masters/multix-reference-v5/cap-mask.png` | `b037ac327ea1534588f8c58e7af7151723a59dd7dd85cad1adb422e058946c49` |
| `Image Studio/approved/catalogue-5l/EP06-B02/EP06-B02-master-2048.png` | `091573aafe3b06c30b7dd0a19fe1a6d54a74b67978f24974052a5e908e0804bd` |
| `public/showroom/ozone-15l.webp` | `88a3840a1816d87ea3f767648c52ab032c33fa7f65045265a549920e0fb294c6` |
| `Image Studio/approved/catalogue-5l/EP02-A02/EP02-A02-master-2048.png` | `7c3e136f593a64bae8fca26c6d8edaec7a2b7cfa3383cbe5ff5ec314aac4fe18` |
| `Local Docker product-media/EP02-A06/primary.webp` | `a70ed1fb0ecdeb4b14ca00fab44edbc22be6e630074c38f980c912128710c055` |
| `Image Studio/catalogue-v3/retail/1600/EP14-A04.webp` | `1868e70fb6041751528780b6e052c776f4cc0098fe1c1b2f0b9e59fbb796534c` |
| `public/showroom/quack-750ml.webp` | `b56e2f2801c2ed14f30827baa396a0cf9629e64e6d63c9fc0c15a63995c11ba9` |
| `Image Studio/approved/catalogue-5l/EP01-A02/EP01-A02-source-native.png` | `2e3b8d2b92768d140b292edd7a7c60769e0a70c4557f55e02e75487487c648c6` |
| `Image Studio/catalogue-v3/retail-recovered/2048/EP03-A04.webp` | `0330eea2774755f105fdeabb4863a49972f106af5109b53dbafc00f3e98075f7` |
| `Image Studio/approved/catalogue-5l/EP10-A02/EP10-A02-master-2048.png` | `e8a8bfb747117fd0a804b13ddd954e73be5594713be08e32c3d76a7eb40aa96c` |
| `Image Studio/catalogue-v3/retail/1600/EP09-C07.webp` | `9f94516c026b6e34e6ebc77b52856f05fc27d16dd9e18a62a4986e5b0f5b5c9c` |

| WebP | Bytes | SHA-256 |
| --- | ---: | --- |
| `laundry.webp` | 127802 | `9191e93f1272b61d8facede6d69808d2a27535d099f35f3c500a24974b7df0ef` |
| `laundry-720.webp` | 48628 | `2d35d573c8a9ba406b126d18990fc79f4d9db55d57bff2e8d55d0c53679d85df` |
| `kitchen.webp` | 142646 | `549d688d61ae02ef7ad970d4e696bb66785ed4c0939d24e1bc85cee998208ebc` |
| `kitchen-720.webp` | 55508 | `492696ffbc9cc15ad4233fcce826d637cdf61d1a29bec094bf78a2e7ec793abc` |
| `washroom.webp` | 126828 | `8121e5f4ee4b0b552f2ab9201663ec1834067ea885b216eca61bf91686a09ad3` |
| `washroom-720.webp` | 45386 | `d623dc9c80911f435bcb5d195ec74fbb8d7b9fff2cce95a99c9a0a99dc6f7b6a` |
| `housekeeping.webp` | 135542 | `1d710fd1f251643c30937c58202b21ef27b0e81fbaa09ef2dd028bfb62a4213a` |
| `housekeeping-720.webp` | 58654 | `dba33334d9273d01f80745043ff491d7fa39a9b7103f25c2b613ace418d29216` |
| `personal.webp` | 106172 | `ba3676eab20b7648caf6ce5eafb288475249d91c1edd750d476c01c390866468` |
| `personal-720.webp` | 43780 | `95865bb4626de7c0b5b4395ce8c37fd936c52e3cc5fdb1eab8f024e25b72b018` |

## Verification

All ten WebPs passed a fresh decode, dimensions, alpha, clear left margin, file size and SHA-256 checks. The local server returned the exact saved bytes. A second clean browser run reloaded all five slides at both sizes. The largest mean absolute difference in the product regions was 0.000 on a 0–255 colour scale. Both runs checked the active category, image filename, successful decode and page width.

| Final check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npx eslint src --quiet` | PASS |
| `npm test --silent` | PASS · 101 files, 1,026 tests |
| `npm run build` | PASS · Next.js production build |

An earlier type check overlapped a build and reported missing generated files under .next/types. The standalone rerun and final check passed. Vitest emitted a configuration compatibility warning for a future Vite default. No reset, deployment or push.
