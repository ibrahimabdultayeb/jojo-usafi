# UX-01b — Review of UI-01 (catalogue identity and admin recovery states)

Reviewer: Jojo — Design Critic · 2026-12-09 · branch `granular/jojo-design-critic-a108f3`.
Reviewed against `docs/qa/UX-01/acceptance-spec.md` (items cited as S-n, I-n, M-n) and `brain/DESIGN.md`.

## Scope, inputs and evidence labels

**Reviewed (read-only, main checkout `C:\Users\ADMIN\Jojo-Usafi` at `1a4dc89`, branch `setup/granular-workspace-2026-12-09`):**

- UI-01 changes since `dd96ea9`, by `git diff --stat dd96ea9 1a4dc89`:
  - `src/components/admin/{AdminState,CatalogueStates,CatalogueWorkspace}.tsx`
  - `src/app/(admin)/admin/inventory/{page,error,loading}.tsx`
  - `src/app/(admin)/admin/more/media/{page,error,loading}.tsx`
  - `src/lib/i18n/dictionaries/{en,sw}.ts`
  - `admin.css` is **unchanged**.
- `docs/qa/UI-01/REPORT.md`, `browser-results.json`, `capture.mjs`, `keyboard.mjs`, `fixture.tsx`, the 224 PNGs in `screenshots/`, and `render/index.html`.

**My own run, against Frontend's `render/index.html` opened as a file (nothing in the main checkout written):**

- Script `docs/qa/UX-01/review-ui-01.mjs`; summary via `summarize-ui-01.mjs`.
- 264 cases: 7 widths × Inventory/Media × EN/SW × expanded/collapsed × 6 states.
  - Collapsed only from 820 up, because the sidebar is hidden below 820.
  - States: forbidden, empty, filtered, error, loading, slow.
- Real viewport heights: 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080, 3440×1440.
- Reduced motion on; Playwright clock advanced 12 s for the slow state.
- Raw numbers: `ui-01-review/measurements.json`.
- 18 viewport screenshots in `ui-01-review/`, JPEG quality 72 at native pixel size:
  - one per state at each matrix column (390 / 1440 E / 1440 C / 3440 E / 3440 C), covering both languages;
  - every image a finding cites is included.
  - Naming: `<mode>-<lang>-<state>-<width>[-collapsed].jpg`.
  - The first run wrote 80 screenshots. UX-01c kept only these 18 to keep the repository small; all 264 cases' numbers are in `measurements.json`.

**Labels.**

- **Observed in capture** means measured or seen in my run of the isolated fixture.
- **Source-only** means read in code.
- **No authenticated runtime exists.** Every result here is isolated-fixture evidence. Its limits:
  - simplified shell (no real sidebar rail, no mobile top bar or bottom nav);
  - system font instead of Manrope/Archivo (`render/jojo-usafi.css` has no `@font-face`);
  - mocked router refresh.
- The live admin has no locale provider. `useLocale()` falls back to English (`src/lib/i18n/client.tsx:38-47`), so **Kiswahili state copy is only reachable in the fixture today.**

## What Frontend's evidence actually proves

| Claim in `REPORT.md` | What the evidence holds | Consequence |
|---|---|---|
| "168 reduced-motion cases … no horizontal page overflow" | True. `capture.mjs:21-22` throws on overflow. `browser-results.json` stores only `overflow:false, actions:"passed"`: no coordinates. | Overflow is proven. Nothing else is recorded numerically. |
| "Centering measured within the available loading section" | `keyboard.mjs:16-18` compares the loader with **its own section**, not with the workspace. It ran only in the collapsed shell, at 900 px height. | It doesn't prove S-2 by itself. My run measured against the workspace and confirms it (below). |
| "56 additional screenshots" (collapsed) | `keyboard.mjs:30` captures **loading and success only**. | No collapsed capture of forbidden, empty, filtered or error existed. My run adds them at 1440/3440. |
| Empty cards fill the page | Not asserted anywhere; every capture is 900 px tall. | My run measures the fill at real heights (below). |
| Filtered Clear works | It asserts that cards come back (`capture.mjs:30-33`). | Where focus lands is not checked. My run found it lands on `<body>` (finding R-1). |

The report's claims about overflow, action reachability and Retry wiring hold. The centring and fill claims were not evidenced by the pack; they are now evidenced by my run.
## State × language × width matrix

