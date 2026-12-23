# Product page redesign (phones and tablets) · 23 December 2026

Setup `setup/granular-workspace-2026-12-09` merged first (fast-forward to `f3cceae3`). Everything below 1024px follows `docs/design/mobile-redesign/` (Product page). **Laptops are untouched:** 30 full pages (5 products × 1024/1440/1920 × EN/SW) are pixel-identical to the original page, on the final production build. Local only: local Supabase, production build on 127.0.0.1:3403, stopped at the end. No push or deploy.

## What changed

1. **Photo first.** A 340px white photo area on phones; the pack fills 288px of it using the measured bounds from the card work (`packFrame`, `card-frames.json`). One photo per size: **swipe** to the next size and the page moves to that size's own link once the photo settles. **Dots** beneath on phones, **thumbnails** directly beneath on tablets. A labelled **Zoom Photo** opens the enlarged view on touch at every width (also touch screens ≥1024px; mouse laptops unchanged). No zoom is offered when a photo is missing; the area says "No photo".
2. **Brand · category · Best Seller**, the name (26px), the **price once** with its stock note (In Stock / Only N left / ✓ N In Cart / Sold Out, the card's own rule), plain size chips (sold-out sizes dashed and crossed out), then quantity and **one Add To Cart in Jojo blue**.
3. **Approved motion kept:** the quantity and button still glide their widths together after adding; a size chip still cross-fades the photo with the centred loader and glides gently to it, never to the top. A swipe hands its photo over, so nothing cross-fades or jumps.
4. **Bottom bar** appears only after the in-page Add has scrolled away *above* (not when it is still below the screen, e.g. 320×568). It shows this product's name, size and **its price**, never the basket total, and now slides up (mockup, 240ms) instead of popping in.
5. **Plain rows** for payment, delivery and genuine stock. **Description, Product Details and Returns** fold open. The **item code is hidden** below 1024px; it stays in the data, the cart and the structured data.
6. **Tablets:** photo with thumbnails directly beneath on the left (sticky), details card on the right, no gap, title capped at 26px. **Sideways phones:** whole photo and price visible together.
7. **Goes Well With** follows the redesign's heading (20px, blue View All) and, since the final merge, uses FamilyCard below 1024px (see below); laptops keep today's cards. FamilyCard, the card control, the header and the dock are used as they are, not edited.

## How it compares with the mockup

Two refinement rounds side by side (`tools/compare.mjs`): round 1 raised the pack from 280 to 288px and restyled the related heading; round 2 added the hairline under the last fold. The remaining differences are the site's own header and dock (outside this task) and the zoom label's position (see Decisions).

| Phone 390 (EN) | Small phone 320 (SW) |
|---|---|
| ![](compare-en-390.jpg) | ![](compare-sw-320.jpg) |

| Tablet 820 (EN) | Sideways 844×390 (EN) |
|---|---|
| ![](compare-en-820.jpg) | ![](compare-en-844x390.jpg) |

All 8 sizes per product (320, 360, 390, 430, 844×390, 768, 820, 1023): [2 sizes](sheet-2-sizes-en.jpg) · [3 sizes, SW](sheet-3-sizes-sw.jpg) · [1 size](sheet-1-size-en.jpg) · [sold out, longest name, SW](sheet-sold-out-long-name-sw.jpg) · [low stock](sheet-low-stock-en.jpg) · missing photo [SW 390](missing-photo-sw-390.jpg), [EN 820](missing-photo-en-820.jpg) · [laptop 1440, unchanged](laptop-unchanged-en-1440.jpg).
## Motion

Real-time frames from the production build (`tools/motion.mjs`: Chrome's screencast plus a sample of the moving values every frame, in `motion/motion-samples.json`).

| What | Measured at 390×844 | Frames |
|---|---|---|
| Add To Cart glide (approved, 380ms) | quantity 120→210px and button 226→136px move together from 64 to 414ms, 23 in-between widths; the rows below stay at 511.6px | [strip](motion/motion-add-to-cart-glide-390.jpg) |
| Swipe between sizes | the photo follows the finger 1:1 (+180px finger = +181px photo), settles in 320ms, then the 750ML page arrives (836ms); scroll stays 0 | [drag](motion/motion-swipe-drag-390.jpg) · [settle](motion/motion-swipe-between-sizes-390.jpg) |
| Size chip (approved cross-fade + glide) | new photo fades 0→1 from 75 to 419ms; the page glides 420→80px (to the photo, not the top) from 119 to 703ms | [strip](motion/motion-size-chip-crossfade-and-glide-390.jpg) |
| Bottom bar | slides up in 240ms once the Add row has gone above | [strip](motion/motion-bottom-bar-slides-in-390.jpg) |
| Reduced motion | the photo changes without sliding; the bar and glide are instant | [strip](motion/motion-swipe-reduced-motion-390.jpg) |

## Checks

All on the final production build (`next start -H 127.0.0.1 -p 3403`, local Supabase), Chromium with touch below 1024px.

| Check | Result |
|---|---|
| Shopper checks (`tools/interactions.mjs`): swipe opens each size's own page with no scroll or cross-fade; chip cross-fade and glide; Add glide; saved cart survives reload; bar hidden until Add has gone above, then this product's price (TZS 34,000 with 2 in the cart, not 68,000); 320×568 shows no bar at first; zoom labelled, enlarged, page behind locked, closed by Back and Escape (390 touch, 1440 touch), absent on a mouse laptop; low stock stops at 4 and says "Only 4 left"; sold out disabled; real links to each size (EN `/product/…`, SW `/sw/product/…`); item code hidden but in JSON-LD; missing photo says "No photo" and offers no zoom; reduced motion; analytics one product view per size page (answered locally, nothing stored) | **42/42** |
| Ink centring of every number, label and icon in every button: 8 sizes × 4 products × EN/SW × first view, in cart, bar shown, zoom open (`tools/centring.mjs`) | **2,142 checks, none over 0.5px** (fixed on the way: zoom label 1.7px, truck icon 0.6px, back link 2px, in-cart number 0.9px) |
| Laptops 1024 / 1440 / 1920, 5 products, EN/SW, full page (`tools/laptop-diff.mjs`) | **30/30 pixel-identical** to the original page |
| Screens: 1, 2 and 3 sizes, longest name, sold out, low stock, missing photo at 320, 360, 390, 430, 844×390, 768, 820, 1023, EN/SW | 80 + 4 captures, no page errors, no sideways scroll seen |
| `npm run typecheck` · `npm run i18n:check` · `npm test` · `npm run build` | pass · pass (2,548 keys) · 1,825/1,825 · pass |
| `npm run lint` | 0 errors; 17 warnings, all in other files (mine clean) |

## After merging the final navigation, FamilyCard and pages

Setup merged again (`76060c85`, no conflicts). One adaptation: the card's stock rule no longer includes "In Cart" (its shared quantity control shows that), so the page keeps "✓ N In Cart" beside the price itself.

- **"Goes Well With" below 1024px uses the final FamilyCard**, regular density, in the mockup's swipe row (172px cards on phones, 220px on tablets, snapping, equal heights). Each card is the related product's whole family, opening on the suggested size. Laptops keep today's cards. ![](goes-well-with-familycard-en-390.jpg)
- **One bottom bar at a time with the new dock:** the dock steps aside as the Add bar slides up; on the way out the Add bar keeps the slot until it has slid away, then hands it back, and is invisible once away. The in-page row is hidden only while the bar actually shows.
- **Navigation check (`tools/navigation.mjs`), 15/15 on the final build:** photo under the new header at 320, 390, 820 and 844×390 (also after scrolling down and back); never two bottom bars in the same frame (86 frames sampled); bar Add → View Cart → cart drawer (no bar over it) → Escape brings the bar back; zoom shows no bar over it and Back closes it on the product; Menu → Language → Kiswahili opens the same product in Kiswahili (`lang="sw-TZ"`).
- **Re-run on the merged code:** shopper checks **42/42**; laptops **30/30 pixel-identical** to the merged setup's own product page (built separately as the baseline); typecheck pass; ESLint 0 errors (16 warnings, none in these files); translations 2,557 keys in sync; **1,882/1,882** unit tests; build pass. Server on 127.0.0.1:3403 stopped.

## Decisions and notes for the owner

- **Zoom is labelled, not icon-only.** The mockup has a round magnifier at top right; the brief says "labelled", and a worded pill there would cover wide 5-litre packs. "Zoom Photo" sits in the strip under the pack, beside the dots. On 320px phones and sideways phones the dots move to the left so the words never touch them.
- **Sizes are smallest first** in the phone/tablet gallery and chips (the shop card's order). Laptops keep their current order.
- **Product Details** shows Brand, Pack Size and Category. The mockup's "Pack Type" is left out because the values (bottle, jerrycan…) have no Kiswahili wording yet. New wording: "Photo {n} Of {total}" (screen readers) and the no-description line, from the mockup's strings.
- **The item code is hidden below 1024px only**, as scoped; laptops still show it in Product Details. Say if laptops should drop it too.
- **Chip-tap timing:** in one production run the glide began after the 0.3s cross-fade had finished, so a shopper who taps a size far below the photo may miss the fade. The timing is unchanged from the approved behaviour; overlapping them would be a small change if wanted.
- **Port 3403** was also used by another session's server during this work (`next start`, all addresses). Mine was bound to 127.0.0.1 and every check confirmed it reached this build; I did not touch the other process.
- Not checked: a real phone, screen readers beyond labels and focus order, slow networks.

## Files

`src/views/ProductView.tsx`; `src/components/product/`: `pdp-mobile.css`, `PdpGallery.tsx` (new), `PdpStockNote.tsx` (new), `PdpAddBar.tsx`, `ProductVariants.tsx`, `variant-switch.ts`, `PhotoZoom.tsx`, `ProductHeroPhoto.tsx`, `ProductAccordion.tsx`, `PdpDeliveryCard.tsx`, `pdp-phone.test.ts`; two strings in `src/lib/i18n/dictionaries/en.ts` and `sw.ts`. Tools in `tools/`, including `navigation.mjs` for the merged navigation (re-run with `. ./scripts/dev/Use-LocalSupabase.ps1` and a server on 127.0.0.1:3403).
