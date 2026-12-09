# UX-03 — Do the three longer CONTENT-08 Kiswahili strings still fit?

Reviewer: Jojo — Design Critic · 2026-12-09 · branch `granular/jojo-design-critic-a108f3`, merged with
main `setup/granular-workspace-2026-12-09` at `cfd71ab` (contains CONTENT-08). Strings from
`docs/qa/CONTENT-08/kiswahili-review.md` (lines 140, 142, 244–247). Evidence level: **local production
runtime, CSP enforced, observed**. Read-only; no ratings.

## Result

| String (characters) | 390 | 430 | 768 | 1024 | 1440 |
|---|---|---|---|---|---|
| Personal care tile heading "Kunawa mikono na usafi wa mwili" (31) | PASS | PASS | PASS | PASS* | PASS |
| Housekeeping tile CTA "Nunua za usafi wa nyumba" (24) | PASS† | PASS† | PASS | **FAIL** (52×17 px over the cut-out) | PASS |
| Shop sort label "Zinazouzwa zaidi kwanza" (23) | PASS | PASS | PASS | PASS | PASS |

\* At 1024 the heading breaks into 4 short lines ("Kunawa / mikono / na usafi / wa mwili") in a 119 px column. That is legible and clear of the cut-out, but cramped. It comes from the same 1024 layout problem below.

† At 390 and 430 the CTA wraps to 2 lines and its arrow sits at the end of the first line (P3 polish, below).

**The one failure is a layout problem, not a wording one.** At 1024 every half-width tile already collides with its cut-out in **both** languages, and UI-12's overlaps are **all still present on main**. The longer Kiswahili CTA makes the Housekeeping one worse: 7×16 → 52×17 px. Changing the copy wouldn't fix it, and the fix belongs in the shared tile CSS (fix list below).

Across all 10 locale/width cases: no horizontal overflow on home or shop, no clipped text, no page or hydration errors.

## Method

- **Server:** `npx next build`, then `npx next start -p 3005`, a production build of `cfd71ab`.
  - Signed out, normal development data.
  - The real CSP (no `unsafe-eval`), with no harness bypass.
