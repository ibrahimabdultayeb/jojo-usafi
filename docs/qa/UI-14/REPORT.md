# UI-14 — Admin catalogue false-empty guard

Status: **needs-review**. Implemented and verified on 9 December 2026; no deployment or database writes.

## Outcome and checkpoints

Setup fast-forwarded cleanly from 19c39d8 to 80145f4 on granular/jojo-frontend-c4b3e9; status was clean after setup. Origin remains the Jojo Usafi repository.

- 13a44ed: shared false-empty guard and reader regressions.
- 34e358b: catalogue action and additive EN/SW key.
- fca5ed7: Products recovery, completed empty-state wiring, Products/overview regressions.
- This evidence commit records the harness and final report. Checks below ran against fca5ed7 plus this harness.

Source reproduction: the original getAdminCatalogue mapped a successful [] response straight to products: [] and zero totals after the identity RPC. RLS can produce that response without an error.

The shared reader now checks anonymous product_shelf and a head-only staff products count when the row read is empty. Either positive count, failed count, or missing count throws into recovery. Only two successful zero counts permit empty. Null product data also fails closed. Normal product rows are retained unchanged and incur no additional count queries. UI-01 identity checks still run first; no public catalogue substitution, service credentials, policy changes or permission bypass.

Inventory and Media genuine-empty actions use /admin/products with adminCatalogue.viewCatalogue: **View catalogue** / **Tazama katalogi**. Only that key was added to each dictionary; no other SW values changed. Products uses the same empty component but links to **/admin/more/catalogue-sync**, because /admin/products would link back to its own empty state.

## Other admin consumers

| Consumer | Result |
| --- | --- |
| Inventory, Media | Shared guard; existing CatalogueRecovery boundaries show the Owner/retry message. |
| Products list | Shared guard; added catalogue-specific error boundary and genuine-empty action. |
| Overview stock/attention counts | Shared guard rejects before rendering stock counts. Existing general admin recovery handles the rejection. Roles without products.view do not show these counts. |
| Product detail | Shared guard rejects before an empty read can become a missing product. |
| Order detail catalogue lookup | Shared guard also applies through getAdminCatalogue. |

Products and overview route tests cover rejection, verified empty and normal results. Reader tests cover RLS-empty/public-nonempty, staff-count disagreement, missing/error counts, missing product data, normal rows and identity failures. Existing Inventory/Media route and EN/SW markup tests remain covered.

## Changed files

- src/lib/catalogue/admin.ts and admin.test.ts
- src/components/admin/CatalogueStates.tsx
- src/components/admin/products/ProductsBrowser.tsx
- src/components/admin/catalogue-routes.test.ts and catalogue-consumers.test.ts
- src/app/(admin)/admin/products/error.tsx
- src/lib/i18n/dictionaries/en.ts and sw.ts
- docs/qa/UI-14/: report, reproducible fixture/build/capture scripts, browser results and four JPGs.

## Verification

| Command | Fresh result |
| --- | --- |
| npm run lint | PASS |
| npx tsc --noEmit -p . | PASS |
| npx vitest run | PASS — 610 tests, 48 files |
| npm run i18n:check | PASS — 367 keys |
| npm run build | PASS — 220 generated pages |
| git diff --check | PASS |
| node docs/qa/UI-14/build-fixture.mjs | PASS |
| node docs/qa/UI-14/capture.mjs | PASS — 126 browser cases |

Browser evidence uses real components with **isolated synthetic data**, not a signed-in Next.js session or live RLS enforcement. Empty, error and normal states were checked for Inventory, Media and Products, EN/SW, at 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels with reduced motion. Assertions cover document overflow, page errors, empty-action label/target, keyboard focus traversal, Owner guidance, no inventory cards on error, and Enter retry reaching fixture loading.

The first harness run caught missing Products empty-state wiring (an edit did not match CRLF text); corrected and all 126 cases rerun successfully. The full test command was repeated with a log because terminal output truncated its summary. No historical pass counts are reused.

Four screenshots, all JPEG quality 72 and below 150 KB, visually inspected:

- [Inventory genuinely empty, EN](inventory-en-empty-390.jpg) — 25,127 bytes.
- [Catalogue recovery, EN](inventory-en-error-390.jpg) — 18,694 bytes.
- [Inventory populated, EN](inventory-en-success-390.jpg) — 24,015 bytes.
- [Products genuinely empty, SW](products-sw-empty-390.jpg) — 17,827 bytes.

No clipped revised copy or overlapping action was observed. Existing mobile filter tabs retain their horizontal scroll behaviour. The harness is available in Preview at http://127.0.0.1:4314/?mode=inventory&locale=en&state=success. Generated bundle and logs remain ignored under tmp/UI-14-render and tmp/UI-14-*.log; the local preview serves only the fixture files.

## Limitations and next action

No database mutations, QA-account resets, shared-data suites, production deploys or live authenticated tests ran. The build reads public catalogue data for prerendering.

An anonymous shelf only proves publicly visible products exist; a staff products count still obeys RLS. If both channels hide every product (for example an entirely withheld catalogue plus broken staff policies), both counts may return zero. This permitted comparison strategy cannot establish privileged ground truth in that case. It also does not detect a partially truncated nonempty catalogue. The guard reports a read/access problem; it does not repair RLS or populate data.

Next: Lead review/integration, then a read-only authenticated check of the real roughly 200-product admin catalogue and a restricted staff session. A policy-independent existence check would need a separately reviewed backend contract if the all-hidden case must also be conclusively distinguished.
