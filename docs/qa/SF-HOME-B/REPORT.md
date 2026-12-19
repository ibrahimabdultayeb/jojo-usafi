# Shop by Need · SF-HOME-B

Local production build at 4a09a21 after merging SF-ASSETS, SF-NAV and SF-LABELS from a237080. All five category cards now use the designed transparent product pairs and matching SF-ASSETS colours. The original before frames remain for comparison.

## Owner checks

| Item # | Owner's words | What changed (files) | How verified | First check | Recheck | PASS/FAIL |
|---|---|---|---|---|---|---|
| 24 | “Shop by need: Use a better color scheme for the category cards; they currently use only blue and green.” | Five SF-ASSETS colours, navy text, concentric highlights and clear actions in `src/components/home/need-carousel.css`. Removed superseded need rules from `src/views/showroom.css`. | Computed WCAG relative luminance, inspected screenshots, measured card contents and viewport bounds. | Five colours and loaded product art at all four sizes in EN and SW. | Fresh browser contexts repeated bounds and image checks. | PASS |
| 25 | “Shop by need: Use five cards, one for each category, with its own picture to be designed. As the user scrolls, advance the cards automatically rather than requiring a manual swipe. Use the Tilt transition shown in the React Bits Carousel (reactbits.dev/components/carousel): the outgoing card slides and tilts, and the next card slides in and settles.” | `ShopByNeed` in `Showroom.tsx` uses the needTiles map for both WebP sizes and passes ordered, available categories to `NeedCarousel.tsx`. Added bilingual control and position labels in `showroom-copy.ts`. Added mapping tests and loaded the real component in `src/views/home-sections.test.ts`. | Hero anchor, all five scroll stops, release after the last card, arrows, bars, Left/Right, accessible names, reduced motion and axe. | 16/16 passed. | 16/16 passed on fresh loads. | PASS |

## Palette and contrast

Text is #0a1b3d on each card. Values below use the solid tint, before the lighter circular highlights. White on the navy category action measures 16.98:1. All exceed 4.5:1 for normal text. The native scrollbar and #2b5fae / #e8eef6 colours remain unchanged.

| Category | Background | Contrast |
|---|---|---:|
| Laundry | #D4E8FF | 13.57:1 |
| Kitchen | #FFE7A9 | 13.95:1 |
| Washroom | #E5DCFF | 12.94:1 |
| Housekeeping | #BFEDE2 | 13.28:1 |
| Personal Care | #FFD9DF | 13.13:1 |

