# UX-01 baseline captures

**Captured:** 2026-12-09, base commit `dd96ea9`, local `npx next dev -p 3005` (APP_ENV=staging,
hosted development Supabase, read-only). **Tool:** Playwright Chromium (desktop build, Windows,
classic 15 px scrollbars), `deviceScaleFactor: 1`, real viewport sizes, **no zoom and no device
emulation**. **Script:** `../capture.mjs` (run with `node docs/qa/UX-01/capture.mjs` while the dev
server is running; `UX01_WIDTHS=390,430` limits the widths).

**Important harness note:** the captures use Playwright's `bypassCSP: true`. Without it, the app's
CSP blocks the `eval` that `next dev` needs and no page hydrates (see `../defects.md` DEF-1 and
`measurements-csp-enforced.json`). The CSP itself was not changed.

**What the script does:** it only issues GET page loads, adds one product to the **browser-local**
cart (localStorage, no server call), focuses and presses Enter/Escape, and moves the mouse. It does
not sign in, submit forms or write to any database.

## Viewports

| Width | Height used | Class |
|---|---|---|
| 390 | 844 | phone |
| 430 | 932 | large phone |
| 768 | 1024 | tablet portrait |
| 1024 | 768 | tablet landscape / small laptop |
| 1440 | 900 | laptop |
| 1920 | 1080 | desktop |
| 3440 | 1440 | ultrawide |

## Files (each exists for every width above: 7 × 7 = 49 images)

**Format (UX-01c):** JPEG quality 72 (mozjpeg), at the original pixel size unless listed
below. They were converted from the original PNG captures, which were never merged; there is
no PNG in this folder or its history. Every image is under 500 KB, and the whole
`docs/qa/UX-01` folder is under 10 MB.

| File pattern | What it shows |
|---|---|
| `home-hero-<w>.jpg` | Home, first viewport only: announcement bar, navbar, blue architectural hero, product cutouts on pedestals. Use it for navbar/hero centring and cutout alignment. |
| `home-<w>.jpg` | Home, full page after scrolling through (scroll-reveal sections visible): hero, brand logo strip, shop-by-need, featured shelf, Surfex video, how-it-works, footer. `home-3440.jpg` is capped (below). |
| `logo-strip-<w>.jpg` | Clip of the brand logo strip at full viewport width. A still image: motion is evidenced only by the time-sampled numbers in `measurements.json` (`logoMotion`). |
| `shop-<w>.jpg` | `/shop`: category chips, sort, the top of the product grid. **Every width is capped to its first 2 screens** (below). |
| `product-<w>.jpg` | `/product/multix-multipurpose-detergent-lemon-fresh-750ml`, full page: gallery, price, size choice, Add to cart, "Goes well with". |
| `cart-drawer-<w>.jpg` | The product page, scrolled 500 px, with the cart drawer opened from the header cart button by keyboard (1 item). The focus ring is on "Close cart". |
| `admin-sign-in-<w>.jpg` | `/admin/sign-in`, signed out, first viewport: the full-viewport sign-in composition. |

### Images capped for size (UX-01c)

These full-page captures were over 500 KB even as JPEG, so they keep their full
width and original pixel scale but only the **first 2 screens of height**
(2 × viewport height, from the top). **No image was scaled**, so every coordinate
cited in `../defects.md` and `../review-ui-01.md` is unchanged.
`product-390.jpg` (DEF-5, y≈1700–1760) and `cart-drawer-390.jpg` (DEF-6) are full size.

| File | Kept (px) | Original (px) |
|---|---|---|
| `home-3440.jpg` | 3440 × 2880 | 3440 × 7261 |
| `shop-390.jpg` | 390 × 1688 | 390 × 19082 |
| `shop-430.jpg` | 430 × 1864 | 430 × 18290 |
| `shop-768.jpg` | 768 × 2048 | 768 × 14041 |
| `shop-1024.jpg` | 1024 × 1536 | 1024 × 10979 |
| `shop-1440.jpg` | 1440 × 1800 | 1440 × 9443 |
| `shop-1920.jpg` | 1920 × 2160 | 1920 × 9500 |
| `shop-3440.jpg` | 3440 × 2880 | 3440 × 9500 |

Lost by the cap: the lower shop grid and the lower half of the 3440 home page.
No finding depends on those regions. The "no horizontal overflow" and
"text over images" results for those pages come from `measurements.json`, which
measured the full pages. `../capture.mjs` now writes JPEG q72 and applies the same
2-screen cap to any full-page capture over 500 KB; it lists any capped file in
`cappedImages` in its results JSON.

## Measurements

| File | Contents |
|---|---|
| `measurements.json` | The full run (all 7 widths). Boxes for header row, nav, hero, backdrop, hero copy, stands; overflow; text-over-image heuristic; logo strip scrollbar/motion samples (idle, hover, resumed); cart drawer focus/Escape/scroll/shift; sign-in centring; reduced-motion logo sample at 1440; signed-out admin redirects. At 390 and 430 this run hit a transient dev-server error ("Unexpected end of JSON input" overlay), so use the file below for those widths. |
| `measurements-390-430.json` | Clean retake of 390 and 430. **Authoritative for those widths**; the 390/430 images are from this retake. |
| `measurements-csp-enforced.json` | The first run with the CSP enforced (no bypass). Evidence for DEF-1: EvalErrors on every page, add-to-cart never enabled, logo motion 0. Its screenshots were overwritten. |

## Not captured — BLOCKED: no development staff account

| Route | Status | Specified from source instead |
|---|---|---|
| `/admin/orders` | BLOCKED: no development staff account (redirects to `/admin/sign-in`) | `src/app/(admin)/admin/orders/page.tsx`, `src/components/admin/orders/OrdersBrowser.tsx` → spec §3 |
| `/admin/orders/[id]` | BLOCKED: no development staff account | `OrderDetail.tsx`, `OrderActions.tsx`, `AmendSheet.tsx` → spec §4 |
| `/admin/products` | BLOCKED: no development staff account (redirects) | `products/page.tsx`, `ProductsBrowser.tsx` → spec §5 |
| `/admin/inventory` | BLOCKED: no development staff account (redirects) | `inventory/page.tsx`, `CatalogueWorkspace.tsx` → spec §6 |
| Sidebar expanded/collapsed, workspace loaders, empty/error/forbidden/missing states | BLOCKED: no development staff account | `AdminShell.tsx`, `AdminState.tsx`, `ui.tsx`, `admin.css` → spec §1, §2 |

No live admin state is shown or guessed in this folder. The December 1 images
(`docs/qa/dashboard-*-2026-12-01.jpg`) used synthetic data and browser zoom, and are not current evidence.
