# UX-02b — Re-check of K-2, K-3, K-4 after UI-09

Reviewer: Jojo — Design Critic · 2026-12-09 · branch `granular/jojo-design-critic-a108f3`,
merged with main `setup/granular-workspace-2026-12-09` at `66b1f57`, which contains UI-09 (`0103c70`).
Acceptance conditions are from `docs/qa/UX-02/review.md`. Evidence level: **local production runtime with the CSP enforced**, observed, plus one labelled DOM simulation (K-2).

## Result

| Item | Result | Key numbers |
|---|---|---|
| **K-2** Badge and sold-out pill on a phone card | **PASS** | 390/430/768 × EN/SW, all 6: both pills 1 line, 23 px tall; pill right edge 16–140 px inside the card (needed ≥ 12); no overlap. Before (UX-02, SW 390): badge 2 lines, 38 px; "IMEISHA" 8 px **past** the card edge. Live badges: 19/19 one line, 0 clipped, at every width. |
| **K-3** Tile text vs cut-outs | **PASS** | `overlapsImageBox` is `null` for every tile part (eyebrow, heading, brands, CTA) in all 5 tiles at 390, 430, 768 and 1440, EN and SW (0 of 160 checks). Before: SW 390 laundry heading 37×26 px; housekeeping 13×20 (SW) and 20×20 (EN). |
| **K-4** Active filter tab visible | **PASS** | 6 filtered URLs × EN/SW × 390/430 (24 loads): the active tab is fully inside its strip **in the first frame the strip is rendered**, in 24/24. Throttled (slow network + 4× CPU, the two right-most filters, EN/SW, 390): 4/4. Page scroll 0 in every case. |
| Visual verdict | **PASS** | The new phone tile grid keeps the dark navy/green tiles, a clear eyebrow → heading → brands → CTA order, and separates every cut-out from text. Two cosmetic observations, no defects (below). |
| Homepage regressions | **None found** | No horizontal overflow and no unexpected clipping at 390, 430, 768 or 1440 in either language. Hero, section headings and nav are identical to UX-02 wherever UX-02 has a baseline. |
| React #418 | **Not seen** | 0 hydration (#418) or other page errors in about 78 loads, including about 20 English filtered-shop loads. Not investigated further (AP-03 owns it). |

K-2, K-3 and K-4 are closed.

## Method

- **Server:**
  - `npx next build`, then `npx next start -p 3005`; production build of main at `66b1f57`.
  - Signed out, normal development data, read-only.
  - **CSP enforced** (`bypassCSP` off). The response policy has no `unsafe-eval` and keeps `upgrade-insecure-requests`. Pages became interactive under it: add-to-cart worked in all 8 locale/width sets.
  - Unlike UX-02, which needed the dev-server bypass, no harness workaround was used here.
- **Scripts** (all settings are opt-in environment variables; their defaults still reproduce the accepted UX-02 run):
  - `docs/qa/UX-02/capture.mjs`:
    - `UX02_PLAN="sw:390,430,768,1440;en:390,430,768,1440"`, `UX02_OUT=docs/qa/UX-02/recheck-ui-09`, `UX02_SHOTS=<4 names>`, `UX02_BYPASS_CSP=0`;
    - the K-2 simulation now reads the sold-out pill's class string **from `ProductCard.tsx`** (`rounded-full whitespace-nowrap bg-white/90 …`), so it tests UI-09's markup, not my old copy;
    - its overlap flag now requires both axes, since a pill wrapping to a second row is allowed;
    - region shots are taken at scroll 0, so the sticky header no longer covers section tops.
  - `docs/qa/UX-02/capture-extra.mjs`: `UX02_EXTRA_KEYS` for the same 8 sets, measurement only. Its tile records now keep the heading text as `title` (UX-02 overwrote it).
  - `recheck-ui-09/tabs.mjs` (new, K-4):
    - discovers the 6 filter URLs from the real strip (`?category=housekeeping|laundry-care|personal-care|vehicle-care|washroom-and-surface-care`, `?need=kitchen`);
    - loads each fresh with an init-script recorder that samples **every animation frame from document start**;
    - records when the strip first exists, whether its active tab is visible in that frame, first contentful paint, and the page scroll.
  - `recheck-ui-09/evaluate.mjs` applies the acceptance conditions literally and writes the compact `recheck-ui-09/recheck.json`.
- **Data:** `recheck-ui-09/measurements.json` (8 sets) and `recheck-ui-09/tabs.json` (28 tab cases).
- **Images**, 4 JPEGs at quality 72, 6–43 KB (129 KB in total), in `recheck-ui-09/img/`:
  - `sw-390-home-needs.jpg` and `en-390-home-needs.jpg`: the new phone tile grid (K-3, visual);
  - `sw-390-shop-kitchen.jpg`: the "Jikoni" tab visible and active (K-4);
  - `sw-390-SIMULATED-badge-soldout.jpg`: a simulated sold-out best seller (K-2).

## K-2, K-3, K-4 in detail