- **Measurement:** `docs/qa/UX-03/measure.mjs`, `/sw` and `/en` at 390×844, 430×932, 768×1024, 1024×768 and 1440×900.
  - **Tiles:** each tile's eyebrow, heading, brand line and CTA. For each I record:
    - the words on each rendered line;
    - font size and clipping;
    - the largest intersection of its text line boxes with the cut-out `<img>` boxes, the same method as `docs/qa/UX-02/capture-extra.mjs`.
  - **Sort control:** trigger width, whether the label is clipped or wraps, whether it fits its row, and the filter strip's visible vs scroll width. It also opens the menu and measures every option's **label** (the option's check-mark SVG is excluded; an earlier pass miscounted it as a second line).
  - **Errors:** page errors and hydration (#418) console errors on every load.
- **Summary:** `docs/qa/UX-03/evaluate.mjs` applies the checks and writes the compact `results.json`. The raw per-case output (`raw.json`) is git-ignored and reproducible.
- **Checks applied:**
  - overflow and clipping;
  - text × cut-out intersection must be `null`;
  - a heading's last line must not be a single short word;
  - a CTA must not take 3 or more lines;
  - the sort label must be one line and fully inside its row, and every option label one line and unclipped;
  - every result compared with `/en`.
- **Images**, 4 JPEGs at quality 72, in `img/`:
  - `sw-390-needs.jpg`: the phone tiles with both strings;
  - `sw-1024-needs.jpg` and `en-1024-needs.jpg`: the 1024 overlaps;
  - `sw-1440-shop-sort.jpg`: the sort control with its menu open.

## Per string, per width

**1. Personal care tile heading.**

| Width | Kiswahili lines (font) | English lines | Overlap | Tile height SW / EN |
|---|---|---|---|---|
| 390 | 2: "Kunawa mikono / na usafi wa mwili" (18 px) | 2: "Handwash / & hygiene" | none | 289 / 273 px |
| 430 | 2: same split (18 px) | 2 | none | 289 / 273 px |
| 768 | 2: same split (19 px) | 1 | none | 224 / 224 px |
| 1024 | **4**: "Kunawa / mikono / na usafi / wa mwili" (20.5 px, 119 px column) | 2 | none | 244 / 245 px |
| 1440 | 3: "Kunawa / mikono na / usafi wa mwili" (26 px) | 2 | none | 240 / 224 px |

- At 390 and 430 the heading stays inside the 3-line reserve added by UI-12.
- The 1440 tile row grows 16 px in Kiswahili (one more heading line). That's acceptable; both tiles in the row stay equal height.

**2. Housekeeping tile CTA.**

| Width | Kiswahili | English | Overlap SW / EN |
|---|---|---|---|
| 390 | 2 lines: "Nunua za usafi wa / nyumba" (11 px, 139 px wide) | 1 line | none / none |
| 430 | 2 lines, same split (159 px) | 1 line | none / none |
| 768 | 1 line (300 px) | 1 line | none / none |
| 1024 | 1 line (192 px) | 1 line | **52×17 px** / 16×16 px |
| 1440 | 1 line (317 px) | 1 line | none / none |

- It never takes 3 or more lines.
- At 390 and 430 the Kiswahili row is 16 px taller than English (289 vs 273 px) because of the second CTA line.

**3. Shop sort label.**

| Width | Trigger (both languages) | Label | Same row as filters | Filter strip visible / total | Options |
|---|---|---|---|---|---|
| 390 | 343 px | 285 px, 1 line, not clipped | no (own row) | 351 / 760 px (scrolls, as designed) | 4 × 1 line |
| 430 | 383 px | 325 px, 1 line | no | 391 / 760 px | 4 × 1 line |
| 768 | 705 px | 1 line | no | 713 / 760 px | 4 × 1 line |
| 1024 | 961 px | 1 line | no (the sort shares the filter row only from 1280) | 969 / 969 px | 4 × 1 line |
| 1440 | 234 px | 176 px, 1 line | **yes** | 1127 / 1127 px (all tabs visible) | 4 × 1 line in a 224 px menu |

- The trigger is the same width in both languages, because `WidthReserver` reserves the widest label. So the longer Kiswahili label moves nothing when the language changes.
- At 1440 the sort fits the filter row with every tab still visible (`img/sw-1440-shop-sort.jpg`).

## The 1024 px tile overlaps (UI-12 follow-up)

**Still present on current main. None were fixed, and one got worse.**

| UI-12 finding (1024) | Now on `cfd71ab` |
|---|---|
| EN Housekeeping CTA × cut-out 16×16 px | 16×16 px |
| EN Personal care CTA × cut-out 16×16 px | 16×16 px |
| SW Housekeeping heading × cut-out 13×22 px | 13×22 px ("kuta na zaidi" touches the Multix can) |
| SW Housekeeping CTA × cut-out 7×16 px | **52×17 px**: the new 24-character CTA runs across the can's label, white text on yellow (`img/sw-1024-needs.jpg`) |
| SW Personal care CTA × cut-out 13×16 px | 16×16 px |

These are the only intersections at any measured width: 0 at 390, 430, 768 and 1440 in both languages.

**Cause:**

- At 640 px and up, half-width tiles use the desktop rules in `src/views/showroom.css`:
  - copy `max-width: 62%` (`:320`);
  - the art absolutely positioned at `width: 39%; height: 81%`, behind the text (`:327`);
  - the CTA, `.showroom-tile-link` (`:325`), sits **outside** the 62% copy box, so nothing limits it.
- At 1024 a half tile is only about 250 px wide, so the copy column and the art overlap, and the full-width CTA runs straight across the product.
- UI-09's grid layout only covers phones (`@media (max-width: 639px)`, `:504`).

## Fix list for Frontend

1. **(P2, fixes the only failure here and all UI-12 findings.)** In `src/views/showroom.css`, keep tile text out of the cut-out area for the half-width tiles between 640 and 1279 px. That is shared tile CSS, not a per-language or per-tile override. Two acceptable approaches:
   - extend the phone grid (copy and art in separate columns, CTA below), from `:504` and `:523-537`, to half-width tiles up to the desktop breakpoint; **or**
   - constrain `.showroom-tile-link` to the same width as `.showroom-tile-copy` (letting it wrap), and shrink the art in that range so the copy column and art box never meet.

   **Acceptance:**
   - at 768, 900, 1024, 1100, 1199, 1280 and 1440, in EN and SW, every tile part (eyebrow, heading, brand line, CTA) has `overlapsImageBox = null`;
   - no CTA takes 3 or more lines;
   - 390 and 430 still pass;
   - check with `node docs/qa/UX-03/measure.mjs` after adding those widths.
2. **(P3, optional polish.)** At 390 and 430 the Kiswahili Housekeeping CTA wraps as "Nunua za usafi wa ⟶ / nyumba", with the arrow on the first line, detached from the last word (`img/sw-390-needs.jpg`). Either keep the arrow after the last word (an inline icon at the end of the text run), or let the label wrap as a block with the arrow aligned to its last line.
   **Acceptance:** at 390 and 430 the arrow's box sits on the CTA's last text line.
3. **No change needed** for the sort label or the Personal care heading at phone and desktop widths. The 4-line Personal care heading at 1024 goes away with fix 1 if the copy column widens; re-check that it takes 3 lines or fewer there.

## Notes and limitations

- **Content:** none of the three CONTENT-08 strings needs shortening. Each fits wherever the layout gives it a proper column. The 1024 failure would happen with the old 17-character CTA too (UI-12 measured it at 7×16 px).
- **Seen in passing, outside UX-03's scope:** the shop filter tabs are now in Kiswahili on `/sw` (e.g. "Kufulia", "Usafi wa nyumba", "Usafi wa magari"), so UX-02 K-1 appears fixed. It wasn't re-measured here.
- **Evidence limits:**
  - Local production build and Chromium only, not the deployed site.
  - Real viewport sizes, but desktop scrollbars.
  - Widths between the five measured ones (e.g. 900 or 1199) weren't measured, and the fix-1 acceptance lists them.
- **Housekeeping:** the server was stopped after the run. Only `docs/qa/UX-03/` was written, plus the git-ignored `.next/` build output. No database writes.
