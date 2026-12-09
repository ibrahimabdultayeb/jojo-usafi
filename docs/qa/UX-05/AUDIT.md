# UX-05: Storefront visual and responsive audit (round 1)

Jojo, Design Critic · 2026-12-10 · main `dbebb94`, production build, signed out, development catalogue.
Judged against `brain/DESIGN.md`. Same ratings in `ratings.json` for round-2 diffing. Images in `img/`.

## How it was audited
- **Script:** `capture.mjs`, 270 automated loads. Pages: home, shop (sort, search, no-match, 6 categories), product, cart (empty, filled, drawer), checkout, track order, contact/footer, 404, language gate, admin sign-in. Run in EN and SW at 360, 390, 768, 1024, 1280, 1440 and 1920 px.
- **Automated checks:** sideways overflow, clipped text, text over images, image distortion, tap targets under 44 px (phones), sticky coverage, focus ring on the first Tab stops, hydration errors.
- **Eyes-on pass:** about 25 screenshots. Checkout was viewed to its first screen only and was not submitted.
- **Not testable:** the offer-price product page. No product in the 25 probed has an offer price.

## Automated result: very clean
0 overflow, 0 clipped text, 0 distorted images, 0 text-over-image, 0 page or hydration errors, 0 missing focus rings. The only recurring flags are footer links at 42 px and the tiny hero hotspots (P3).

## Ratings (1-10, Overall is a judgement)
| Page | Layout | Type | Spacing | DESIGN.md | Responsive | Polish | Overall |
|---|---|---|---|---|---|---|---|
| Home | 9 | 8 | 8 | 9 | 9 | 8 | **8** |
| Shop (filters, sort, search, categories) | 8 | 8 | 8 | 8 | 8 | 7 | **8** |
| Product | 8 | 8 | 8 | 8 | 9 | 8 | **8** |
| Cart (empty, filled, drawer) | 8 | 8 | 8 | 8 | 9 | 8 | **8** |
| Checkout (not submitted) | 8 | 8 | 8 | 8 | 9 | 8 | **8** |
| Track order | 8 | 8 | 8 | 8 | 9 | 8 | **8** |
| Contact / footer pages | 7 | 8 | 7 | 7 | 8 | 6 | **7** |
| Language gate and switcher | 9 | 9 | 9 | 9 | 9 | 9 | **9** |
| 404 | 3 | 3 | 3 | 2 | 4 | 2 | **3** |
| Admin sign-in | 9 | 9 | 9 | 9 | 9 | 9 | **9** |
| **Whole site** | | | | | | | **8** |

## Findings
**P1: broken or ugly at a common width**
- **F1. 404 is the bare framework page** (black text on white, no header, footer or way back; `img/02-404-390.jpg`). All widths and both languages. → UI-16.

**P2: clearly rough**
- **F2. Header search is squeezed to "Search pr" at 1024** (EN and SW; `img/04-home-1024-header-search.jpg`, `img/03-contact-1024-header-search.jpg`). The nav takes the space, so the field is about 60 px wide. Likely the `.showroom-header-search` rule in `src/views/showroom.css`, around the 900-1199 media block. Fix: from 900 to 1199 px collapse search to an icon button that expands on tap, or hide the "Track Order" and "Contact" text under 1100 px; keep the field at least 140 px wide.
- **F3. Product names are cut with "…" on every phone card** (360-430, EN and SW; `img/05-shop-390-title-clip-tabs.jpg`, "Multipurpose Detergent Lem…"). The distinguishing scent word is lost. Cause: `line-clamp-2` on the h3 in `src/components/product/ProductCard.tsx`. Same as UX-01 DEF-5. Fix: `line-clamp-3` below 640 px (or no clamp) and let card height follow.
- **F4. Contact page shows "Contact details coming soon"** (all widths; `img/03-contact-1024-header-search.jpg`). A launch-visible placeholder. Not a CSS issue: Content must supply details or the section should be hidden until it has them.
- **F5. Hero "View product" hotspots are 25-37 px wide** (home, 360-390, EN and SW). The little arrow chips on the cut-outs are the only target, below 44 px. `.showroom-stand-product` in `src/views/showroom.css`. Fix: pad the hit area to 44×44 with an invisible ::after.

**P3: polish**
- **F6. Footer links are 42 px tall** (phones, both languages). Add `min-height:44px` (`.showroom-footer ul a`, `src/views/showroom.css`).
- **F7. Filter tab strip is cut at the right edge with no scroll hint** (shop, 360-430). The last visible tab ends mid-word. Add an edge fade, as for the logo strip (`src/components/ui/FilterTabs.css`).
- **F8. Heading sizes vary by section** (home, 390: h2 at 28, 30, 34 and 43 px; 1440: 36, 42, 48 and 68). Pick a three-step scale in `src/views/showroom.css` (`.showroom-section-heading h2` and the section-specific rules).
- **F9. Cart summary row** "Usafirishaji | Itahesabiwa unapokamilisha agizo" (SW, 390) sits tight and right-aligned, with the grey text smaller than its neighbours (`img/09-cart-filled-sw-390.jpg`). Let the right text wrap under the label below 400 px.
- **F10. Drawer panel stops 15 px short of the screen edge** with desktop scrollbars (UX-01 DEF-6, unchanged; `src/components/ui/SlideOver.tsx` and `.slide-over` in `src/app/globals.css`).
- **Loader or error pages:** none captured here; hand-offs → UI-15 (loaders) and → UI-16 (404, error).

## What is good
Hero composition and cut-out alignment hold from 360 to 1920 with the content centred (`img/11-home-1920.jpg`). The language gate (`img/01-language-gate-390.jpg`), track order (`img/10-track-order-sw-390.jpg`), and admin sign-in (`img/12-admin-signin-390.jpg`) are polished. SW layouts hold at every width, and the sort control and tile fixes from UI-09 and UI-13 passed.

## Limits
Local production build in Chromium, signed out. Motion smoothness was not measured; transitions were not seen frame by frame. Focus rings were checked on the first four Tab stops at 360 and 1280 only.
