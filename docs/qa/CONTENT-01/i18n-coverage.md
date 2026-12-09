# CONTENT-01 — i18n coverage note (groundwork for CONTENT-02)

Recorded, not fixed. Audit row **C2**.

## 1. What was run

Script read first: `scripts/i18n-check.mjs` reads `src/lib/i18n/dictionaries/en.ts` and `sw.ts`
from disk, evaluates them, and compares keys, array lengths, `{placeholders}`, empty strings and
strings left identical to English. It writes nothing and touches no network or database.

```
> node scripts/i18n-check.mjs
i18n check passed — 275 keys, en + sw in sync.
exit=0
```

(2026-12-09, base `dd96ea9`, branch `granular/jojo-content-localisation-3dce0b`.)

**What the pass proves:** the two dictionary files agree in shape and placeholders, and nothing
in them is blank or accidentally identical to the English.
**What it does not prove:** that customer-visible copy is translated, or that the checked keys
are the ones customers see. Key parity alone doesn't show translation quality (docs/agents/content.md).

## 2. The C2 gap — active copy outside the checker

| Source | What | Why the checker misses it | Effect on `/sw` |
| --- | --- | --- | --- |
| `src/lib/catalogue/queries.ts:50-55` (`badgesFor`) | Badge labels `"Best Seller"` and `"Featured"` are built as English literals in the data layer | Not in a dictionary; the checker scans only `DIR = src/lib/i18n/dictionaries` (`i18n-check.mjs:17`) and compares `en` vs `sw` objects (`:79-80`) | `ProductCard.tsx:27,44` renders `badge.label` as-is, so Kiswahili shop/product cards show English "Best Seller" / "Featured" |
| `src/components/home/showroom-copy.ts` (all ~60 entries) | **All live homepage copy**: hero, Shop by need, Featured shelf, Surfex, Why Jojo, proof, ordering, closing; also used by `Footer.tsx:36`, `ShopView.tsx:48-51`, `ShopControls.tsx:75` | Separate `en`/`sw` objects outside the dictionaries. `sw: typeof en` gives TypeScript shape parity only — no empty/identical/placeholder check | Currently translated by inspection; not guarded against regression |
| `src/components/home/Showroom.tsx:213` | Proof-card heading `"Lipa ukipokea"` hard-coded | Literal in JSX | Kiswahili on the **English** page too. Probably intentional (the EN benefit copy quotes the same phrase), but it isn't declared anywhere |
| `src/components/home/SurfexStory.tsx:96` | Figcaption `"Surfex Surface Cleaner & Sanitizer · 500 ML"` | Literal in JSX | English on `/sw`. It is a product name plus pack size, so it may count as untranslated Product Master data (docs/I18N.md) — confirm and record |
| `src/components/home/Showroom.tsx:29-33` (`needTiles[].label`) | "Ozone · Tashu", "Chap Chap · Multix" … | Literal | Brand names — correctly untranslated; listed so CONTENT-02 can mark them as intended |

## 3. The other direction — checked keys that no live page renders

The dictionary groups `hero`, `categories`, `home`, `trust`, `brands` and `how` are read only by
`src/components/home/Hero.tsx`, `CategoryStrip.tsx`, `BrandSection.tsx`, `TrustSection.tsx` and
`HowItWorks.tsx`. A search of `src/` found **no import** of any of these five components (the
live homepage uses `Showroom.tsx` / `showroom-copy.ts`). So part of the 275-key pass covers copy
no customer currently sees, including `home.bestSellers` ("Best sellers" / "Zinazouzwa zaidi")
and the old green delivery band `home.delivery*` that the admin hint "The green delivery band"
still describes (contract S7).

This is a search result, not a proof: CONTENT-02 should confirm with a build-level unused-export
check before deleting or re-using anything. If Q1 = C, `home.bestSellers` is the obvious existing
heading pair to reuse.

## 4. Suggested CONTENT-02 scope (for Lead to assign)

1. Move badge labels to dictionary keys (e.g. `product.badgeBestSeller`, `product.badgeFeatured`)
   and resolve them at render time by `badge.kind` and locale; keep `queries.ts` locale-free.
2. Extend `scripts/i18n-check.mjs` (or add a sibling) to also check `showroom-copy.ts`, with
   an explicit allow-list for intended shared strings ("Jojo Usafi", "Lipa ukipokea", brand names).
3. Declare or remove the dead dictionary groups in §3 so the key count reflects live copy.
4. C3 (Kitchen tile with no stock) and C4 (cutout ↔ SKU mapping) — fixtures C-07/C-08 in
   `fixtures/catalogues.json` are ready.
