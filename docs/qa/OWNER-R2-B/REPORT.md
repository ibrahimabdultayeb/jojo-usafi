# Shop By Need · Owner R2 B

The pinned section fills the space below the sticky header. Each scroll stop pairs one category with its products. The headline and product move independently. On portrait devices the picture sits below the call to action. Reduced motion keeps the arrows and bars and removes pinning and transitions.

## Built storefront

![English storefront at 1440×900](storefront-1440.jpg)

[Kiswahili storefront at 390×844](storefront-390.jpg)

A clean Next.js build in a temporary project subfolder used the checked-in catalogue snapshot through a local read-only fixture. Both routes rendered five categories. The hero hash target lined up below the actual 60px and 78px headers to within half a pixel. No horizontal overflow or browser errors appeared. The fixture omitted catalogue photo records, so the build logged missing-image SEO warnings. The showcase uses the real transparent artwork.

## Before and after

The comparisons use the actual ShopByNeed component, product artwork, fonts and showroom styles in local Chromium. The header is a height-matched fixture. The baseline uses the source from live revision `43f5f96` verified by Git, without visiting production. The test catalogue enables Kitchen. Links and images use native elements in this isolated rendering.

| Desktop · EN | Phone · SW |
| --- | --- |
| ![Before on desktop](before.jpg) | ![Before on phone](before-phone.jpg) |
| ![Laundry after](after.jpg) | ![Kitchen after](after-phone.jpg) |

[Kitchen](kitchen.jpg) · [Washroom](washroom.jpg) · [Housekeeping](housekeeping.jpg) · [Personal Care](personal.jpg) · [Tablet with reduced motion](tablet-reduced.jpg)

[Desktop transition](mid-1440.jpg) · [Phone transition](mid-390.jpg)

The eyebrow and count stay visible. The longer section introduction remains available to screen readers. The image alignment uses the measured product centre at about 71% of each transparent canvas. No asset was replaced.

## Palette and contrast

WCAG relative luminance ratios for settled slides, using the brighter gradient endpoint as a conservative bound for the copy. The halo is confined to the product area. The green line is decorative.

| Category | Gradient | White title | #E8EEF6 supporting text | #BCD7F6 bars |
| --- | --- | ---: | ---: | ---: |
| Laundry | #0A1B3D → #204D88 | 8.47 | 7.26 | 5.72 |
| Kitchen | #074361 → #086681 | 6.51 | 5.57 | 4.40 |
| Washroom | #163B81 → #2B5FAE | 6.27 | 5.37 | 4.23 |
| Housekeeping | #073849 → #096966 | 6.51 | 5.58 | 4.40 |
| Personal Care | #191E50 → #404F93 | 7.62 | 6.52 | 5.15 |

CTA text in #0A1B3D against white measures 16.98:1 and on hover against #E8EEF6 measures 14.54:1. All settled text exceeds 4.5:1 and enabled control graphics exceed 3:1.

## Browser checks and fresh load

Playwright Chromium on 127.0.0.1 port 3003. Each pass covered EN and SW, normal and reduced motion, and all five categories at 390×844, 430×932, 768×1024, 1024×768, 1440×800, 1440×900, 1920×1080 and 3440×1440.

- First pass on `b8e6d20` and fresh navigation pass on `98de730` each covered 32 configurations and 160 slide states. All passed with no page or console errors. Verified header clearance, viewport fill, desktop split or portrait stack, visible product bounds, controls, horizontal overflow and release below the last stop.
- Normal motion sampled computed opacity and transform on both products during the first switch. The first pass let transitions finish naturally. The repeat sampled a real intermediate frame before finishing animations programmatically for layout checks.
- Reduced motion switched with bars without pinning. Checked Left/Right keys, selected group names and live region text. Separate 390 and 1440 checks followed the hash, clicked Next, jumped to card four and clicked Previous, verifying the scroll positions and labels. No audio screen reader test.
- The repeat added a mobile dock marker to check clearance above the 81px cart bar and reserved room on the right for WhatsApp. These were local geometry checks.

## Project checks and limitations

Only `src/components/home/NeedCarousel.tsx` and `src/components/home/need-carousel.css` changed in the application. Category order, Kitchen availability, toggle, translations, hero anchor and neighbouring components retain their existing logic.

At `98de730` the following checks passed locally.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Exit 0 |
| `npx eslint src --quiet` | Exit 0 |
| `npm run i18n:check` | 857 keys in sync |
| `npm test --silent` | 1,023 tests in 100 files passed |
| `npm run build` | Exit 0 with local HTTP fixtures |

The initial build without an available data endpoint failed during checkout prerendering. The passing build used a temporary loopback REST fixture with empty delivery zones and no hosted credentials. The empty shelf produced the expected Shop All Products fallback in the built EN and SW storefront. The existing Next cache reused the empty catalogue on the first stocked attempt.

No hosted data, shared database, authentication, push or deployment was involved. Before integration, check the combined homepage after the parallel Featured and Surfex changes.
