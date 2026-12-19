# OWNER-R2-D — silky add-to-cart widths and smooth size switching (product page)

Local production build (port 3006, local Docker DB untouched, cart used only in the browser, no checkout). Chromium; 390×844, 1024×768, 1440×900; English and Swahili. Test product `multix-multipurpose-detergent-orange-fresh-750ml` → 5LT. "Before" = the build of the previous commit (what is live now); "after" = this change. Frames were sampled every animation frame (requestAnimationFrame) plus a CDP screencast for the strips.

## What was wrong / what changed

| Area | Before (live) | After |
|---|---|---|
| Add / remove widths | The stepper and the black button were two different layouts swapped instantly: at 1440 the stepper jumped 160 → 477 px and the button 439 → 121 px **in one frame**; on Swahili 390 the button wrapped below (68 px layout shift). | One persistent row (`AddToCartControl.tsx`). The stepper and the button always share the same total width and both widths glide together (380 ms, ease-out curve). "Add To Cart" ⇄ "View Cart" and minus ⇄ trash cross-fade inside fixed-height, no-wrap, clipped boxes; the typed number box and the cart count cross-fade. Heights stay 56 px. |
| Why an earlier attempt did not animate | — | The storefront has a global rule `.jojo-storefront button:not(:disabled){transition: background-color…}` that silently replaced the width transition on any `<button>`. The Add button now overrides it (`transition-[width,…]!`). The same override fixes the opacity fade of the "+" on product cards. |
| Size switch | Next showed its full-page loader overlay, then **snapped to the top in one frame** (476 → 0 at 390, 170 → 0 at 1024); the photo blinked to a shimmer box. | Size links are real links but navigate inside a transition (`ProductVariants.tsx`): the current page stays visible, no overlay, the selected outline moves immediately, the router's instant scroll is off. The photo (`ProductHeroPhoto.tsx`) keeps the old picture, loads the new one behind it, shows the existing loader **centred in the frame** after 160 ms if needed, then cross-fades (300 ms). The page then glides up (own eased scroll, 380–700 ms, stops on wheel/touch/key) only if the top of the product area is out of view. Siblings are prefetched by `next/link`. Reduced motion = instant. |

Files: `src/components/product/AddToCartControl.tsx`, `ProductHeroPhoto.tsx` (new), `ProductVariants.tsx` (new), `variant-switch.ts` (new), `src/views/ProductView.tsx`, test `pdp-motion.test.ts` (new).
Note: a size switch remounts the page tree (Next keys the page by its slug), so the old page leaves a short-lived in-memory note (previous photo + timestamp) that the new page uses for the cross-fade and the scroll; nothing is stored.

## Measurements (frame series)

Add-to-cart (maxStep = largest width change between two sampled frames; reversals = frames where the width moved backwards):

| View | Before: stepper / button (one frame) | After: stepper | After: button | Reversals | Layout shift below | CLS |
|---|---|---|---|---|---|---|
| 1440 EN/SW | 160→477, 439→121 (jump 317 px) | 144→471, max 59 px/frame | 455→128, max 59 px/frame | 0 | 0 px | 0.0003 |
| 1024 EN/SW | 160→269, 231→121 (jump 109 px) | 144→263, max 21 px/frame | 247→128, max 21 px/frame | 0 | 0 px | 0.0007 |
| 390 EN/SW | 160→168 (wrapped on SW: +68 px) | 144→161, max 3 px/frame | 145→128, max 3 px/frame | 0 | 0 px | 0.0000–0.0002 |

Remove (trash) is the exact mirror in every row (1440: 471→144 / 128→455, max 59 px/frame, 0 reversals). Both widths always add up to the row width minus the 12 px gap (e.g. frame at 82 ms: 377 + 222). Heights 56 px throughout.
Smoothness: 45 frames over 700 ms, average frame interval 16.1 ms, maximum 18 ms, **0 frames over 20 ms** (60 fps); only `width` of the two elements, opacity and colour change (no layout shift anywhere else).

Size switch from a scrolled-down position, network throttled to 90 KB/s + 350 ms latency so the loader shows:

| View | Before | After |
|---|---|---|
| 390 (start y 476) | y 476 → 0 in **1 frame**; overlay loader shown; no image loader | y 476 → 134 over 36 frames, max 61 px/frame, eased; no overlay; image loader in 16 frames, offset from frame centre 0,0 px; frame stays 343×343 |
| 1024 (start y 170) | y 170 → 0 in 1 frame; overlay | y 170 → 122 over 17 frames (max 6 px/frame); loader 21–22 frames, centred; frame stays 837 px high |
| 1440 (product area already in view, y 31) | no scroll (page not moved); overlay shown | not moved (as asked); loader 22–23 frames, centred; frame stays 754 px high |

