# Redesign journey · 23 December 2026

Setup `setup/granular-workspace-2026-12-09` merged first (fast-forward to `184f9c93`). Local only: local Supabase, production build on 127.0.0.1:3403, stopped at the end. No live site, push, deploy or migration.

> Note: the brief says the photo swipe and Add bar are now in `brain/ANIMATIONS.md`; the merged setup's copy of that file does not list them yet (the product-page row still covers only the cross-fade and gentle scroll).

## Part A · The size cross-fade is now seen

**Problem (measured on the merged setup, `tools/fade-overlap.mjs`):** tapping a size far below the photo on a phone, the new photo cross-faded from about 120 to 340ms while **0% of the photo was on screen**; the gentle scroll only arrived by 770–800ms. Two causes:
1. the scroll started only after the new size's page had mounted;
2. the page has `scroll-behavior: smooth`, so the glide's plain per-frame `scrollTo` restarted the browser's own smooth scroll each frame and held the page still until a second attempt.

**Fix (product page only):**
- The approved glide (same curve, 380–700ms) now starts from the tap itself, in `variant-switch.ts`, and carries on across the page change. Each step lands instantly, so the glide's own curve does the smoothing.
- The new photo waits until at least half of it is on screen (never longer than 0.9s), then cross-fades exactly as before. A swipe, a fresh load or a photo already in view are unchanged. Reduced motion is instant. Files: `ProductVariants.tsx`, `variant-switch.ts`, `ProductHeroPhoto.tsx`.

| Case (production build) | Before: glide · fade · photo on screen during fade | After |
|---|---|---|
| Phone 390, size tapped 420px down | 165–765ms · 131–348ms · **0%** | 115–432ms · 298–514ms · **≥67%** |
| Phone 320 | 152–801 · 117–334 · **0%** | 121–445 · 328–543 · **≥73%** |
| Phone 430 | 151–768 · 118–334 · **0%** | 104–426 · 295–510 · **≥69%** |
| Tablet 820 (photo pinned) | 488–685 · 123–336 · 100% | 119–435 · 152–367 · 100% |
| Laptop 1440, photo in view (today's case) | none · 130–346 · 91% | none · 119–335 · 91% (unchanged) |
| Laptop 1440, scrolled to the chips | 120–654 · 87–303 · 67% | 106–422 · 106–322 · 68% |
| Phone 390, reduced motion | instant | instant |

Never the page top (ends at the photo, 36px), no snap (largest scroll step 60px, smaller than before). Laptops: the usual case is identical, and the scrolled case now glides at its intended speed, so the fix is kept at every width. Product page checks still pass on this build: shopper 42/42, navigation 15/15.

![](part-a/size-tap-fade-and-glide-390.jpg)

Data: `part-a/before.json`, `part-a/after.json`, `part-a/motion-samples.json`.

## Part B · The start-to-finish suite
*In progress…*