On the lightest part of the section background (#163E78), the section label (#9BC2F0) is 5.70:1, body copy (#D6E5FB) is 8.25:1 and white heading and counter text are 10.53:1.

## Browser evidence and recheck

Chromium on loopback port 3003. Each pass used independent pages in English and Kiswahili with normal and reduced motion. All five scroll positions were checked in normal motion. Reduced motion used arrows, a bar and a key with no scroll displacement, sticky positioning or rotation. A named section exposes the active card number and total. Other cards are inert. Keyboard focus has a visible ring.

| Viewport | First EN / SW | Fresh EN / SW | Evidence |
|---|---|---|---|
| 390 × 844 | PASS / PASS | PASS / PASS | [Before](before-390.jpg) · [Tilt](first-390-844-en-full-tilt.jpg) · [Arrow](first-390-844-en-full-arrow.jpg) · [Bar](recheck-390-844-sw-full-bar.jpg) · [Reduced](first-390-844-en-reduce-static.jpg) |
| 768 × 1024 | PASS / PASS | PASS / PASS | [EN](first-768-1024-en-full-keys.jpg) · [SW](recheck-768-1024-sw-full-keys.jpg) |
| 1440 × 800 | PASS / PASS | PASS / PASS | [Before at 1440 × 900](before-1440.jpg) · [Tilt](first-1440-800-en-full-tilt.jpg) · [Arrow](first-1440-800-en-full-arrow.jpg) · [Bar](recheck-1440-800-sw-full-bar.jpg) · [Reduced](first-1440-800-en-reduce-static.jpg) |
| 1440 × 1200 | PASS / PASS | PASS / PASS | [EN](first-1440-1200-en-full-keys.jpg) · [SW](recheck-1440-1200-sw-full-keys.jpg) |

| Evidence | EN mobile | EN desktop | SW mobile | SW desktop |
|---|---|---|---|---|
| Laundry | [EN 390](first-390-844-en-full-1.jpg) | [EN 1440](first-1440-800-en-full-1.jpg) | [SW 390](first-390-844-sw-full-1.jpg) | [SW 1440](first-1440-800-sw-full-1.jpg) |
| Kitchen | [EN 390](first-390-844-en-full-2.jpg) | [EN 1440](first-1440-800-en-full-2.jpg) | [SW 390](first-390-844-sw-full-2.jpg) | [SW 1440](first-1440-800-sw-full-2.jpg) |
| Washroom | [EN 390](first-390-844-en-full-3.jpg) | [EN 1440](first-1440-800-en-full-3.jpg) | [SW 390](first-390-844-sw-full-3.jpg) | [SW 1440](first-1440-800-sw-full-3.jpg) |
| Housekeeping | [EN 390](first-390-844-en-full-4.jpg) | [EN 1440](first-1440-800-en-full-4.jpg) | [SW 390](first-390-844-sw-full-4.jpg) | [SW 1440](first-1440-800-sw-full-4.jpg) |
| Personal Care | [EN 390](first-390-844-en-full-5.jpg) | [EN 1440](first-1440-800-en-full-5.jpg) | [SW 390](first-390-844-sw-full-5.jpg) | [SW 1440](first-1440-800-sw-full-5.jpg) |
| Tilt · Laundry to Kitchen | [EN 390](first-390-844-en-full-tilt.jpg) | [EN 1440](first-1440-800-en-full-tilt.jpg) | [SW 390](first-390-844-sw-full-tilt.jpg) | [SW 1440](first-1440-800-sw-full-tilt.jpg) |
| Tilt · Washroom to Housekeeping | [EN 390](first-390-844-en-full-tilt3.jpg) | [EN 1440](first-1440-800-en-full-tilt3.jpg) | [SW 390](first-390-844-sw-full-tilt3.jpg) | [SW 1440](first-1440-800-sw-full-tilt3.jpg) |
| Previous arrow | [EN 390](first-390-844-en-full-arrow.jpg) | [EN 1440](first-1440-800-en-full-arrow.jpg) | [SW 390](first-390-844-sw-full-arrow.jpg) | [SW 1440](first-1440-800-sw-full-arrow.jpg) |
| Reduced motion | [EN 390](first-390-844-en-reduce-static.jpg) | [EN 1440](first-1440-800-en-reduce-static.jpg) | [SW 390](first-390-844-sw-reduce-static.jpg) | [SW 1440](first-1440-800-sw-reduce-static.jpg) |

The motion adapts [React Bits Carousel](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Components/Carousel/Carousel.tsx) with the upstream [MIT + Commons Clause notice](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md). The 720px card has a 1.7 aspect ratio, 19px corners and 20px spacing. Each change translates by one card plus the gap and rotates about Y up to 90° with 1000px perspective. For the first tilt frames Playwright paused the real CSS transition 210ms in, then resumed it. At 390 the outgoing and incoming translations were −196px and +165px. At 1440 they were −402px and +338px. Measured card widths were 341, 705 and 720px. No horizontal page overflow. Below 680px viewport height the controls work without pinning to keep the section reachable.

## Verification and limits

- All five 1440 × 847 WebPs and all five 720 × 424 WebPs were checked for their dimensions and transparent channel. The picture source selects the smaller files through 767px. Current image URLs, decoded pixels, empty alt attributes, computed colours and localized shop links were checked at the carousel stops. The adjacent card names already identify each category.
- The copy stays in the left 52% of each card. The compositions are offset 5% to the right. Browser measurements compared the text column with the first visible product pixels. The artwork cleared the text at every tested stop. The full keyboard and scroll pass was repeated in a new Chromium process with a new context for every case. Axe reported no violations in the section in 32 completed cases. Physical devices and spoken output from a screen reader were outside this check.
- PASS `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (861 keys), `npm test --silent` (1,021 tests in 100 files) and `npm run build` (224 static pages). The homepage tests include the progress mapping, Kitchen eligibility and section visibility fixtures. Existing admin settings and ordering were preserved. No shared database changes or hosted services.
- The 47 JPEGs include the two original baselines. Each is under 150 KB. The second pass includes [mobile keyboard](recheck-390-844-sw-full-keys.jpg), [desktop keyboard](recheck-1440-800-sw-full-keys.jpg) and [mobile reduced motion](recheck-390-844-sw-reduce-static.jpg).
