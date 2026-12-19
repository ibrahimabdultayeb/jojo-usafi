# MOB-PDP — product detail page on phones and tablets

Customer website only. Chromium with touch + mobile emulation (`isMobile`, `hasTouch`), device scale 3 (2 for tablets), local production build (port 3006, local Docker DB untouched, cart only in the browser). Devices: 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, landscape 844×390, tablets 768×1024 and 820×1180, plus the "browser bar visible" case (height −110 px) for every phone width; English and Swahili; products: multi-size (Multix Orange Fresh 750ML), long name (Ozone Ocean Breeze 5LT), sold out, single size. 84 page checks per run (`audit-before.txt`, `audit-after.txt`). Sections owned by other workers (header, footer, the product cards inside "Goes Well With") are excluded from the audit.

## Desktop is unchanged — pixel-diff result

Five products (single size, multi size, sold out, long name, low stock) × 1024, 1280, 1440, 1920 wide, English, full-page PNG, animations frozen, baseline taken on the build before any edit:
**0 differing pixels in all 20 screenshots** (same dimensions too).
The first attempt had a difference (my `lg:static` replaced the frame's `relative`; a leftover `top` also nudged it). The diff caught both and they were fixed with `lg:relative lg:top-auto`; the final run is exactly 0.

## Audit — before (issue list) and ratings

| Part | Issues found (before) | 320–375 | 390–430 | Tablets | Landscape |
|---|---|---|---|---|---|
| Photo + thumbnails | 768/820: photo 720–772 px square, bigger than needed; 844×390 landscape: photo 796 px, taller than the screen (−1 picture, −1 landscape) | 10 | 10 | 9 | 8 |
| Title / brand / badges | brand link 32 px tall (tap) and 12 px; "Best Seller" badge 10 px | 8 | 8 | 8 | 8 |
| Price & Size (price, size buttons) | size price and "Sold Out" 12 px, "Choose A Size" 12 px | 9 | 9 | 9 | 9 |
| Add To Cart row | quantity box only 30 px wide (tap); at 320–375 the label was clipped ("Add To Cart" 117 px in 90–145 px, SW "Weka Kikapuni" clipped on all ≤ 375) (−2) | 6 | 9 | 9 | 9 |
| Breadcrumbs | links 36 px tall | 9 | 9 | 9 | 9 |
| Delivery card, Returns link, dropdowns | none (56 px tap rows) | 10 | 10 | 10 | 10 |
| Related products rail | "View All / Ona Zote" 12 px (the cards themselves belong to the shop worker) | 9 | 9 | 9 | 9 |
| **Page** | | **6** | **8** | **7** | **6** |

No sideways scrolling was found at any size before or after.

## Fixes (all in phone/tablet rules; desktop restored with `lg:` values)

- **Add To Cart row** (`AddToCartControl.tsx`, new `pdp-mobile.css`): below 1024 px the stepper has 48 px buttons and a 54 px typing box; on very narrow phones (< 390 px) and in the narrow tablet/landscape column the row switches to a compact version (slimmer stepper with 44 px buttons and a 44 px box, 14 px label); the cart icon is dropped below 1024 px so "Add To Cart" and "Weka Kikapuni" always fit. Widths use CSS variables whose fallbacks are the desktop values, so the width glide (monotonic, no layout shift) is unchanged — re-checked below. The quantity input is 18 px (≥ 16 px, no iPhone zoom).
- **Layout for tablets and landscape phones** (`ProductView.tsx`): from 640 px the page uses the desktop two-column arrangement (photo left, details right, thumbnails under the photo) instead of one very tall column; the photo is sticky while the details scroll and is capped to the screen height (`max-h: 100svh − 7rem`), so it is never taller than the screen. Below 640 px it stays stacked.
- **Text sizes** below 1024 px: brand eyebrow, badges, "Choose A Size", size prices and "Sold Out" raised to 14 px; the "View All" link on the related rail to 14 px.
- **Tap targets**: brand link 44 px, breadcrumb links 44 × 44 px (CSS scoped to the product page so the shared breadcrumb component and other pages are untouched), quantity box ≥ 44 px.
- **Spacing**: the Price & Size card uses 16 px padding on phones (more room for the row); the brand-to-name gap stays tight.
- **Hero photo** `sizes` hint tuned for the new tablet width (46vw), so phones/tablets download the right size.
- Size switching (cross-fade, centred loader, smooth scroll-up) is unchanged; re-run on a phone viewport: 6/6 switches, 0 frames without a photo or loader, reduced motion and normal motion.

Sticky add-to-cart bar: **not added.** The site already shows a sticky cart summary once something is in the basket, a second fixed bar at the bottom would collide with it (and with the navigation worker's mobile dock), and the Add To Cart row is on the first two screens of every phone. Revisit after the navigation work lands.

## After ratings (same method; evidence in `after-*.jpg`)

| Part | 320–375 | 390–430 | Tablets | Landscape |
|---|---|---|---|---|
| Photo + thumbnails | 10 | 10 | 10 | 9.5 |
| Title / brand / badges | 10 | 10 | 10 | 10 |
| Price & Size | 10 | 10 | 10 | 10 |
| Add To Cart row (EN and SW, add and in-cart) | 10 | 10 | 10 | 10 |
| Breadcrumbs | 10 | 10 | 10 | 10 |
| Delivery card, Returns, dropdowns | 10 | 10 | 10 | 10 |
| Related rail (heading/link) | 10 | 10 | 10 | 10 |
| **Page** | **10** | **10** | **10** | **9.5** |

Landscape 9.5: on an 844×390 screen the photo is intentionally limited to the screen height (278 px), so it is smaller than on a portrait phone; everything else fits and the page scrolls normally. The audit script flags "photo narrow" for tablets/landscape only because the photo is now ~45 % of the width by design (344–370 px, the same arrangement as the laptop).

Automated audit result after the fixes: 84 checks, no sideways scroll, no clipped labels, no inputs under 16 px, no text under 14 px and no tap target under 44 px in the product-page sections; the only remaining flags are the intended "photo narrow" notes above.

## Other checks

- Add-to-cart width glide re-run at 390 / 1024 / 1440, EN and SW: 0 reversals, 0 px shift below, CLS ≤ 0.0009 (at 390 the stepper moves 160 → 169 px and the button 137 → 128 px, a small, smooth change because both ends are similar on a phone).
- Size switching at 390, reduced and normal motion: 0 blank frames, 0 white frames in screen recordings.
- `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check`, `npm test --silent` (1026 passed), `npm run build` — all pass.

## Limits

Emulated touch in Chromium only (no real iPhone/Android, no Safari). Scroll jank on real touch hardware was not measured. Header, menu, footer and the product cards are other workers' areas.
