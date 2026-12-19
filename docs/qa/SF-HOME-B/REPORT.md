# Shop by Need · SF-HOME-B

Local storefront production build from f1ec636 plus this branch's Shop by Need changes. Tested on 19 December 2026. The carousel uses the existing product cutouts pending the new artwork.

## Owner checks

| Item # | Owner's words | What changed (files) | How verified | First check | Recheck | PASS/FAIL |
|---|---|---|---|---|---|---|
| 24 | “Shop by need: Use a better color scheme for the category cards; they currently use only blue and green.” | Five category colours, navy text, concentric highlights and clear actions in `src/components/home/need-carousel.css`. Removed superseded need rules from `src/views/showroom.css`. | Computed WCAG relative luminance, inspected screenshots, measured card contents and viewport bounds. | Five colours and loaded product art at all four sizes in EN and SW. | Fresh browser contexts repeated bounds and image checks. | PASS |
| 25 | “Shop by need: Use five cards, one for each category, with its own picture to be designed. As the user scrolls, advance the cards automatically rather than requiring a manual swipe. Use the Tilt transition shown in the React Bits Carousel (reactbits.dev/components/carousel): the outgoing card slides and tilts, and the next card slides in and settles.” | `ShopByNeed` in `Showroom.tsx` passes ordered, available categories to `NeedCarousel.tsx`. Added bilingual control and position labels in `showroom-copy.ts`. Added mapping tests and loaded the real component in `src/views/home-sections.test.ts`. | Hero anchor, all five scroll stops, release after the last card, arrows, bars, Left/Right, accessible names, reduced motion and axe. | 16/16 passed. | 16/16 passed on fresh loads. | PASS with current art |

## Palette and contrast

Text is #0a1b3d on each card. Values below use the solid tint, before the lighter circular highlights. White on the navy category action measures 16.98:1. All exceed 4.5:1 for normal text. The native scrollbar and #2b5fae / #e8eef6 colours remain unchanged.

| Category | Background | Contrast |
|---|---|---:|
| laundry | #badcff | 11.94:1 |
| kitchen | #ffdb8e | 12.75:1 |
| washroom | #d5c6ff | 10.79:1 |
| housekeeping | #9ce7d4 | 11.96:1 |
| personal | #ffbfc7 | 10.94:1 |

## Browser evidence and recheck

Chromium on loopback port 3003. Each pass used independent pages in English and Kiswahili with normal and reduced motion. All five scroll positions were checked in normal motion. Reduced motion used arrows, a bar and a key with no scroll displacement, sticky positioning or rotation. A named section exposes the active card number and total. Other cards are inert. Keyboard focus has a visible ring.

| Viewport | First EN / SW | Fresh EN / SW | Evidence |
|---|---|---|---|
| 390 × 844 | PASS / PASS | PASS / PASS | [Before](before-390.jpg) · [Tilt](first-390-844-en-full-tilt.jpg) · [Arrow](first-390-844-en-full-arrow.jpg) · [Bar](recheck-390-844-sw-full-bar.jpg) · [Reduced](first-390-844-en-reduce-static.jpg) |
| 768 × 1024 | PASS / PASS | PASS / PASS | [EN](first-768-1024-en-full-keys.jpg) · [SW](recheck-768-1024-sw-full-keys.jpg) |
| 1440 × 800 | PASS / PASS | PASS / PASS | [Before at 1440 × 900](before-1440.jpg) · [Tilt](first-1440-800-en-full-tilt.jpg) · [Arrow](first-1440-800-en-full-arrow.jpg) · [Bar](recheck-1440-800-sw-full-bar.jpg) · [Reduced](first-1440-800-en-reduce-static.jpg) |
| 1440 × 1200 | PASS / PASS | PASS / PASS | [EN](first-1440-1200-en-full-keys.jpg) · [SW](recheck-1440-1200-sw-full-keys.jpg) |

| Scroll stop | Mobile | Desktop |
|---|---|---|
| Laundry | [390](first-390-844-en-full-1.jpg) | [1440](first-1440-800-en-full-1.jpg) |
| Kitchen | [390](first-390-844-en-full-2.jpg) | [1440](first-1440-800-en-full-2.jpg) |
| Washroom | [390](first-390-844-en-full-3.jpg) | [1440](first-1440-800-en-full-3.jpg) |
| Housekeeping | [390](first-390-844-en-full-4.jpg) | [1440](first-1440-800-en-full-4.jpg) |
| Personal care | [390](first-390-844-en-full-5.jpg) | [1440](first-1440-800-en-full-5.jpg) |

The motion adapts [React Bits Carousel](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Components/Carousel/Carousel.tsx) with the upstream [MIT + Commons Clause notice](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md). The 720px card has a 1.7 aspect ratio, 19px corners and 20px spacing. Each change translates by one card plus the gap and rotates about Y up to 90° with 1000px perspective. For the first tilt frames Playwright paused the real CSS transition 210ms in, then resumed it. At 390 the outgoing and incoming translations were −196px and +165px. At 1440 they were −402px and +338px. Measured card widths were 341, 705 and 720px. No horizontal page overflow. Axe returned no violations in the section in all 32 completed cases. Below 680px viewport height the controls work without pinning to keep the section reachable.

## Verification and limits

- PASS `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (861 keys), `npm test --silent` (1,017 tests across 99 files), `npm run build` (224 static pages). The first development run identified an empty-catalogue navigation regression and unsupported direct TSX import in Vitest. The final tests use the homepage fixture loader. The empty category section retains a link to the shop.
- PASS homepage fixtures and source review for the existing admin visibility gate, orderCategories and Kitchen eligibility. No shared settings or product changes. No hosted services, migrations, database reset or seed. The first browser pass lost its local server before the last four SW reduced-motion cases, which passed on restarting the same production build.
- The automated checks cover Chromium, DOM accessibility and axe in the section. No physical screen reader or mobile device test. The future images were not available for visual approval. Once delivered, set `useNeedPictures` to true in `Showroom.tsx` to use the needs artwork by theme, including the -720 crop on small screens. Recheck image composition after the switch.
