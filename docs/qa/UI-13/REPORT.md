# UI-13 — Need-tile spacing and CTA arrows

Status: **needs-review**. Both fixes implemented and verified on 9 December 2026. No database writes or deployment.

## Outcome and checkpoints

Setup fast-forwarded cleanly from 528c208 to **b9bd8fb** on granular/jojo-frontend-c4b3e9. Working tree was clean after setup. Read Design's UX-03 fix list and UI-12's 1024 px findings.

- **0e9c105 — Fix 1:** one shared grid rule for half-width tiles from 640 through 1279 px. Eyebrows/headings span the tile; brand text and art occupy separate columns; CTA has its own row below. Two eyebrow and three heading line-heights reserve alignment across paired tiles. Product cut-outs remain 110 px high in that range.
- **45d63a6 — Fix 2:** inline CTA text with the final word and arrow kept together in a nonwrapping span. Applies equally to all tiles and both languages.
- This evidence commit records the extended Design measurement scripts, before/intermediate/final data, accessibility checks, screenshots and this report.

No per-language or per-tile fix was added. The full-width laundry tile is excluded from the half-width rule. Existing phone layout rules are unchanged; only the shared CTA presentation changes on phones. Copy, product imagery and desktop composition remain intact.

## Reproduction and changes observed

Fresh baseline on this copy's production server reproduced all five 1024 px overlaps:

| Tile part | Before | Final |
| --- | --- | --- |
| EN Housekeeping CTA | 16×16 px | none |
| EN Personal care CTA | 16×16 px | none |
| SW Housekeeping heading | 13×22 px | none |
| SW Housekeeping CTA | 52×17 px | none |
| SW Personal care CTA | 16×16 px | none |

SW Personal care at 1024 now takes **two lines**, down from four. The Fix 1 checkpoint passed separate production measurements at 900/1024 in EN/SW before Fix 2.

Final acceptance: **22 locale/width cases, 110 tiles, 440 tile-part checks**, all clear of image boxes and unclipped. No CTA exceeds two lines. Personal care never exceeds three. No home/shop horizontal overflow or page/hydration errors.

| Width | Personal care lines EN / SW | Maximum CTA lines EN / SW |
| --- | --- | --- |
| 390 | 2 / 2 | 1 / 2 |
| 430 | 2 / 2 | 1 / 2 |
| 768 | 1 / 1 | 1 / 1 |
| 900 | 1 / 2 | 1 / 1 |
| 1024 | 1 / 2 | 1 / 1 |
| 1100 | 1 / 2 | 1 / 1 |
| 1199 | 1 / 2 | 1 / 1 |
| 1280 | 2 / 3 | 1 / 1 |
| 1440 | 2 / 3 | 1 / 1 |
| 1920 | 2 / 3 | 1 / 1 |
| 3440 | 2 / 3 | 1 / 1 |

At 390 and 430, every CTA arrow in both languages sits on its last text line: **20/20 phone checks**. The measurement requires the arrow's vertical centre to be inside the final word's text rectangle. All 110 final arrows also pass that check. Earlier before/fix1 datasets retain the weaker overlap-only observation under the distinct name arrowOverlapsLastLine; only final arrowOnLastLine is acceptance evidence.

## Changed files

- src/views/showroom.css — shared responsive grid and inline CTA styles.
- src/components/home/Showroom.tsx — NeedTileCta keeps the final word and arrow together.
- docs/qa/UX-03/measure.mjs — expanded default widths, optional output/width/shot settings, arrow geometry, 150 KB screenshot limit.
- docs/qa/UX-03/evaluate.mjs — derives widths from captured data, optional output location, complete UI-13 acceptance checks and nonzero exit on failure.
- docs/qa/UI-13/ — before.json, fix1.json, raw.json, results.json, accessibility.mjs/json, four JPGs and this report.

Historical UX-03 results and images were not overwritten.

## Verification

Candidate source: **45d63a6**, plus the QA scripts in this evidence commit.

| Command | Result |
| --- | --- |
| npm run lint | PASS; repeated after QA-script edits |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS — 646 tests / 49 files |
| npm run build | PASS — 220 generated pages |
| git diff --check | PASS |
| node docs/qa/UX-03/measure.mjs | Completed all 22 production cases |
| node docs/qa/UX-03/evaluate.mjs | PASS, exit 0 — 440 tile-part checks |
| node docs/qa/UI-13/accessibility.mjs | PASS, exit 0 — four reduced-motion/keyboard cases |

Production server: **next start -p 3013**, built from this worktree, signed out, real development catalogue, CSP enforced. Measurement settings:

```powershell
$env:UX03_BASE="http://localhost:3013"
$env:UX03_OUT="docs/qa/UI-13"
$env:UX03_WIDTHS="390,430,768,900,1024,1100,1199,1280,1440,1920,3440"
$env:UX03_SHOTS="sw-390-needs,sw-1024-needs,en-1024-needs,sw-1440-needs"
node docs/qa/UX-03/measure.mjs
node docs/qa/UX-03/evaluate.mjs
node docs/qa/UI-13/accessibility.mjs
```

The long capture exceeded the terminal tool's output window. Its log continued advancing; no duplicate measurement run was started. It completed all 22 cases and wrote raw/results data. The evaluator was rerun separately to obtain an explicit exit 0. Build and run logs remain ignored under tmp/UI-13-*.

The four supplemental production cases cover EN/SW at 390/1024 with reduced motion: all five tile links receive focus in DOM order with Tab, Enter on the first tile opens the expected shop category, and no horizontal overflow occurs.

The production server was **stopped after verification**, port 3013 has no listener, and its temporary Preview tab was closed. No other server was stopped.

## Four visual captures

Exactly four JPEGs at quality 72, each below 150 KB; all visually inspected.

| Capture | Bytes |
| --- | ---: |
| [SW phone, 390 px](img/sw-390-needs.jpg) | 34,063 |
| [SW tablet/laptop, 1024 px](img/sw-1024-needs.jpg) | 55,778 |
| [EN tablet/laptop, 1024 px](img/en-1024-needs.jpg) | 54,459 |
| [SW desktop, 1440 px](img/sw-1440-needs.jpg) | 73,052 |

The 1024 grid keeps paired headings, image rows and CTAs aligned, with visible space between brand text and cut-outs. The phone Housekeeping arrow follows “nyumba” on the last line. Desktop tiles retain their larger cut-outs and established composition. Design review remains the final visual judgement.

## Limitations and next action

Evidence is Chromium on this copy's actual production build with read-only public catalogue requests, not a fixture or authenticated checkout. Normal-motion measurements plus reduced-motion keyboard checks ran. Other browsers and deployed environments were not tested. No shared-data mutation suite, production deployment or release approval.

Next: Lead/Design review the four captures and integrate the two fix commits plus this evidence commit.
