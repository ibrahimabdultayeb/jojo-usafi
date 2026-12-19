# SF-ASSETS · Homepage photography

The same Lemon Fresh 5 L now appears on the hero stand and featured shelf. The five product pairs are ready for the carousel. No application code changed.

![Five proposed backgrounds with navy headings](palette.jpg)

## Card exports

Use #0A1B3D text. The proposed colours pair with #2B5FAE. Ratios use WCAG relative luminance for normal text. The headings and backgrounds appear only in this preview.

Files are in **public/showroom/needs/**. Each row gives the stem for the 1440×847 .webp and the 720×424 -720.webp.

| Stem | Background | Contrast | Large bytes | Small bytes |
| --- | --- | ---: | ---: | ---: |
| laundry | #D4E8FF | 13.57:1 | 96774 | 39228 |
| kitchen | #FFE7A9 | 13.95:1 | 123560 | 44450 |
| washroom | #E5DCFF | 12.94:1 | 134444 | 50240 |
| housekeeping | #BFEDE2 | 13.28:1 | 133488 | 46882 |
| personal | #FFD9DF | 13.13:1 | 98158 | 38722 |

The left 48% or more of each canvas is fully transparent. Each pair uses original proportions, staggered bases and two blurred contact shadows. Laundry pairs Ozone and Tashu. Kitchen pairs Multix and Chap Chap. Washroom pairs Quack and Zero Stain. Housekeeping pairs Multix and Flax. Personal care pairs Softi and Bubbles.

## Multix

**public/showroom/multix-5l.webp** · 737×1179 · 726,140 bytes · lossless WebP. The original measured 365×584. The replacement matches the existing hero declaration. FeaturedShelf uses fill. There was no AVIF twin.

The two approved 1254 px files matched byte for byte. The separate 2048 px physical master has different geometry. I used the registered v5 body and cap masks, filled the protected label area with full opacity, kept the grip opening clear, inset the contour one source pixel and smoothed the alpha edge. The RGB image was uniformly resized with no label edits. A faint contact shadow complements the stand styling.

[Dark 2× crops](edge-dark.png) · [Light 2× crops](edge-light.png)

| Viewport | Original | Replacement |
| --- | --- | --- |
| 390 | ![Before](before-390.jpg) | ![After](after-390.jpg) |
| 1440 | ![Before](before-1440.jpg) | ![After](after-1440.jpg) |

## Checks

Merged setup at f1ec636bc8a61c1a24acbdbc3581bab7d8e9e5d7. Multix checkpoint ee00b61. Card checkpoint 0a1757bd302ace33b21a6015fa45359291324a14. First code checks began at ee00b61. The fixture build and repeat checks ran at 0a1757b.

| Check | First | Fresh recheck |
| --- | --- | --- |
| npx tsc --noEmit | PASS | PASS |
| npx eslint src --quiet | PASS | PASS |
| npm test --silent | PASS 1,015 tests | PASS 1,015 tests |
| npm run build | FAIL offline, PASS on fixture retry | PASS with fixture |
| Dimensions, alpha, clear text area, card sizes below 150,000 bytes and AA contrast | PASS | PASS |
| Edge crops, palette and hero comparisons | PASS | PASS, all 18 asset and evidence hashes matched |

The unconnected build failed on delivery areas for /sw/checkout. The isolated build used a local HTTP fixture on port 3002 returning empty arrays for the five public catalogue and delivery reads. No live data or authenticated flows were tested. Do not deploy fixture builds.

Chromium rendered ShowroomHero with compiled storefront CSS, reduced motion, three local product records, simplified links and images, no icons and dashes for prices. The simplified CTA link produced a React warning about the as prop. The Multix box stayed 65×103 at 390 and 193×310 at 1440. The carousel integration remains with its owner.

## Source paths and SHA-256

Image Studio root is C:/Users/ADMIN/Jojo-Usafi/image-studio/. The original showroom file is from the merged base.

- approved/catalogue-5l/EP01-A02/EP01-A02-source-native.png
  `2e3b8d2b92768d140b292edd7a7c60769e0a70c4557f55e02e75487487c648c6`
- approved/EP01-A02/EP01-A02-review-v5-native.png
  `2e3b8d2b92768d140b292edd7a7c60769e0a70c4557f55e02e75487487c648c6`
- masters/multix-reference-v5/body-plastic-mask.png
  `757bb3d748152bf455596529f1e8285e1c5e829f87db35ce8ad9c28888076cce`
- masters/multix-reference-v5/cap-mask.png
  `b037ac327ea1534588f8c58e7af7151723a59dd7dd85cad1adb422e058946c49`
- catalogue-v3/retail/1600/EP10-A05.webp
  `c5df7de8eacadab39bdfb3a5d986bb06650b5df8d445b628c5f59045d8fd418f`
- catalogue-v3/retail/1600/EP14-A04.webp
  `1868e70fb6041751528780b6e052c776f4cc0098fe1c1b2f0b9e59fbb796534c`
- catalogue-v3/retail-recovered/2048/EP03-A04.webp
  `0330eea2774755f105fdeabb4863a49972f106af5109b53dbafc00f3e98075f7`

Repository sources

- public/showroom/ozone-15l.webp
  `88a3840a1816d87ea3f767648c52ab032c33fa7f65045265a549920e0fb294c6`
- public/showroom/tashu-15l.webp
  `ff9b36e702dd4ae2e580d38644f780f1a858e002995829fafc045c46b91ef1e5`
- public/showroom/quack-750ml.webp
  `b56e2f2801c2ed14f30827baa396a0cf9629e64e6d63c9fc0c15a63995c11ba9`
- public/showroom/chap-chap-750ml.webp
  `4b8ea7183e128f37d9dfc73ce6686ea9703d576e0d72b65e9e4bd979d8941389`
- public/showroom/softi-500ml.webp
  `7312c68ec8a76fa77d9bda12b391db6551b314fa343b9e013f1b682b14614cdb`
- Original public/showroom/multix-5l.webp
  `c0014e23f461074513f001c9c0e00443c0e147bbfe0655efc1dcf0ad7b1171af`