Columns: **E** = expanded sidebar (312 px), **C** = collapsed (88 px). At 390 the
sidebar is hidden. Cells hold PASS or a finding ID from the next section. Unless a
cell says otherwise, **EN and SW gave identical results** (same layout numbers;
the Kiswahili copy wraps with no clipping). Every cell is **observed in capture**
(my run) unless marked *(src)*.

**Reference numbers.**

- **Workspace** = the area right of the sidebar and below the 68 px header, minus the 15 px scrollbar strip held on the right.
  - At 390 the main column is 375 px wide, which confirms the strip.
  - Every horizontal offset of −7.5 px against the full width is therefore exactly 0 against the workspace.
- **Phone:** the real shell's 68 px bottom nav is outside the fixture. `admin.css` reserves 92 px of padding for it, so a 92 px gap means 24 px above the bottom nav.

### Forbidden (`CatalogueForbidden`, `CatalogueStates.tsx:9-14`)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| Complete card, not an empty body (S-10, U2) | PASS | PASS | PASS | PASS | PASS |
| Fills the space below the page title: 20 px gap above, 32 px gap below; phone 92 = 68 nav + 24 (S-7 fill) | PASS | PASS | PASS | PASS | PASS |
| Content centred in card, dx 0; icon centred on heading, ±0.1 (S-12, F-5) | PASS | PASS | PASS | PASS | PASS |
| Return action works (`/admin`; `/admin/sign-in` when signed out *(src)*) and is ≥ 44 px: 146.8×44; at 390 full width 297×44 (S-10, S-12) | PASS | PASS | PASS | PASS | PASS |
| Readable: heading 24 px (22 at 390) at 14.8:1; body 16 px at 8.1:1; SW title "Akaunti hii haina ruhusa ya kufungua katalogi" wraps fully | PASS | PASS | PASS | PASS | PASS |
| Own icon, distinct from other states (S-7–S-11 intro) | R-2 | R-2 | R-2 | R-2 | R-2 |

Screenshots: `inventory-sw-forbidden-390.jpg`, `inventory-en-forbidden-1440.jpg`, `inventory-en-forbidden-3440-collapsed.jpg`. R-2: compare with `inventory-en-empty-1440.jpg`, which shows the same icon.

### First-use empty (`CatalogueEmpty`, `filtered=false`)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| Card fills below the result-count row: 12 px gap above, 32 px below; phone 92 (S-7) | PASS | PASS | PASS | PASS | PASS |
| Icon distinct from filtered: Inventory `package`, Media `image`, filtered `search`. Fixes UX-01 DEF-9 (I-7) | PASS | PASS | PASS | PASS | PASS |
| Media has its own title ("No products in the media library" / "Hakuna bidhaa kwenye maktaba ya picha") | PASS | PASS | PASS | PASS | PASS |
| Action "View products" / "Angalia bidhaa", 44 px tall; full width at 390 (297 px) | PASS | PASS | PASS | PASS | PASS |

Screenshots: `media-sw-empty-390.jpg`, `inventory-en-empty-1440.jpg`, `inventory-sw-empty-3440.jpg`.

### Filtered empty (`CatalogueEmpty`, `filtered=true`)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| Card fills below the controls: 12 px gap above, 32 px below. Phone 92. At 1024×768 E SW it is 24.7 px, which is still inside 24–40 (S-8) | PASS | PASS | PASS | PASS | PASS |
| `search` icon, "No products match", other products still exist; Clear 48 px tall (S-8) | PASS | PASS | PASS | PASS | PASS |
| Clear restores the list (1 card back in every case) | PASS | PASS | PASS | PASS | PASS |
| Focus after Clear goes to search or the first row (S-8) | R-1 | R-1 | R-1 | R-1 | R-1 |

Screenshots: `inventory-en-filtered-390.jpg`, `inventory-sw-filtered-1440-collapsed.jpg`, `inventory-en-filtered-3440.jpg`. R-1 is a focus result, so it is evidenced by `measurements.json` (`afterClear`), not by an image.

