# SF-HERO · Homepage Product Buttons

## Owner checks

| Item # | Owner's words | What changed | How verified | First check | Recheck | PASS/FAIL |
|---|---|---|---|---|---|---|
| 23 | Hero image: The buttons next to the products should be circular at rest, with the arrows centered. On hover, they should smoothly grow out and show 'View product'. Use the arrow effect from item 15: on hover, the arrow exits toward the top right as another enters from the bottom left; on unhover, repeat the same forward animation. | Showroom.tsx uses the existing ArrowSwap. The product block in showroom.css clips each resting cue to a circle, then reveals View Product or Tazama Bidhaa using clip-path, transform and opacity over 340 ms. | Measured arrow centres, tested product and circle hover, checked both animation names, tabbed into each link, compared product positions and checked the open pill against the heading, images and viewport. Tapped each arrow in no-hover contexts and matched the destination heading. | 24 product checks and 24 taps passed | All 24 repeated and 24 taps confirmed | PASS |
| 23 · Post-merge | Recheck hero buttons at rest and on hover. | Merged setup `22fba50` and kept both ArrowSwap and NeedCarousel in the homepage test fixture. All assertions remain intact. | Fresh Chromium loads at 1440 × 1080 in EN and SW on the local production build. Checked Multix, Ozone and Softi for centred arrows, label reveal, stable product positions and return to rest. | 36px circles, labels hidden | All six showed View Product or Tazama Bidhaa, then returned to circles without horizontal overflow | PASS |
| 11 | Capitalize the first letter of each word in the category titles. | Verified SF-LABELS without changing its text or applying CSS capitalisation. | Opened both drawers and checked the initial letter of every word in every category name. | All six per language | All six confirmed at all four widths | PASS |

## Browser evidence

Chromium ran the local production build with a saved language preference at 390, 768, 1440 and 1920 CSS pixels. Screenshots cover 390 and 1440 in English and Kiswahili. Each menu capture shows the full viewport. Each product capture crops vertically to the hero scene while retaining the viewport width.

- Compare [mobile before](before-en-390-rest.jpg) and [mobile after](after-en-390-rest.jpg), or [desktop before](before-en-1440-rest.jpg) and [desktop after](after-en-1440-rest.jpg).
- Each product has three frames on entry and three on exit. Suffixes `0`, `1` and `2` represent start, midpoint and end. The original cue changed size instantly, so its frames can show the same state. The new sequence samples the browser animations directly.
- [Multix entry midpoint](after-en-390-multix-enter-1.jpg), [Ozone exit midpoint](after-sw-1440-ozone-leave-1.jpg) and [Softi keyboard focus](after-sw-390-softi-focus.jpg) show the different states.
- Item 11 screenshots show the [English menu](after-en-390-11-menu.jpg) and [Kiswahili menu](after-sw-390-11-menu.jpg). All six category labels were read from the rendered links in each language.

All 184 JPEGs passed format, width and size checks. The largest is 121,081 bytes. The rest caps are 30px on phones and 36px at larger sizes. Both arrows and text use dark blue on white.

Run `node docs/qa/SF-HERO/check.mjs after` against the local production server, then run the same command with `recheck` in place of `after`. The second run creates fresh contexts without overwriting the first evidence. The baseline used `before` on the original build. See [recorded browser results](results.txt).

An initial reduced-motion check found the shared 0.01 ms transition duration still started a clip and fade. The hero now opts out of those implicit transitions. The final assertion requires zero animations on the cue and its descendants. It excludes only inherited scrollbar colour changes on the link's shadow and hit-area pseudo-elements.

## Post-merge checks

TypeScript, ESLint on src, translation checks (863 keys), all 1,022 tests across 100 files and the production build passed after merging `22fba50`. The new row records browser assertions. The screenshots and full four-width results above belong to the original implementation.

## Build results and limitations

Source baseline `6e9179f`. Implementation through `366e2a0`. Only the hero product controls changed in the storefront. The homepage test fixture in `src/views/home-sections.test.ts` now loads the shared ArrowSwap source with a CSS module stub. Its original dependency list rejected the new import. No assertions were removed.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Passed |
| `npx eslint src --quiet` | Passed |
| `npm run i18n:check` | Passed, 858 keys |
| `npm test --silent` | Passed, 1,019 tests in 100 files |
| `npm run build` | Passed, 224 pages |

Used the existing local Docker environment helper for the build and production server on port 3001. The server was stopped and port 3001 verified free. No database reset, seed, hosted service, push or deployment. Browser coverage uses Chromium with simulated touch and reduced motion. The link names and focus indicators were checked in the browser. Physical devices and screen-reader software were not tested.
