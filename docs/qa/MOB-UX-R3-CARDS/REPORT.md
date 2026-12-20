# Round 3 mobile cards and cart

Compared the main workspace at `5910f3cd` after the requested setup merge with `a7fe6190`. The local main workspace was on setup. There was no local branch named main. Used local Supabase at 127.0.0.1:54321 and isolated browser storage. No catalogue, database, order or account changes.

## What changed

- ProductCard uses a populated variant first. For the current master it recognises established product families and keeps the entire remaining text together below the one-line family. Unrecognised names can wrap. The size chip is unchanged. The home shelf and QuickProduct search and suggestion names wrap freely.
- CartDrawer measures its list and rows. A separate chevron strip appears when there is more below and reserves its space at the end to keep prices clear. No new animation.
- CartView keeps Continue Shopping in the header. I chose three distinct lines as the threshold for the second link. Below 640 px the stepper and price share the whole bottom row.

## Reproduction and touch evidence

Before editing, Lemon Fresh and Orange Fresh clipped at 360 and 390. The 360 drawer ended 24 px above the last suggested price bottom. Remove measured 44 × 44 but the cart price centre was 48 px below the quantity centre. A single item showed two shopping links.

[Orange Fresh](360-en-shop.jpg) · [Lemon Fresh](390-sw-category.jpg) · [Laundry](360-en-laundry.jpg) · [Shelf](360-en-shelf.jpg) · [Related](360-en-related.jpg) · [Search](390-sw-search.jpg) · [Drawer](360-en-drawer.jpg) · [Last price](360-sw-end.jpg) · [Cart](360-en-cart.jpg)

Chromium 153 with touch, DPR 1, EN and SW at 360×640, 390×844, 412×915, 844×390 and 768×1024. Reduced motion at 390. All ten combinations passed. Each has nine JPGs named by width, language and surface. Largest 64,357 bytes.

- Measured 24 Shop, 24 Housekeeping, 18 Laundry and 3 related titles per run. No title box overflow. Split families measured one line. Checked the shelf for clipping and opened Orange Fresh search results.
- At 360 the final price had 29 px below it inside the list plus the 20 px cue strip. The chevron cleared at the end. One and four lines gave one and two shopping links respectively. Remove measured 44 × 44. Quantity and price centres matched.
- At 360 in both languages Tab moved from the product link to a button, Enter opened the drawer, Escape closed it and keyboard removal reached the empty cart. Axe found no contrast failures in suggestions and cart lines. Card checks were inconclusive in axe, so I measured the first split name directly at 17.83:1 on white.

## Laptop comparison

**Zero reproducible new differences across 18 EN and two extra SW comparisons.** [Raw runs and repeats](parity.json). Ran the supplied parity.mjs with arguments `5910f3cd 3001 32271 node_modules/r3base`. Both revisions used npm run build and Next start. The nested clone could not resolve imports when building, so it served the clean pre-edit root build copied before edits. A same-build run preceded edits. An initial split changed 921, 1,098 and 690 Shop pixels. Restoring continuous desktop text removed those differences.

First final run, full-page changed pixels / stable after the built-in repeat. PDP, Checkout and Contact were zero in all controls.

|Width|Home|Shop|Drawer|
|---|---|---|---|
|1280|1152 / 1|0 / 0|1125813 / 0|
|1440|1210 / 1|0 / 0|0 / 0|
|1920|1854 / 0|0 / 0|0 / 0|
|1440 SW|1344 / 0|0 / 0|Outside runner|

The raw runner flagged differences. Home had one residual pixel at each of 1280 and 1440. Targeted original-runner repeats reached zero stable pixels. Suppressing CSS animation and transitions also gave zero full-page Home differences. The 1280 drawer difference matched its candidate repeat. Shop's transitions-off capture varied at 1440, 1920 and 1440 SW. Each matched in a separate motion-suppressed run. Grid variation also occurred between identical builds. Its cause remains unconfirmed.

## Checks and scope

All passed on `a7fe6190` including `npx tsc --noEmit` after the build regenerated missing types, `npx eslint src --quiet`, `npm run i18n:check` (906 keys), `npm test --silent` (1,043 tests in 106 files) and `npm run build` (224 static pages, existing warnings).

Local storefront checks only. No authenticated workflow, independent rescore or release approval. Next, repeat the mobile rating after the separate controls and PDP changes land.