### Unavailable / error (`CatalogueRecovery`, cardless, `inventory/error.tsx`)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| Error tone; body is `role=alert`; heading is h1 (no page header on this route) (S-9) | PASS | PASS | PASS | PASS | PASS |
| No stock quantities or zero counts anywhere on the screen (S-9, U3) | PASS | PASS | PASS | PASS | PASS |
| Content centred in the workspace: dx 0 after the strip, dy 0 (±0.1) | PASS | PASS | PASS | PASS | PASS |
| **Try again** re-runs the read: the loader appears after Enter in 44/44 cases. The framework refresh is mocked in the fixture | PASS | PASS | PASS | PASS | PASS |
| Actions the same height in one row (F-5, S-12). Retry 48 px vs Back 44 px; at 390 they stack full width (299 px), so no mismatch | PASS | R-3 | R-3 | R-3 | R-3 |
| Readable: heading 16.8:1; body 9.2:1; Retry white on blue 4.8:1 | PASS | PASS | PASS | PASS | PASS |

Screenshots: `inventory-en-error-390.jpg` (stacked actions), `inventory-en-error-1440-collapsed.jpg` and `inventory-sw-error-3440.jpg` (R-3: 48 px vs 44 px side by side).

### Loading (`CatalogueLoading` → `AdminLoadingState`, `inventory/loading.tsx`)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| No card: no background or border on the section (S-2) | PASS | PASS | PASS | PASS | PASS |
| Loader group (lattice + label) centred in the workspace: dx 0 after the strip, dy 0, in all 88 loading/slow cases (S-2 as clarified, see note) | PASS | PASS | PASS | PASS | PASS |
| Label "Loading catalogue…" / Kiswahili equivalent; `role=status` (S-2) | PASS | PASS | PASS | PASS | PASS |
| Phone centring relative to the real 66 px top bar | not provable: the fixture has no mobile chrome | — | — | — | — |

### Slow (> 12 s)

| Condition (spec) | 390 | 1440 E | 1440 C | 3440 E | 3440 C |
|---|---|---|---|---|---|
| The loader does not move when the message appears: same dx/dy as loading (S-5) | PASS | PASS | PASS | PASS | PASS |
| Message and **Reload page** (44 px) sit below the loader, inside the viewport, with no overlap (S-5) | PASS | PASS | PASS | PASS | PASS |

Screenshots: loading: `inventory-sw-loading-390.jpg`, `inventory-en-loading-1440.jpg`, `inventory-en-loading-3440-collapsed.jpg`. Slow: `inventory-sw-slow-390.jpg`, `inventory-en-slow-1440-collapsed.jpg`, `inventory-en-slow-3440.jpg`.

### Cross-cutting (all 264 cases)

