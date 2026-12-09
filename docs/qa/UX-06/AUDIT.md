# UX-06: Round 2 (fixes F2, F3, F5-F9 and re-rating)

Jojo, Design Critic · 2026-12-10 · main `969f652` + fixes (commits `029a208`, `669054c`, `657e01d`, `4a0a5e1`). Production build, signed out.
Same 270-case capture as round 1 (`docs/qa/UX-05/capture.mjs`, EN/SW, 7 widths). Data: `ratings.json`.

## Gates
`npm run lint` clean · `npx tsc --noEmit -p .` exit 0 · `npx vitest run` 646/646 · `npm run build` OK · `git diff --check` clean.
(Lint first showed 23 errors from my own git-ignored UX-01d fixture bundle. I deleted that generated folder; no source was involved.)

## Ratings: round 1 → round 2 (Overall, 1-10)
| Page | R1 | R2 | Why |
|---|---|---|---|
| Home | 8 | 9 | heading scale unified, hotspots 44 px, search fixed at 1024 |
| Shop | 8 | 9 | full product names, tab fade, search fixed |
| Product | 8 | 8 | unchanged |
| Cart | 8 | 9 | SW delivery note tidy |
| Checkout | 8 | 8 | unchanged |
| Track order | 8 | 8 | unchanged |
| Contact / footer | 7 | 7 | footer links 44 px; placeholder remains (F4) |
| Language gate | 9 | 9 | unchanged |
| 404 | 3 | 8 | UI-16 branded page (`img/7-after-404-390.jpg`; viewed at 390, automated checks at all widths) |
| Admin sign-in | 9 | 9 | unchanged |
| **Site** | **8** | **8.5** | |

## Fixes, before / after
- **F2 header search** (`src/views/showroom.css`): at 1024-1199 the field is `clamp(170px,18vw,210px)` with `min-width:150px`. Measured 184 / 198 / 210 px at 1024 / 1100 / 1199, placeholder fits in EN and SW (was about 60 px of text, "Search pr"). `img/3-before-header-1024.jpg` → `img/4-after-header-1024.jpg`.
- **F3 product names** (`ProductCard.tsx`): `line-clamp-3 sm:line-clamp-2`. Phone names now read "Multipurpose Detergent Lemon Fresh", max 3 lines, and cards stay aligned in their row. `img/1-before-shop-390.jpg` → `img/2-after-shop-390-3line-titles-tab-fade.jpg`.
- **F5 hero hotspots**: `.showroom-stand-product::after` gives an invisible hit area of at least 44×44. Measured 44 px wide at 360 and 390 on the two narrow cut-outs; the look is unchanged.
- **F6 footer links**: phone `min-height` 42 → 44 px. Short-target flags fell from 586 to 86, and the rest are narrow words that are 44 px tall.
- **F7 filter tabs** (`FilterTabs.css`): a scroll-driven edge fade appears only on the side with hidden tabs (the right edge in `img/2-…`). CSS only, no script. Browsers without scroll timelines simply show no fade.
- **F8 heading scale**: three steps, display (closing, 43-68 px) > section (34-48 px) > compact (28-38 px, Surfex and proof). Home h2 sizes at 390 went from 4 distinct values to 3; at 1440 from 4 to 3 (36 and 42 became 37.4).
- **F9 SW cart row** (`CartView.tsx`, minimal): the delivery note wraps under its label below 400 px (`img/5-before-cart-sw-390.jpg` → `img/6-after-cart-sw-390.jpg`).

## Regression check
0 overflow, 0 clipped text, 0 distortion, 0 page or hydration errors, 0 missing focus rings in 270 cases. 0 new overlap or clipping flags compared with round 1, including at 360, 1024 and 1280. The hotspot flags (10) are unchanged only because the 44 px area is a pseudo-element the generic check doesn't measure; `verify.mjs` confirms it.

## New findings (round 2)
- **N1 (P3):** 86 footer-link flags remain because short words such as "Jikoni" are under 44 px wide (height is 44). Add `padding-inline: 6px` to `.showroom-footer li a` if width counts.
- **N2 (P3):** the 3-line titles make phone product cards about 20 px taller than a 2-line name would. Acceptable; revisit only if the density feels low.
- **Not re-measured:** the checkout page beyond its first screen, and motion.

## Handed to Frontend / Owner
- **F10:** the cart drawer stops 15 px short of the screen edge with desktop scrollbars (`SlideOver.tsx`, `.slide-over` in `globals.css`).
- **F4:** the Contact page placeholder needs the Owner's real details.
- I did not touch Header, SlideOver, CartDrawer, LanguageGate, ShopView, CheckoutView, loaders or error pages. No markup change was needed in Header or FilterTabs. The only markup edits are the two class lists in `ProductCard.tsx` and `CartView.tsx`; tell Frontend if either conflicts with their in-flight work.

## UX-06b: product-card contrast (from AP-06)
- ProductCard.tsx: currency text slate-400 (2.63:1) and pack-size pill slate-500 on slate-100 (4.34:1) are now slate-600; the price stays the largest and darkest element. Description and sold-out pill (slate-500 on white, 4.76:1) already pass.
- axe colour-contrast on shop, product and home at 390 and 1440 in EN and SW (production build): 0 nodes in 12 of 12 runs, 0 inside cards (xe-card.mjs, xe-card.json; AP-06's own udit.mjs is hard-wired to port 3016 and writes into AP-06, so I did not run it).
- Gates: lint, tsc, vitest, build and git diff --check all pass. Evidence: img/8-after-card-contrast.jpg (6 KB). Server stopped, port 3017 free.
