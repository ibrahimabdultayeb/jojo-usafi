# UI-12: Polish and housekeeping

Status: complete, with separate 1024 px observations recorded below.
Base: setup/granular-workspace-2026-12-09 fast-forwarded to a7c68ad. Working tree was clean before edits.

## Changes and commits

1. **edc8d55** — Removed the three tracked stale files under docs/qa/UI-01/render with git rm -r. Added /render/ to UI-01/.gitignore. UI-01/capture.mjs and keyboard.mjs now rebuild current source before opening the harness. UX-01/review-ui-01.mjs now builds the current checkout by default instead of opening a hard-coded external checkout. Explicit UX01B_RENDER overrides remain supported. A fresh UI-01 fixture build passed; generated files remain ignored. Historical screenshots and measurements are untouched.
2. **6828988** — Extended the existing 48 px action selector in src/app/(admin)/admin/admin.css to include direct slow-loader buttons. The reload action stays in its existing layout; no isolated button override. Extended docs/qa/UI-06/check.mjs to include the slow state using Playwright's clock.
3. **53a03b0** — Mobile tile eyebrow/heading minimum heights (2lh/3lh) in src/views/showroom.css align paired tiles. The full-width laundry tile is excluded. ProductCard.tsx uses py-0.5 and gap-0.5 below sm, restoring py-1/gap-1 at sm. Font size, wrapping, card inset and copy are preserved.

## Reproduction and observed changes

- Fresh UI-06 fixture before the fix: the 390 px English inventory slow Reload page button measured **44 px**, failing the 48 px assertion.
- After the shared rule: **168 action-state cases passed**, including slow, error, forbidden, signed-out, empty and filtered states, EN/SW, inventory/media, 390/430/768/1024/1440/1920/3440. **112 keyboard/focus cases passed**. These are isolated current-source fixtures, not authenticated admin sessions.
- Fresh phone tile baseline: heading starts differed by 8.34 px in the SW 390 last row; image starts differed by 6.61 px in the SW 430 middle row. After: all paired headings start 51 px into the tile and image rows start 120.39 px, in EN/SW at 390/430. Paired tiles are now 272.89 px high: up to 32.30 px taller than before. Text remains naturally wrapped; no truncation.
- The current simulated two-pill stack is **40 px** tall at 390 in both languages. Design's prior UI-09 stack was 50 px; this historical comparison is not a fresh baseline capture. A preliminary badge-baseline helper had an over-escaped regex and failed before browser work; it was corrected before the current measurements.
- All four JPGs were visually inspected. The tile whitespace remains balanced, the product cut-outs remain clear of text, and pills remain legible.

## Verification

Application candidate: 53a03b0 (same source content as the final production build).

| Command | Result |
| --- | --- |
| npm run lint | PASS; repeated after QA script edits |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS, 593 tests / 47 files |
| npm run i18n:check | PASS |
| npm run build | PASS |
| git diff --check | PASS |

Own production server: next start -p 3012 from this worktree, CSP enforced. No database writes.
Design scripts run with UX02_BASE=http://localhost:3012, UX02_OUT=docs/qa/UI-12, UX02_BYPASS_CSP=0.
Capture plan: sw:390,430,768,1440;en:390,430,768,1440.
UX02_SHOTS limits output to the four JPGs in img/.
Fresh verification commands:
- node docs/qa/UX-02/capture.mjs — PASS, exit 0; all eight locale/width sets.
- node docs/qa/UX-02/capture-extra.mjs — PASS, exit 0; same eight sets, measurement-only.
- node docs/qa/UI-12/evaluate.mjs — PASS, exit 0. This uses Design's K-2/K-3 criteria without writing into historical evidence.
- node docs/qa/UI-06/build-fixture.mjs, then node docs/qa/UI-06/check.mjs actions and focus — PASS.
- node docs/qa/UI-12/supplement.mjs — completed all ten cases; keyboard/mobile assertions passed, desktop overlap findings retained below.

K-2: 19 px pills at 390/430 and 23 px at 768/1440; one line each, at least 12 px inside the card, no pill overlap. All 19 live badges per case also passed.
K-3: zero intersections in 160 tile-part checks (8 cases × 5 tiles × 4 parts).
No page errors or horizontal overflow in the eight Design cases. Phone paired heading/image/CTA starts align in all four locale/width combinations.

Images (JPEG quality 72): SW home 43,408 bytes; EN home 43,401 bytes; SW simulated sold-out 6,349 bytes; EN simulated sold-out 6,152 bytes. Exactly four JPGs, all below 150 KB.

The capture took longer than the terminal tool's output window. Its log continued advancing; it completed naturally and its exit code was retrieved as 0. No duplicate capture was started. The production server (PID 49004) was stopped after verification; the temporary server Preview tab was closed. Build logs are ignored, while measurements.json, results.json, tile-before/after.json, badge-after.json, supplement.json and admin-actions.json are retained.

## Supplemental findings and evidence limits

supplement.json records reduced-motion and keyboard checks at 390, 430, 1024, 1920 and 3440 in both languages. All ten keyboard checks and horizontal-overflow checks passed. No tile text/image-box intersections at phones, 1920 or 3440.

**Open, outside the modified mobile breakpoint:** at 1024, EN Housekeeping/Personal care CTA image-box intersections are 16x16 px each. SW Housekeeping has a 13x22 px heading intersection and 7x16 px CTA intersection; Personal care CTA is 13x16 px. The desktop rules are unchanged by UI-12. These fresh findings are recorded rather than called a pass or expanded into a desktop redesign. Lead/Design should review them separately.

The supplemental keyboard probe initially hit the first-visit language chooser; it now seeds the explicit locale preference, matching Design's harness. It records desktop overlap failures separately from keyboard/mobile assertions.

Evidence is Chromium on this copy's production build plus isolated admin fixtures. Sold-out best-seller results are explicitly DOM simulations; the live catalogue is not changed. No authenticated end-to-end claim, deployment, shared-data mutation suite or release approval.

Next: Lead/Design reviews the four captures, integrates the commits and triages the 1024 px findings.