No horizontal overflow, no console errors in any run, CLS ≤ 0.0007. Price, name, stock badge, "Only N left" and stepper update from the new page with no jump (the old page stays until the new one is ready). Browser Back restores the previous product and the scroll position (390: 476 → switch → 134 → Back 476 → Forward 5LT); Forward returns to 5LT; the selected size outline follows each page.

Frame strips (12 frames each, JPEG < 150 KB): `before-cart-add-en-{390,1440}.jpg`, `before-cart-remove-…`, `before-variant-en-{390,1440}.jpg`, `after-cart-add-…`, `after-cart-remove-…`, `after-variant-en-{390,1440}.jpg`.

## Follow-up fix: blank white frame with reduced motion (verifier R2-D)

**Cause.** `ProductHeroPhoto` kept the old photo in one `<Image key=old>` and the incoming one in another, and when the new photo was ready it *re-created* the "shown" image with the new src (a different React key) and removed the incoming one in the same commit. A freshly mounted `<img>` is not guaranteed to be decoded/painted in that first frame, so there was a frame with only a not-yet-painted (or zero-opacity) image and no loader; with reduced motion the swap happens after 0 ms, so it was hit on every switch (16/16 in the verifier's run) and was possible, though rarer, on the normal path too.

**Fix** (`src/components/product/ProductHeroPhoto.tsx`). The photo is now a small stack of layers (oldest first). The oldest layer is always fully opaque; a newer photo mounts on top at opacity 0 and becomes visible only after it has loaded (cross-fade normally, instant under reduced motion). The layer beneath is removed only *after* the new one is fully visible, and the new photo's element is never re-created (no remount, so no decode gap). If the new photo is not ready after 150 ms the loader is shown, centred, over the old photo. Scroll under reduced motion stays instant. Normal-motion behaviour (kept photo, cross-fade, centred loader, eased scroll) is unchanged.

**Verification** (`blank.mjs`: production build, network throttled to 120 KB/s + 250 ms latency, size switches 750ML ⇄ 5LT from a scrolled-down position, alternating the "Choose A Size" buttons and the size thumbnails; every animation frame from click to settled is checked: it must contain a fully visible, decoded photo or the loader):

| Mode | Width | Language | Switches | Frames sampled | Frames with no photo and no loader |
|---|---|---|---|---|---|
| reduced motion | 390 | EN | 16/16 | 984 | **0** |
| reduced motion | 390 | SW | 16/16 | 985 | **0** |
| normal motion | 390 | EN | 16/16 | 1275 | **0** |
| normal motion | 390 | SW | 16/16 | 1273 | **0** |
| reduced motion | 1440 | EN | 16/16 | 985 | **0** |
| reduced motion | 1440 | SW | 16/16 | 989 | **0** |
| normal motion | 1440 | EN | 16/16 | 1273 | **0** |
| normal motion | 1440 | SW | 16/16 | 1273 | **0** |

Screen recordings (CDP screencast of the first three switches at 390, each frame's photo area checked for "uniformly white"): reduced motion 6/4/4 frames (EN and SW), normal motion 45/41/23 and 43/41/23 frames — **0 white frames** in every recording (a screencast only emits frames when the screen changes, so the reduced-motion clips are short by nature). No console errors. Add-to-cart width glide re-run at 390/1024/1440 × EN/SW: still monotonic (0 reversals, 0 px shift below, max 3/21/59 px per frame) and items 1, 2, 4, 5 re-run: 40/40 alignment cases OK, brand→name gap 2 px, stepper clamps (99→4, empty keeps 4, 0→1, 3+Enter→3, "Only 4 left"), dropdown closes with fade.

## Recheck from a fresh load (second full pass) and earlier items

Second full pass on a fresh build/server: all numbers above reproduced (EN and SW, three widths, 0 errors). Product-page audit items re-run (`docs/qa/SF-PDP` script, 40 cases at 1024/1280/1440/1920 × EN/SW × 5 products): item 5 image bottom = Delivery card bottom (0 px, 0 cases off), item 4 brand→name gap 2 px, item 2 stepper typing/clamping (99→4, empty keeps 4, 0→1, 3+Enter→3, "Only 4 left"), item 1 dropdown close animation (46 px → 0 with fade, `aria-expanded` false). All PASS.

Gates: `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check`, `npm test --silent`, `npm run build` — pass.
