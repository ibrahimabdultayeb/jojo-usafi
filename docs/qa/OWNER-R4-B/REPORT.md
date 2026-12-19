# Shop By Need · Product colours and linework

Each category keeps its navy-to-blue gradient. A product colour now connects the category name, eyebrow line, button, active bar, glow and artwork. The brand names use a lighter tint. The eyebrow and count sit with the title instead of floating at the top of the viewport.

## Before and after

These are local Next.js builds of the merged baseline `6496356` and the polish pass `0af809d`. Each strip joins five full-size browser captures. Both builds use the same files from `public/showroom/needs`. The separate product recomposition was still in progress. The palette anticipates Ocean Paradise, Orange Fresh, Quack and Zero Stain, Blue Fresh and Flax, and Rose and Bubblegum. The images below show the checked-in packs.

### English · 1440 × 900

[Before](before-en.jpg)

![English baseline](before-en.jpg)

[After](after-en.jpg)

![English updated slides](after-en.jpg)

### Kiswahili · 390 × 844

[Before](before-sw.jpg)

![Kiswahili baseline](before-sw.jpg)

[After](after-sw.jpg)

![Kiswahili updated slides](after-sw.jpg)

## Motifs and palette

The five SVG drawings use a common line weight, soft edge mask and 32% opacity. They travel with the product layer on a slide change. There is no looping animation or additional scroll listener. The circle arrows remain still to keep navigation predictable.

| Slide | Motif | Navy → blue | Accent | Brand tint | Full size |
| --- | --- | --- | --- | --- | --- |
| Laundry | Fabric waves | #0A1B3D → #224F92 | #7AEAFF | #C4F5FF | [EN](en-1.jpg) · [SW](sw-1.jpg) |
| Kitchen | Citrus wheels and droplets | #0C2147 → #25579E | #FFCA85 | #FFE1BD | [EN](en-2.jpg) · [SW](sw-2.jpg) |
| Washroom | Glazed tile grid | #0F2752 → #2B5FAE | #FFE488 | #FFF1B9 | [EN](en-3.jpg) · [SW](sw-3.jpg) |
| Housekeeping | Sweep arcs and glints | #0E244D → #2959A5 | #E0CFFF | #E9DFFF | [EN](en-4.jpg) · [SW](sw-4.jpg) |
| Handwash & Hygiene | Soap bubbles | #0B1F44 → #245296 | #FFBADA | #FFDAEC | [EN](en-5.jpg) · [SW](sw-5.jpg) |

### WCAG contrast

Ratios use sRGB relative luminance. For settled text, the brighter gradient endpoint gives a conservative lower bound. White covers the title and eyebrow. The accent is used on the category label. Button text is #0A1B3D on the accent, switching to the brand tint underneath on hover or keyboard focus.

| Slide | White | Count #E8EEF6 | Category | Brand | Button | Hover / focus |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Laundry | 8.07:1 | 6.92:1 | 5.78:1 | 6.86:1 | 12.16:1 | 14.43:1 |
| Kitchen | 7.15:1 | 6.13:1 | 4.78:1 | 5.71:1 | 11.35:1 | 13.55:1 |
| Washroom | 6.27:1 | 5.37:1 | 4.99:1 | 5.53:1 | 13.50:1 | 14.98:1 |
| Housekeeping | 6.85:1 | 5.87:1 | 4.74:1 | 5.37:1 | 11.75:1 | 13.31:1 |
| Handwash & Hygiene | 7.71:1 | 6.61:1 | 4.88:1 | 6.06:1 | 10.74:1 | 13.33:1 |

All text pairs exceed 4.5:1. Active bars match the category contrast. Inactive #BCD7F6 bars reach at least 4.23:1. The enabled circle icons reach at least 6.27:1 against the gradient and 16.98:1 on hover.

## Arrow and slide motion

The CTA uses the shared ArrowSwap with horizontal travel. The original diagonal variant remains the default. Each strip samples the real CSS animation at 55, 160 and 272 ms using the browser animation API.

**Pointer enters**

![Arrow moving right on entry](arrow-enter.png)

**Pointer leaves**

![Arrow moving right on exit](arrow-leave.png)

Entry and exit both advanced right by 1.27, 10.79 and 22.04 SVG units, with zero vertical travel. Each ran for 340 ms. Shift+Tab onto the link triggered the same entry animation. Reduced motion disabled it.

| Slide change | Reduced motion |
| --- | --- |
| [Desktop mid-transition](mid-en.jpg) | [Desktop static](reduced-en.jpg) |
| [Phone mid-transition](mid-sw.jpg) | [Phone static](reduced-sw.jpg) |

## Verification and limitations

Local Chromium on port 3003 checked all five categories in English at 1440 × 900 and Kiswahili at 390 × 844, with normal and reduced motion. The 20 final states matched the baseline for header, pin and controls. The 500 ms background fade, 640 ms product travel and 340 ms fade are unchanged. The scroll mapping and event handlers have no diff.

- Checked all four category switches at each requested size with intermediate opacity readings. Reduced motion removed pinning and switched by indicator. Verified keyboard focus, button colour, category label, motif tint and selected bar. There were no page errors, console errors or horizontal overflow.
- The first visual review caught a global 19px icon rule constraining the artwork. The final check confirms the motif width is 112% of the product square. On the phone, the closest CTA still finished 18px above the motif box.
- An extra normal-motion check covered all five categories at 430 × 932, 768 × 1024 and 1024 × 768 in SW, and 1920 × 1080 and 3440 × 1440 in EN. It sampled transitions before finishing them programmatically to check layout.
- Implementation files are `Showroom.tsx`, `NeedCarousel.tsx`, `NeedMotif.tsx`, `need-carousel.css`, `ArrowSwap.tsx` and `ArrowSwap.module.css`. The existing homepage test harness loads the motif in `home-sections.test.ts`.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | 851 keys in sync |
| `npm test --silent` | 1,026 tests passed in 101 files |
| `npm run build` | Passed using the repository catalogue snapshot through a local read-only HTTP fixture |

The fixture omits catalogue image metadata, which produced product SEO warnings during the build. The showcase uses its own local WebP files. No external data service, shared database, credentials, push or deployment was used. The local servers were stopped by PID. Recheck the product silhouettes and tints once the parallel artwork update is merged.
