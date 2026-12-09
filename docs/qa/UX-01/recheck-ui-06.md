# UX-01d — Re-check of UX-01b follow-ups after UI-06

Reviewer: Jojo — Design Critic · 2026-12-09 · branch `granular/jojo-design-critic-a108f3`,
merged with main `setup/granular-workspace-2026-12-09` at `a07f8ed` (contains UI-06:
`728de9f` focus, `22318f1` 48 px actions, `7c6a8d7` shield, `bb09485` reviewed copy).
Acceptance wording is from `review-ui-01.md` (R-1 to R-3). Evidence level: **isolated fixture**, observed in capture.

## Result

| Item | Result | Numbers (UX-01b, before → now) |
|---|---|---|
| **R-1** Clear moves focus to search | **PASS** | Card "Clear filters": focus on `<body>` 44/44 → **search input 44/44**. Filter-row "Clear filters": **search input 44/44** (not measured before). Focus on body: **0/88**. List restored: 44/44. |
| **R-3** Equal-height, equal-top actions | **PASS** | Action heights: 132 × 44 px + 88 × 48 px → **264 × 48 px** (220 cases, all 5 states with actions). Side-by-side rows with a top or height mismatch: 36 → **0 of 36**. |
| **R-2** A distinct icon per state; shield for access states | **PASS** | Forbidden and signed-out = **shield** on all 4 routes (before: forbidden = `package`, same as Inventory first-use empty). Empty = `package` (Inventory) / `image` (Media); filtered = `search`; error = `sync`. All distinct. |
| Regressions | **None** | 0/308 overflow, 0/308 page errors, 0 clipped texts. Every layout metric identical to UX-01b except one improvement (below). Text differences are Frontend's reviewed copy. |

**Decision:** R-1, R-2 and R-3 are closed. No follow-up is needed from these items.

## Method

- **Fixture rebuilt from main's source.**
  - The bundle committed at `docs/qa/UI-01/render/` is **stale**: it predates UI-06 (no `shield` icon, no `searchInput` focus), so re-running against it would have re-tested UI-01's code.
  - Frontend's UI-06 bundle (`docs/qa/UI-06/render/`) is git-ignored and was not committed.
  - So `recheck-ui-06/build-fixture.mjs` builds `docs/qa/UI-06/fixture.tsx` (the UI-01 fixture plus a `signed-out` state, used read-only) from `src/` at `a07f8ed`. It uses the same Vite recipe as UI-01 and writes into `recheck-ui-06/render/` (git-ignored).
  - The bundle was checked to contain all three UI-06 changes.
- **Run:** `node docs/qa/UX-01/review-ui-01.mjs` with the new opt-in variables (defaults still reproduce UX-01b):
  - `UX01B_RENDER` = the rebuilt fixture;
  - `UX01B_OUT=docs/qa/UX-01/recheck-ui-06`, `UX01B_RESULT=raw-measurements.json`;
  - `UX01B_EXTRA_STATES=signed-out`;
  - `UX01B_SHOTS` = the 4 images below.
- **Coverage:** 308 cases, the same matrix as UX-01b plus `signed-out`:
  - 7 widths (390, 430, 768, 1024, 1440, 1920, 3440, at real heights);
  - Inventory/Media × EN/SW;
  - sidebar expanded, plus collapsed from 820 up;
  - states forbidden, signed-out, empty, filtered, error, loading, slow;
  - reduced motion.
- **New in the script:**
  - the filtered cases now also exercise the **filter-row** Clear (`.admin-order-filters > button`) after re-filtering, recording `afterRowClear`;
  - each state records its icon's SVG path data, mapped to icon names by `compare.mjs` from `src/components/ui/Icon.tsx`.
- **Compact result:** `recheck-ui-06/recheck.json` (4 KB), from `node docs/qa/UX-01/recheck-ui-06/compare.mjs`. That script matches the 264 shared cases one-to-one with `ui-01-review/measurements.json` (UX-01b). The raw 934 KB output is git-ignored and reproducible.
- **Images**, JPEG q72, 25–55 KB each, in `recheck-ui-06/`:
  - `inventory-en-filtered-1440-afterclear.jpg`: after the card Clear, the list is back and the focus ring is on the search field (R-1);
  - `inventory-en-forbidden-1440.jpg` and `inventory-en-signed-out-1440.jpg`: the shield icon in both access states (R-2);
  - `inventory-sw-error-3440.jpg`: "Jaribu tena" and "Rudi kwenye muhtasari" at equal height (R-3; UX-01b showed 48 vs 44 px here).

## R-1, R-2, R-3

**R-1: focus after Clear. PASS.**

