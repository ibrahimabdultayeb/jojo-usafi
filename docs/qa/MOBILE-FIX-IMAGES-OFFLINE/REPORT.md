# Mobile fixes: Home bottles and Track Order offline

*22 December 2026. Items 18 and 5 of [the mobile plan](../../plans/MOBILE-REDESIGN-PLAN.md), fixing audit findings [H15](../MOBILE-AUDIT-DEC22/2-home-nav.md) and [S6 part a](../MOBILE-AUDIT-DEC22/3-shop-checkout.md). Local build and local data only; nothing was pushed or deployed.*

## In short

- **Home bottles:** the three hero bottles now finish loading in **0.9–1.2 s** on simulated 4G, instead of **3.9–5.1 s**. Phones download **30–44 KB** for them instead of **790 KB**. Positions, pedestal alignment and the look are unchanged: no bottle moved by even 1 px, and the close-ups look the same.
- **Track Order with no connection:** the form and the typed order number and phone now stay. The page shows the existing "We could not look that up just now… Try Again" message, in Kiswahili on the Kiswahili site. Back online, Try Again finds the order. Before, the whole page became an unstyled crash screen (8 out of 8 runs).
- **General error page:** its styles now load with every page, so it looks right even when nothing can be downloaded (4 out of 4 runs; it was unstyled 4 out of 4 before).
- **Follow-up, Home featured shelf and error/404 tiles:** they now use the same sized files. The shelf downloads **86–164 KB** instead of **905 KB**, and the tiles **60–84 KB** instead of **875 KB**. Nothing moved (0 px), and lazy loading is unchanged ([section 3](#3-featured-shelf-and-error404-tiles-follow-up)).

## 1. Home bottles load in pieces (plan item 18, audit H15)

**What was wrong.** The hero sent every screen the full original cut-outs, including a 737 px, 726 KB lossless Multix file for a slot about 67 px wide on a phone. Image optimisation is switched off in `next.config.ts` (hosting cost), so Next sent the originals as they are.

**What changed.**
- `scripts/build-hero-cutouts.mjs` writes transparent WebP copies of the three cut-outs at a few widths into `public/showroom/hero/` (17 files, 3–94 KB each). The originals in `public/showroom/` are untouched; the cut-out mapping still uses them. *(Since [section 3](#3-featured-shelf-and-error404-tiles-follow-up): the script is `scripts/build-showroom-cutouts.mjs`, and the files live in `public/showroom/cutouts/`, shared with the shelf and tiles.)*
- `src/components/home/hero-cutouts.ts` lists the widths and a `sizes` rule for each bottle. The rule follows the slot each bottle really renders in, which I measured on the production build at 26 screen widths and 3 heights each (78 layouts: [hero-slots.json](measurements/hero-slots.json)). The slots depend only on the screen width.
- `src/components/home/Showroom.tsx` now draws each bottle with `srcset` and `sizes`, plus a matching preload, so the browser picks the smallest file that is still sharp at the phone's pixel density. The layout CSS is unchanged.

**Sharp at 3×.** The largest file of each bottle covers its widest slot (226 / 128 / 93 px on wide laptops) at 3× density, as far as the originals allow. The Ozone and Softi originals are only 298 and 293 px wide (the code declares 509 and 501). So Ozone is limited by its source only on 3× screens 1,680 px and wider, which was already the case before.

### Measured on simulated 4G

Method: Chromium, 4 Mbps down, 1 Mbps up, 150 ms delay, processor 4× slower (the same profile as the Home audit). Each screen size was loaded 3 times with an empty cache; times are the median. "All three complete" is timed inside the page.

| Screen | Files used after | Bottles downloaded | Downloads finished | All three complete |
|---|---|---|---|---|
| 320×568 @3× | 180 / 108 / 84 px | 790 → **30.5 KB** | 3,611 → **491 ms** | 3,872 → **870 ms** |
| 390×844 @3× | 240 / 144 / 112 px | 790 → **44.0 KB** | 3,645 → **531 ms** | 4,307 → **914 ms** |
| 390×844 @2× | 180 / 108 / 84 px | 790 → **30.5 KB** | 3,655 → **494 ms** | 3,934 → **1,002 ms** |
| 430×932 @3× | 240 / 144 / 112 px | 790 → **44.0 KB** | 3,654 → **523 ms** | 4,116 → **961 ms** |
| 768×1024 @2× | 340 / 200 / 160 px | 790 → **68.5 KB** | 4,960 → **808 ms** | 4,990 → **1,034 ms** |
| 1024×768 @2× | 340 / 200 / 160 px | 790 → **68.5 KB** | 5,038 → **633 ms** | 5,042 → **1,078 ms** |
| 1440×900 @2× | 480 / 298 / 210 px | 790 → **108.2 KB** | 5,118 → **739 ms** | 5,133 → **1,193 ms** |
| 1920×1080 @1× | 240 / 144 / 112 px | 790 → **44.0 KB** | 5,086 → **557 ms** | 5,102 → **1,070 ms** |

Files are listed as Multix / Ozone / Softi. Each load fetched exactly three bottle files, so the preload and the image chose the same file and nothing was downloaded twice. Full data: [before](measurements/hero-before.json), [after](measurements/hero-after.json), [comparison](measurements/hero-compare.json).

### Look unchanged

- **Positions:** every bottle's box is identical before and after (0 px difference, 24 bottle-and-size combinations).
- **Pixels:** with reduced motion and no throttling, the area of each bottle and its pedestal shadow differs by an average of 0–5 out of 255. At most 5.6% of pixels differ noticeably; that is resampling, not a visible change. The whole frame differs by at most 0.5.
- **Close-ups**, before on the left and after on the right: [390 @3×](after/closeup-before-vs-after-390x844@3x.webp) · [320 @3×](after/closeup-before-vs-after-320x568@3x.png) · [768 @2×](after/closeup-before-vs-after-768x1024@2x.webp) · [1440 @2×](after/closeup-before-vs-after-1440x900@2x.webp) · [1920 @1×](after/closeup-before-vs-after-1920x1080@1x.webp)
- **During a 4G load:** all three bottles were already complete when the screenshots were taken (about 3 s; the in-page timer had them done at about 1 s): [EN](after/during-4g-load-3.3s-en-390x844@2x.webp) · [SW](after/during-4g-load-3.1s-sw-390x844@2x.webp). The audit saw only the top of Multix at 2 s and the full bottle at 5.3 s.
- **Hero after loading, before | after:** 320 [before](before/hero-320x568@3x.webp) · [after](after/hero-320x568@3x.webp), 390 [before](before/hero-390x844@3x.webp) · [after](after/hero-390x844@3x.webp), 430 [before](before/hero-430x932@3x.webp) · [after](after/hero-430x932@3x.webp), 768 [before](before/hero-768x1024@2x.webp) · [after](after/hero-768x1024@2x.webp), 1024 [before](before/hero-1024x768@2x.webp) · [after](after/hero-1024x768@2x.webp), 1440 [before](before/hero-1440x900@2x.webp) · [after](after/hero-1440x900@2x.webp), 1920 [before](before/hero-1920x1080@1x.webp) · [after](after/hero-1920x1080@1x.webp)

## 2. Track Order with no connection (plan item 5, audit S6 part a)

**What was wrong.** The lookup is a server action. With no connection the call itself failed, and that failure was thrown to the site's general error page. The page was replaced, what the shopper typed was lost, and the error page was unstyled because its stylesheet was only requested once the error happened.

**What changed.**
- `src/lib/commerce/track-lookup.ts` wraps the lookup. A failed call returns the shop's own "could not look that up just now" answer (the same text the server sends when the database can't be read), in the page's language from the form's `locale` field. The page's existing Try Again button then appears. Answers from the server (found, not found, bad phone) pass through unchanged.
- `src/views/TrackOrderView.tsx`: **only the failure handling changed** (one import, one constant, and the `useActionState` line), so the other worker's prefill work won't collide. The server-rendered form still carries the server action, which I checked in the served HTML (`$ACTION_REF`, `$ACTION_KEY`), so a tap before the page's code has loaded still posts normally. Once the page is live it uses the guarded lookup; no hydration errors were logged.
- `src/views/StorefrontLayout.tsx` imports `recovery.css` with the other always-loaded storefront styles (6.9 KB before compression). The general error page no longer has to fetch its look at the moment something has gone wrong. `global-error.tsx`, used only when the whole site frame fails, already imported its own styles and is unchanged.

### Checked: no connection, then back online

Each case ran twice ([before](measurements/track-before.json), [after](measurements/track-after.json)). Steps: type JU-000008 and 0712 884 210 → network off → Track Order → network on → Try Again.

| Screen, language | Before | After, offline | After, back online |
|---|---|---|---|
| 360×640 EN | Crash page, unstyled (icon 360 px wide); typing lost | Form kept with both values; "We could not look that up just now. Please try again in a moment."; **Try Again** | Order JU-000008 shown; message gone |
| 360×640 SW | Same | "Hatukuweza kutafuta agizo sasa. Tafadhali jaribu tena baada ya muda mfupi."; **Jaribu Tena** | Agizo JU-000008 shown |
| 390×844 EN | Same | As 360 EN | As 360 EN |
| 390×844 SW | Same | As 360 SW | As 360 SW |

Screenshots: before [EN 360](before/track-offline-en-360x640-r1.png) · [SW 390](before/track-offline-sw-390x844-r1.png); after, offline: [EN 360](after/track-offline-en-360x640-r1.png) · [EN 390](after/track-offline-en-390x844-r1.png) · [SW 360](after/track-offline-sw-360x640-r1.png) · [SW 390](after/track-offline-sw-390x844-r1.png); after, back online: [EN 360](after/track-online-again-en-360x640-r1.png) · [SW 390](after/track-online-again-sw-390x844-r1.png).

The only console message in the "after" runs is the browser's own `ERR_INTERNET_DISCONNECTED` for the failed request; there were no page errors.

### Checked: the general error page with no downloads possible

Now that Track Order no longer reaches it, I forced the error page with a failing connection: on Shop, all downloads were blocked except page data, then I followed the footer's Track Order link. The data arrives but the page's code can't, so the site shows its general error page. EN and SW, twice each ([before](measurements/errorpage-before.json), [after](measurements/errorpage-after.json)):

| | Before | After |
|---|---|---|
| Error page styles already loaded on Shop | No | Yes |
| Error page shown | Yes | Yes |
| Styled | **No** (first icon 360 px wide) | **Yes** (icon 19 px) |

Screenshots: [before](before/error-page-offline-en-360x640-r1.png) · after [EN](after/error-page-offline-en-360x640-r1.webp) · [SW](after/error-page-offline-sw-360x640-r1.webp)

## 3. Featured shelf and error/404 tiles (follow-up)

**What was wrong.** The Home featured shelf (six cards) and the five tiles on the error and 404 pages still showed the full originals. Image optimisation is off, so Next sent them as they are: **905 KB** for the shelf and **875 KB** for the tiles, mostly the 709 KB Multix file, for packs drawn only 17–138 px wide.

**What changed.**
- **One shared set of sized files** for all six product cut-outs (Multix, Ozone, Softi, Chap Chap, Quack, Tashu), listed in `src/components/home/cutout-files.ts`. Thirty-two transparent WebP files (3–94 KB each) in `public/showroom/cutouts/` are made by `scripts/build-showroom-cutouts.mjs`: the same method as before, renamed because it now covers every place. The hero's files moved into this folder too, so the hero and the shelf on Home reuse each other's downloads. The hero's sizes and look are unchanged, except that Softi's largest file is now its full 293 px original width (it was 280).
- **`FeaturedShelf.tsx`:** a plain `<img>` with exactly the attributes Next's image component produced before (`loading="lazy"`, `decoding="async"`, the same fill styling), plus `srcset` and `sizes`.
- **`RecoverySurface.tsx`** (error page, 404 page and the root error page): the same attributes as before (`width="100" height="150" loading="lazy"`), plus `srcset` and `sizes`. The small short-phone size is offered only on the 404 page, because only the 404 page's CSS shrinks the tiles there.
- **The `sizes` rules** follow the size each pack is really drawn at. Packs are drawn "contain", so the height of their box decides. I measured this on the production build at 27 screen widths and 2–3 heights (63 layouts: [cutout-slots.json](measurements/cutout-slots.json)). Each set of files reaches 3× the largest drawn size, or the original's full width where that is smaller, so every place stays sharp at 3×.
- **Not changed:** the originals, `next.config.ts`, the page layouts, CSS, and the Supabase product photos.

**Other places checked.** These three places (hero, shelf, tiles) are the only storefront users of the six product cut-outs. The brand logos, the Jojo logo and the Shop by Need scenes are not product cut-outs (the scenes already have 720 px phone versions). The Surfex video poster (960×540, not transparent) can't take a `srcset`, and it isn't oversized: the video is drawn 342–580 px wide, which needs 1,026–1,160 px at phone and tablet density. Only a 1× laptop could use a smaller poster.

### Downloads, before → after

Each size was loaded with an empty cache, then the shelf was scrolled through so all six lazy images loaded ([before](measurements/cutouts-before.json), [after](measurements/cutouts-after.json), [comparison](measurements/cutouts-compare.json)).

| Screen | Featured shelf | All cut-outs on Home (hero + shelf) | Error / 404 tiles |
|---|---|---|---|
| 390×844 @3× | 905 → **86 KB** | 949 → **96 KB** | 875 → **84 KB** |
| 768×1024 @2× | 905 → **105 KB** | 974 → **105 KB** | 875 → **60 KB** |
| 1440×900 @2× | 905 → **164 KB** | 1,014 → **164 KB** | 875 → **60 KB** |

On a 390 px phone at 3× the shelf uses Multix 240, Ozone 144, Softi 160, Chap Chap 112, Quack 132 and Tashu 144 px files. At 768 and 1440 the shelf reuses the files the hero already downloaded, so the Home total equals the shelf alone.

### Look unchanged

- **Positions:** all six shelf images and all five tiles are in exactly the same place at all three sizes (0 px difference).
- **Lazy loading:** kept on all 11 images.
- **Pixels:** the shelf and tile screenshots differ by an average of under 1 out of 255, with at most 0.7% of pixels noticeably different (resampling only).
- **Console:** no errors.
- **Close-ups**, before on the left and after on the right:
  - shelf start: [390 @3×](after/closeup-shelf-start-390x844@3x.webp) · [768 @2×](after/closeup-shelf-start-768x1024@2x.webp) · [1440 @2×](after/closeup-shelf-start-1440x900@2x.webp)
  - shelf end: [390](after/closeup-shelf-end-390x844@3x.webp) · [768](after/closeup-shelf-end-768x1024@2x.webp) · [1440](after/closeup-shelf-end-1440x900@2x.webp)
  - 404 tiles: [390](after/closeup-tiles-390x844@3x.webp) · [768](after/closeup-tiles-768x1024@2x.webp) · [1440](after/closeup-tiles-1440x900@2x.webp)

### Checks for the follow-up

| Check | Result |
|---|---|
| Typecheck | Pass |
| ESLint | 0 errors; 13 warnings, none in files changed here |
| Unit tests | 1,780 of 1,780 pass (161 files) |
| Production build | Pass, 225 pages |

New and updated tests:
- `src/components/home/cutout-files.test.ts` (new):
  - every listed file exists at its width, with the original's shape and transparency;
  - the stated shapes match the real originals;
  - each place is sharp at 3×;
  - the shelf and tile `sizes` never ask for less than the measured drawn size at any of the 63 layouts, and never far more;
  - the error page never gets the 404-only short-phone size;
  - the rendered error and 404 tiles use the sized files, stay lazy and keep `width`/`height`.
- `src/views/home-sections.test.ts`: the shelf renders the sized files with `srcset`, `sizes` and lazy loading.
- `src/components/home/hero-cutouts.test.ts`: updated for the new folder.

## Checks

| Check | Result |
|---|---|
| Typecheck (`tsc --noEmit`) | Pass |
| ESLint | 0 errors; 13 warnings, none in files changed here |
| Translation check (`i18n:check`) | Pass, 2,515 keys in sync (no new text needed) |
| Unit tests | 1,720 of 1,720 pass (157 files) |
| Production build | Pass, 225 pages |

New regression tests:
- `src/components/home/hero-cutouts.test.ts`: every listed file exists at its width, with the original's shape and transparency; `sizes` never asks for less than the measured slot at any of the 78 layouts, and never far more; the browser's pick covers the slot at 1×, 2× and 3×; the hero uses the sized files.
- `src/views/home-sections.test.ts`: the rendered hero has exactly three bottles using sized files with `srcset` and `sizes`, in EN and SW.
- `src/lib/commerce/track-lookup.test.ts`: a failed call gives the "could not look that up" message in EN and SW; found, not-found and bad-phone answers pass through unchanged; a failed retry clears a stale result; the view and layout keep the wiring.

## Notes and limits

- **Same large file elsewhere:** the featured shelf further down Home and the small tiles on the error and 404 pages still used the 726 KB Multix original. Fixed in the follow-up, [section 3](#3-featured-shelf-and-error404-tiles-follow-up).
- **Pure no-JavaScript visits** could not be tested: the Track page's content is streamed and needs JavaScript to appear (true before this change too). The server-rendered form still carries the server action, so an early tap before the main code loads posts as before.
- **Simulated only:** Chromium with simulated 4G and processor slowdown, not a real phone or network. No real iPhone Safari.
- **Reproducing:** the scripts are in [`tools/`](tools/). `hero.mjs run|shots|early|slots`, `offline.mjs track|errorpage`, `compare.mjs`, `closeup.mjs`, and for section 3 `cutouts.mjs slots|run`, `cutouts-compare.mjs`, `poster-slot.mjs`. Run `. ./scripts/dev/Use-LocalSupabase.ps1` and serve a production build on port 3403 first. The full-frame comparison screenshots behind `hero-compare.json` were kept out of the repository to save space (17 MB); `hero.mjs shots before|after` regenerates them.
- **Housekeeping:** at first my scripts saved some screenshots under a mis-encoded path, a folder named `C:\Users\ADMIN\Granular%20Worktrees\...` beside the real one. I moved all of mine back here and removed only my empty branch of that folder. It still holds one file from another worker (`granular-jojo-design-critic-a108f3\docs\qa\ADM-PRODUCT-EDIT\before-owner-1440.jpg`), which I left untouched.
