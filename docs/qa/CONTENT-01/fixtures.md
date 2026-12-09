# CONTENT-01 — Fixtures

**All of this is TEST DATA.** Nothing here is a real setting, price, stock level, customer or
order. Prices and stock are the sentinel value `1`. Real SKUs appear only where the code matches
exact SKUs (`FeaturedShelf.tsx:16-23`, `HomeView.tsx:11-12`, `Showroom.tsx:12-16`); every name
attached to them begins `TEST`. Do not load these into Supabase or a Google Sheet — they are for
pure unit/component tests (Vitest), which is the isolation this task needs.

| File | What it drives | Cases |
| --- | --- | --- |
| [`fixtures/settings-rows.json`](./fixtures/settings-rows.json) | `resolveContent(row, locale)` → `HomeView` section list | F-01 … F-17 |
| [`fixtures/catalogues.json`](./fixtures/catalogues.json) | `Catalogue` passed to `HomeView` / `FeaturedShelf` / `ShopByNeed` / `ShopView` | C-01 … C-08 |
| [`fixtures/copy-overrides.json`](./fixtures/copy-overrides.json) | text overrides and language fallback | O-01 … O-05 |

## How to use them

1. **Settings:** `row = { ...baseRow, ...case.over }` (or `null` for F-16). Assert the rendered
   order of section ids against `expect.proposed`. `expect.today` documents base `dd96ea9` where
   it differs — F-03 is the case that fails today and must pass after the change.
2. **Catalogue:** `product = { ...productDefaults, ...entry }`; `"curatedProducts:*"` means all
   six, `"curatedProducts:EP01-A02,EP04-A06"` means those SKUs only; apply `patch` by SKU.
3. Render both locales (`en`, `sw`) for every case that has text.

Recommended seam: extract the gating in `HomeView` to a pure function (see the implementation
brief, change 1) so F-cases are tested without rendering client components or a database.

## Coverage required by the brief

| Required | Cases |
| --- | --- |
| Every flag on/off | F-01 (all on), F-02, F-03, F-04, F-06, F-07, F-08, F-09, F-10, F-17 (each off alone), F-05 (pair), F-11 (all off); promo F-12–F-14 |
| Default settings | F-01, F-16 (unreadable row → identical defaults) |
| Empty selections | C-02 (no curated SKU public), C-03 (partial), C-08 (empty catalogue) |
| Non-curated products | C-02, C-04 (`TEST-NC-001…005`, flagged Featured and/or Best seller but not in the fixed list) |
| Missing photos | C-05 (curated and flagged products with `image: null`) |
| Long EN/SW names | C-06 (long product name — untranslated by design), O-02/O-03 (long EN and SW overrides) |
| Absent Kitchen collection (C3) | C-07, plus C-08 for the "only Kitchen tile remains" edge |

## Key expectations in plain words

- **F-03 (the real fix).** Turning the Featured switch off must remove both the "Featured
  products" shelf and the Surfex video. Today the shelf stays, because the hidden
  `show_best_sellers` is still on.
- **F-04 / F-06 (dead switches).** Turning off "Best sellers" or "Category product rows" changes
  nothing, before and after. After the change, staff can no longer set them.
- **C-04 (label agreement).** Products flagged Featured or Best seller do **not** join the shelf.
  That is honest only if the admin hint says the shelf is hand-picked, and the product editor
  no longer says "Highlighted on the homepage" / "Shown in the Best sellers row".
- **C-05 (photos).** The public data layer never delivers a product without an approved photo.
  The shelf uses its own approved cutouts, not `product.image`. Any flag-driven row added later
  (Q1 option B or C) must drop photo-less products instead of showing a blank tile.
- **C-07 (Kitchen).** Recorded for CONTENT-02, not fixed here: today the Kitchen tile and footer
  link still appear and lead to an empty list.

## If the Owner chooses a different shelf rule (questions.md, Q1)

The same fixtures carry the alternative expectations without new data:

| Q1 answer | C-01 shelf | C-02 shelf | C-04 shelf |
| --- | --- | --- | --- |
| **A** — keep hand-picked six (interim contract) | six curated, in fixed order | absent | six curated |
| **B** — products flagged Featured | absent (no curated SKU is flagged) | `TEST-NC-001`, `TEST-NC-004` if one-per-family is applied (no source rule exists for Featured; else also `TEST-NC-002`) | same as C-02 |
| **C** — Best sellers (`getBestSellers`, 8 max, one per family) | absent | `TEST-NC-003`, `TEST-NC-004` | `TEST-NC-003`, `TEST-NC-004` |

Under B or C the cutout composition needs a decision for products without a showroom cutout
(Q2). Live data on 2026-12-09: **0** Featured products, so answer B would empty the shelf
until staff flag products.