| Control | Cases | Focus on search input ("Search products") | Focus on `<body>` |
|---|---|---|---|
| Card "Clear filters" / "Ondoa vichujio" | 44 | 44 | 0 (UX-01b: 44) |
| Filter-row "Clear filters" | 44 | 44 | 0 |

Source: `CatalogueWorkspace.tsx` `clearFilters` now ends with `searchInput.current?.focus()`, and both controls call it.

**R-3: action row geometry. PASS.**

| State | Cases | Action heights | Actions |
|---|---|---|---|
| forbidden | 44 | 48 | Back to overview / Rudi kwenye muhtasari |
| signed-out | 44 | 48 | Sign in again / Ingia tena |
| empty | 44 | 48 | Back to overview / Rudi kwenye muhtasari |
| filtered | 44 | 48 | Clear filters / Ondoa vichujio |
| error | 44 | 48 + 48 | Try again + Back to overview (Kiswahili equivalents) |

- In 36 error cases (container ≥ 480 px) the two actions share a row: top difference 0 and height difference 0 in all 36.
- Below 480 px they stack at full width, as the spec requires (S-12).
- Source: `admin.css`, `.admin-state-actions > :is(.admin-button,.admin-link-button) { min-height:48px }`.

**R-2: icons. PASS.**

| Route | forbidden | signed-out | empty | filtered | error |
|---|---|---|---|---|---|
| inventory-en / inventory-sw | shield | shield | package | search | sync |
| media-en / media-sw | shield | shield | image | search | sync |

Within each route, the icons for forbidden, empty, filtered and error are all different. Signed-out shares shield with forbidden, as specified for access states.

**The new signed-out state** (no UX-01b baseline) meets the same composition as forbidden in all 44 cases:

- a card 20 px below the page title, 32 px above the viewport bottom (92 px on phones = 68 px bottom nav + 24);
- content centred (dx 0; icon centred on the heading within 0.1 px);
- 0 clipped texts;
- heading contrast 14.8:1, body 8.1:1;
- "Sign in again" links to `/admin/sign-in` and is full width (297 px) at 390.

## Regression check against UX-01b

The comparison covered 264 matched cases and 26 metrics: overflow, content left edge, loader centring and card, slow-state placement, card/tone, gaps above and below, content centring (state and workspace), icon/heading alignment, font sizes, contrast, clipping, Retry → loader, page errors, and copy.

| Metric | Cases changed | Reading |
|---|---|---|
| All geometry, contrast, overflow, loader and slow metrics | 0 | No change |
| `panel.gapBelowToViewport`, `panel.contentDyWorkspace` | 1 | 1024×768, Inventory, SW, expanded, filtered: the gap below the card went from 24.7 to 32 px and the content offset from 145.1 to 141.5 px. The shorter revised copy no longer wraps the controls, so the card now meets the usual 32 px gap. **Improvement**, inside the S-7 range either way. |
| `panel.heading.text` | 66 | Reviewed copy (`bb09485`), e.g. "Catalogue access unavailable for this account" → "You don't have access to the catalogue"; "Your inventory is empty" → "No products yet". |
| `panel.body.text` | 176 | Reviewed copy, e.g. "…Ask the Owner or a Manager for access." → "…Ask the Owner for access." |

No layout regressions. Retry still shows the loader in 44/44 cases, and the loader is still centred in the workspace in all 88 loading/slow cases.

## Notes and limitations

- **Copy change to note, not a defect:** Inventory's first-use empty action is now "Back to overview" instead of "View products". It is still a useful recovery action (spec S-7). The wording belongs to Frontend and Content.
- **Out of R-3's scope:** the slow-state **Reload page** button is still 44 px tall in all 44 slow cases. It lives in `.admin-loading-slow`, not `.admin-state-actions`, so the new rule doesn't reach it. It still meets S-5 (≥ 44 px). Bringing it to 48 px would be an optional consistency tidy-up for a later UI task; I'm not raising it as a defect.
- **Stale committed fixture:** `docs/qa/UI-01/render/` no longer reflects main. Anyone reusing it gets UI-01-era behaviour. Rebuild with `node docs/qa/UX-01/recheck-ui-06/build-fixture.mjs`, or remove that bundle in a Frontend housekeeping task.
- **Evidence limits:**
  - This is an isolated fixture with a simplified shell (no real sidebar rail, no mobile chrome) and system fonts.
  - Retry's router refresh is mocked.
  - It is not authenticated runtime; QA-02 still needs to confirm these states in the signed-in admin.
- **Housekeeping:** no server was started for this check (the fixture is opened as a file). Only `docs/qa/UX-01/` was written; nothing in the database or main checkout was touched.
