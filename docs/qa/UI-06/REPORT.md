# UI-06: Catalogue state follow-ups

## Outcome and changes
Merged setup/granular-workspace-2026-12-09 by fast-forward to 27e72b3; working tree clean before and after merge. Applied the fixes in requested order:

1. **R-1 — 728de9f:** src/components/admin/CatalogueWorkspace.tsx:14,37,42. A typed ref points to the persistent search input. Both Clear controls use clearFilters, which resets all filters and focuses that input. No timer or additional render/effect is needed: the input stays mounted and retains focus through the update.
2. **R-3 — 22318f1:** src/app/(admin)/admin/admin.css:432. Shared rule gives admin-button and admin-link-button children of admin-state-actions a 48 px minimum height. Link-buttons elsewhere retain their existing 44 px rule. Side-by-side actions align at the top; the existing stacked mobile layout is preserved.
3. **R-2 — 7c6a8d7:** src/components/admin/CatalogueStates.tsx:12. Forbidden and signed-out now use the existing shield icon. Inventory empty stays package, media empty stays image, filtered stays search, and recovery stays sync.

Reviewed the final React changes against the React best-practices skill: the interaction remains in its event handler, the DOM ref is typed, no timeout/effect or new data dependency is introduced.

## Reproduction and verification
Each browser assertion failed before its corresponding fix:
- Focus: Enter on the 390 px EN inventory empty-card Clear did not focus search.
- Action sizing: secondary error action measured 44 px rather than 48 px.
- Icon: forbidden SVG was the package path rather than the shield path.

Each fix passed its focused browser phase before its separate commit. Final combined evidence was collected against application commit 7c6a8d7.

Commands and fresh results (9 December 2026):
- node docs/qa/UI-06/build-fixture.mjs: PASS; isolated fixture build.
- node docs/qa/UI-06/check.mjs focus: PASS, 112 cases.
- node docs/qa/UI-06/check.mjs actions: PASS, 140 states.
- node docs/qa/UI-06/check.mjs icons: PASS, 56 states.
- node docs/qa/UI-06/check.mjs all: PASS, all of the above together plus four JPGs.
- npm run lint: PASS.
- npx tsc --noEmit -p .: PASS.
- npx vitest run: PASS, 415 tests across 32 files.
- npm run i18n:check: PASS, 343 keys.
- git diff --check and staged diff check: PASS.

Browser matrix: 390, 430, 768, 1024, 1440, 1920 and 3440 CSS px; inventory/media; EN/SW; reduced motion.
- 112 focus assertions = seven widths × two modes × two locales × two Clear controls × Enter/click. Each checks document.activeElement after the product card returns.
- 140 action assertions = seven widths × two modes × two locales × five states (error, forbidden, signed-out, empty, filtered). Every action measures exactly 48 px. Horizontal error pairs also have identical top positions; stacked mobile actions are separate rows.
- 56 icon assertions check the actual rendered shield SVG in forbidden and signed-out states.
- No browser page errors or document horizontal overflow in the state matrix.

## Screenshots
Four JPGs, visually inspected; quality 75, all below 150 KB. No clipped copy or action overlap observed. Desktop error actions align; mobile actions retain their full-width stacked arrangement.

| State | Width | Image | Bytes |
| --- | --- | --- | --- |
| Error | 390 | [JPG](inventory-en-error-390.jpg) | 19,682 |
| Forbidden | 390 | [JPG](inventory-en-forbidden-390.jpg) | 17,383 |
| Error | 1440 | [JPG](inventory-en-error-1440.jpg) | 29,555 |
| Forbidden | 1440 | [JPG](inventory-en-forbidden-1440.jpg) | 31,335 |

Preview rejected the Windows JPG path; images were loaded and inspected directly and are linked above.

## Evidence scope, limitations and handoff
Evidence is isolated Playwright interaction/geometry assertions, actual-component screenshots and offline unit/static checks. This is not an authenticated admin end-to-end test or a release approval. No database reads/writes, live roles or session changes, screen-reader audit, production build or normal-motion animation verification. SW is exercised through the fixture locale provider; admin language behavior is unchanged.

Harness copied from UI-05 into this folder. Build output stays in locally ignored render/ and is not committed. No logs or build output included. Chromium closes in finally on success or failure; no server or background process was started or left running.

Next useful task: lead/Design Critic reviews these three fixes and four captures, then integrates the commits into the setup branch.