| Condition (spec) | Result |
|---|---|
| No horizontal overflow (F-9) | PASS, 264/264 |
| No clipped or ellipsised heading, body or action text, EN or SW (O-2 spirit, S-12) | PASS, 0/264 |
| No page errors | PASS, 0/264 |
| Scrollbar strip held the same way: the content left edge is identical across all six states for each width/sidebar pair (18 · 113.6/337.6 · 124/348 · 160.5/356 · 920.5/1032.5), and the 15 px strip is reserved in every state (M-6) | PASS |
| Expanded vs collapsed: identical state geometry; only the column origin moves (F-4 layout part; the toggle animation was not exercised) | PASS |
| Dark navy direction: every surface is navy (state card = admin surface; secondary actions' background luminance 0.014), and the one primary action is admin blue. No white or washed-out panels, although `Button variant="secondary"` still carries `bg-white text-slate-900` utilities (`ui.tsx:80`) that something overrides | PASS (observed). Source utilities: see note N-3 |

**Spec note.** S-1/S-2 said "the lattice centre". The lattice itself sits
21.5 px above the workspace centre because its label hangs below it; the group of
lattice plus label is centred exactly. `brain/DESIGN.md` asks for the *loader*
to be centred, so I have clarified S-1/S-2 to "loader group" and stated that the
workspace excludes the scrollbar strip (see spec changelog). Under the old literal
wording, the result would have been a 21.5 px vertical miss.
## Findings

| ID | P | Evidence | Finding | Where | Acceptance condition |
|---|---|---|---|---|---|
| R-1 | P2 | Observed in capture (44/44 filtered cases, all widths, EN/SW, both modes) | **"Clear filters" in the filtered-empty card drops keyboard focus to `<body>`.** The button unmounts when the list returns, so a keyboard user starts again from the top of the document. The text "Clear filters" control in the filter row (`CatalogueWorkspace.tsx:44`) also unmounts after clearing, so it likely does the same *(source-only, not measured)*. | `src/components/admin/CatalogueStates.tsx:37` → `CatalogueWorkspace.tsx` `clearFilters` | Spec S-8: after Enter or click on either Clear control, `document.activeElement` is the search input (or the first card's link), never `body`. Check with `review-ui-01.mjs` (`afterClear`). |
| R-2 | P3 | Observed in capture + source | **Forbidden uses the same `package` icon as Inventory's first-use empty state.** Only the wording tells "you may not see this" from "there is nothing yet". | `CatalogueStates.tsx:12` (forbidden) vs `:34` (empty, inventory) | Spec S-7–S-11 intro: on each route, every state's icon differs from every other state's. Suggested: the existing `shield` icon for forbidden, as the sidebar already uses it for permissions. |
| R-3 | P3 | Observed in capture (1440 E/C, 3440 E/C; every width ≥ 480 container) | **The error state's action row mixes heights:** **Try again** is 48 px (`Button`, `.admin-button` min-height 48, `admin.css:133`) beside **Back to overview** at 44 px (`.admin-link-button`, `admin.css:140`). The tops differ by 2 px. Empty/forbidden links (44) vs filtered Clear (48) repeat the mismatch across states. | `CatalogueStates.tsx:22-23`; `admin.css:133,140` | F-5 / S-12: every action inside one `.admin-state-actions` row has the same height (±0) and top (±0); across all `AdminState` actions, primary and secondary targets share one height (48 px recommended, matching the order action spec O-4). |

**Notes (not UI-01 rework; for Lead routing)**

- **N-1 (pre-existing, observed in capture):** at 390 the filter tab strip is cut at the right edge (`media-sw-empty-390.jpg`, tab row y≈70–120, "Missing p…" at x≈298–361) and the search placeholder is truncated (y≈176). `FilterTabs` and the placeholder are older than UI-01. Condition: at 390/430 every tab label is fully visible or the strip shows a visible "more" affordance (a fade plus a scroll hint), and the placeholder fits or is shortened.
- **N-2 (scope, observed in fixture):** in Kiswahili the state card is Kiswahili, but the surrounding page (tabs, "Clear filters", "0 of 1 products", select labels, page title) stays English, giving two languages on one screen (`inventory-sw-filtered-1440-collapsed.jpg`). Live admin has no Kiswahili today, so users can't see this. If Lead ever enables a Kiswahili admin, the condition is: no screen mixes languages.
- **N-3 (source-only):** `Button variant="secondary"` still carries light-theme utilities (`bg-white text-slate-900 border-slate-200`, `ui.tsx:80`). It renders navy in every capture, so another rule wins. Keep it that way: a future CSS change must not let these utilities surface as a white button on the navy workspace.
- **N-4 (evidence quality):** for the next state change, Frontend's harness should record numbers (centre against the workspace, gaps above/below, action heights, focus target) rather than only `"passed"`, and capture every state collapsed as well as expanded. My `review-ui-01.mjs` can be reused for this.

## Review decision

**Accept with follow-ups.**

UI-01 meets the composition requirements of the spec for every state reviewed:

- the forbidden state is complete and recoverable (U2 closed);
- first-use and filtered empty are distinct (UX-01 DEF-9 closed);
- the error state is honest and retryable, with no stock numbers shown (U3 presentation);
- loading and slow are cardless and centred in the workspace;
- the empty and forbidden cards fill the space below the controls;
- there is no overflow, no clipped EN/SW copy, the scrollbar strip is held consistently, and the dark navy direction is kept;
- these hold in both sidebar states and at all seven widths.

The defects found are a focus-management gap and two consistency points. None of them blocks the merged change.

The decision rests on **isolated-fixture evidence only**. QA-02 still has to confirm the same states in the authenticated runtime (real shell, real fonts, real refresh).

### Prioritised follow-ups for Frontend

1. **R-1 (P2).** Move focus to the search input after either Clear control (filtered-empty card and filter row). Re-run `node docs/qa/UX-01/review-ui-01.mjs`; expect `afterClear` ≠ body in 44/44.
2. **R-3 (P3).** Unify `AdminState` action heights: secondary link-buttons inside `.admin-state-actions` at 48 px, matching `Button`. Shared CSS, so do it once in `admin.css` rather than per page.
3. **R-2 (P3).** Give forbidden its own icon (`shield`).
4. **N-1 (P3, separate small task).** `FilterTabs` overflow affordance and the search placeholder at 390/430.

For Lead (not Frontend): N-2 is a scope decision on whether there is a Kiswahili admin. N-4 changes the evidence format for future UI tasks.