**K-2: badge plus sold-out pill (simulated on a live card with the component's own classes).**

| Case | Badge | Sold-out pill | Pill right vs card | Second row | Overlap |
|---|---|---|---|---|---|
| sw-390 | Inayouzwa zaidi 124×23, 1 line | Imeisha 68×23, 1 line | −85 px | yes | no |
| sw-430 | 124×23, 1 line | 68×23, 1 line | −105 px | yes | no |
| sw-768 | 124×23, 1 line | 68×23, 1 line | −140 px | yes | no |
| en-390 | Best Seller 94×23, 1 line | Sold out 78×23, 1 line | −76 px | yes | no |
| en-430 | 94×23, 1 line | 78×23, 1 line | −96 px | yes | no |
| en-768 | 94×23, 1 line | 78×23, 1 line | −16 px | no (same row) | no |

- Badge right edge vs card: −30 to −115 px.
- "Imechaguliwa" (Featured) is 110 px, 1 line (66% of the card at 390). "Featured" is 79 px.
- Source: `ProductCard.tsx:38-54`. The row is now `flex flex-wrap … whitespace-nowrap`, and both pills are `whitespace-nowrap`.

**K-3: tile text vs cut-outs.**

| Width | SW heading lines (tiles 01–05) | EN heading lines | Overlaps |
|---|---|---|---|
| 390 | 2, 3, 3, 2, 2 | 2, 2, 2, 2, 2 | none |
| 430 | 2, 2, 3, 2, 2 | 2, 2, 2, 2, 2 | none |
| 768 | 1, 2, 2, 1, 2 | 2, 2, 2, 2, 1 | none |
| 1440 | 2, 3, 3, 2, 2 | 2, 2, 2, 2, 2 | none |

The laundry heading now wraps ("Fua, lainisha, / anika.") inside its 58% copy column at 390 and 430, instead of running under the Ozone bottle.

**K-4: active tab on first paint.**

- Why it now works on first paint: `ShopControls` is inside a `<Suspense>` placeholder (`ShopView.tsx`), so the server HTML contains no tab strip. The strip first appears when the page's script renders it, and `FilterTabs`' `useLayoutEffect` sets its scroll before that frame is painted. Users never see the strip in the wrong position.
- Normal speed: the strip appeared between 51 ms before and 1 ms after first contentful paint, with the active tab already visible, in 24/24 loads.
- Throttled: the strip appeared 5–74 ms after first contentful paint, with the reserved placeholder shown until then, and already scrolled, in 4/4.
- Examples (settled):

| Case | Active tab | Its span in the strip | Strip scroll |
|---|---|---|---|
| sw-390 `?need=kitchen` | Jikoni | 275–350 of 351 px | 568 |
| sw-430 `?need=kitchen` | Jikoni | 315–390 of 391 px | 528 |
| en-390 `?need=kitchen` | Kitchen | 262–350 of 351 px | 581 |
| en-430 `?need=kitchen` | Kitchen | 302–390 of 391 px | 541 |

The page never scrolls (0 in all 28 cases), as UI-09 intended ("change only this strip's horizontal offset").

## Visual verdict

**The new phone tile grid passes against `brain/DESIGN.md`:**

- No cut-out covers text (*product images never cover text*) in either language at 390 or 430 (`img/sw-390-home-needs.jpg`, `img/en-390-home-needs.jpg`; 430 checked at full resolution from a temporary full-page capture).
- The hierarchy reads cleanly: eyebrow → full-width heading → brand line (left) beside the cut-out (right) → CTA at the bottom, with aligned arrows.
- The dark navy/green tile direction and the laundry tile's bottle pair are preserved.
- Tiles in each row share the same height and bottom-aligned CTAs.

**Observations (cosmetic, not defects; no action needed unless Lead wants polish):**

1. At 390 in Kiswahili, tile 04's eyebrow "04 · USAFI WA NYUMBA" wraps to 2 lines, so its heading starts about 14 px lower than tile 05's in the same row. At 430 it fits on one line.
2. Where neighbouring headings wrap to different line counts (e.g. Kiswahili tiles 02 and 03), the cut-outs in that row sit about 10 px apart vertically, because the image row follows the heading.
3. The cut-outs are smaller than before (a fixed 110 px image row) but remain clearly recognisable products.
4. On a simulated sold-out best seller, the two pill rows cover the top ~50 px of the photo (near the bottle cap). The pills are legible and nothing is clipped. This only affects sold-out best sellers.

## Homepage regressions, React #418, limitations

- **Homepage:** at 390, 430, 768 and 1440 in both languages:
  - no horizontal overflow, and no clipped or ellipsised text apart from the intentional skip link and hover cues;
  - hero heading, hero buttons, section headings and nav widths identical to UX-02 for every locale/width that UX-02 measured.
- **Full-page review:** the temporary full-page captures (390 and 430, EN/SW; not committed) show the full section order intact: hero, brands, needs, shelf, Surfex, why, proof, ordering, closing, footer. There are no blank bands and no other layout change.
- **React #418:** not seen. There were 0 page or console hydration errors in about 78 loads: 32 page loads and 8 tile-measurement loads in the capture scripts, 28 fresh filtered-shop loads plus 6 filter-discovery navigations, and 4 full-page homes. About 20 of the loads were English filtered-shop pages. Recorded only, not chased (AP-03).
- **Limitations:**
  - Local production build on this PC, not the deployed site.
  - Chromium only.
  - K-2 is a DOM simulation, because today's data has no sold-out best seller.
  - The throttled K-4 pass covers 4 cases, not all 24.
  - K-1 (English category names) and K-5 (English accessible labels) are outside this re-check and still open, waiting on Content (Q1, Q4 in `review.md`).
- **Housekeeping:** the production server was stopped after the run. Nothing outside `docs/qa/UX-02/` was written apart from the git-ignored `.next/` build output, and no database writes were made.
