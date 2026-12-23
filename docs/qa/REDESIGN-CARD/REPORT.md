# Family card · 23 December 2026

## Component and integration

Setup fast-forwarded to `0d57cb79`. Checkpoint `c0bcf495`, implementation and tests `79ab05f1`. Shop, Home and ProductCard are unchanged.

- Use `FamilyCard` from `src/components/product` with `family`, `brandName` and `density` (regular, list or compact). Optional props are `locale` (defaults to the storefront), `initialSku`, `bestSellerTag`, `priority` and `onSkuChange`. Key by family ID. Pass the curated SKU on a shelf and remember the selected SKU when sorting by price. The parent grid sets column counts and stretches cards in each row.
- `Price` uses `amount`, optional `stacked` and regular, medium or large `size`. Add retains the plus button and shows the selected line’s quantity. The existing cart owns limits, storage and analytics.
- All 95 local ranks were blank. Fully unranked families use recognised pack labels for ordering. The catalogue now carries the public low-stock flag. No database changes.

## Local verification

With `. ./scripts/dev/Use-LocalSupabase.ps1` and Next bound to 127.0.0.1 on port 3402, `/dev/family-card` and `?lang=sw` served the local shelf with noindex. The missing-photo, all-sold-out example is labelled as a fixture.

- `node docs/qa/REDESIGN-CARD/check.mjs` passed 3,168 Chromium card checks and 4,092 chip activations. All 48 families, three densities and both languages at 320, 360, 390, 430, 768, 820, 1024, 1180, 1440, 1920 and 3440 px. No clipped names or prices, row drift, undersized controls or size-dependent height change.
- `node docs/qa/REDESIGN-CARD/interactions.mjs` passed keyboard, live-region text, reduced motion, separate cart lines, stock limits, sold-out controls and 95 distinct destinations per language without JavaScript. Compared screenshots with the mockup at all six requested widths. [390 EN](compare-390.png) · [320 SW](compare-320.png).
- All 95 storage originals matched the measured files byte for byte. Delayed, broken and replacement size images kept geometry stable. New upload paths use full containment. Regenerate original bounds with `node scripts/build-card-frames.mjs` if those originals change.
- `npm run typecheck`, `npm run i18n:check` (2,531 keys), `npm test` (1,813 passed) and `npm run lint` passed. ESLint reported 17 existing warnings outside these changes. `npm run build` passed. Both local production URLs returned HTTP 404 with noindex and no card markup. Port 3402 was stopped.

## Limits and handoff

The screenshots use the approved mockup at task start. Setup later added a corner plus in `cd405bdb` and a stepper instruction in `02fbb5ea`. This card follows the explicit brief and original mockup with a full-width compact Add, a persistent plus and the quantity in the note slot.

Image optimization stays opt-in. With it on locally, 2× Chromium at 390 px selected 384w regular, 256w compact and 384w list from 14 candidates for fresh images. The default configuration serves originals. No physical-device or screen-reader run, authenticated checkout, analytics delivery test, remote push or deployment. Next step is integration by the Shop and Home owners.
