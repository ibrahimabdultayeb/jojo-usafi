# UI-01 — catalogue identity and admin recovery

Status: needs-review. Owner: Jojo — Frontend (Codex / GPT-6).
Base: dd96ea9, branch granular/jojo-frontend-c4b3e9.
Implementation checkpoint: f8466ba; the subsequent evidence commit includes the final tests and this report.

## Outcome

U2 reproduced in both routes: denied access rendered null children. U3 reproduced with mocked identity RPC failures: getAdminCatalogue resolved a successful empty/partial catalogue instead of rejecting. Before implementation the focused run had six failing tests and one passing test.

Identity RPC errors (including data=true with an error) and invalid/missing identity now throw before any products query. A genuine false identity throws CatalogueForbiddenError. Inventory/media catch only this denial; all other failures reach their Next.js error boundaries. No identity failure can select the old public-column query or manufacture zero reserved stock.

Both routes reuse AdminState via CatalogueStates for forbidden, first-use empty, filtered-empty and retryable unavailable states. Media has its own empty title. Forbidden returns to overview (or sign-in for a signed-out authorization result), empty links to products, filtered-empty clears the actual workspace filters, and unavailable refreshes/resets through React's transition. Loading and slow feedback reuse AdminLoadingState. Recovery uses the shared cardless option. No production delays were introduced.

## Changed application paths

- src/lib/catalogue/admin.ts and admin.test.ts
- src/app/(admin)/admin/inventory/{page,error,loading}.tsx
- src/app/(admin)/admin/more/media/{page,error,loading}.tsx
- src/components/admin/{AdminState,CatalogueStates,CatalogueWorkspace}.tsx
- src/components/admin/catalogue-routes.test.ts
- src/lib/i18n/dictionaries/{en,sw}.ts — new keys only
- docs/qa/UI-01/** — isolated harness, captures, logs and this report

## Checks actually run

| Command | Result |
| --- | --- |
| git log --oneline -1; git status; git remote -v | Required base verified, clean starting tree, own branch |
| npm ci | Passed; dependency audit reported 16 existing vulnerabilities (8 moderate, 6 high, 2 critical); no dependency changes |
| npm test -- src/lib/catalogue/admin.test.ts src/components/admin/catalogue-routes.test.ts | Before fix: 6 failed / 1 passed; first after-fix run: 7 passed |
| npm run typecheck | Passed on final code |
| npm run lint | Passed on final code and harness |
| npm test | Final: 274 tests passed across 24 files |
| npm run i18n:check | Passed: 292 keys |
| npm run build | Passed; production compile, type/lint and page generation completed |
| node docs/qa/UI-01/build-fixture.mjs | Passed, actual components and application styles bundled for file-based isolated rendering |
| node docs/qa/UI-01/capture.mjs | Passed: 168 reduced-motion cases, each with screenshot and no horizontal page overflow |
| node docs/qa/UI-01/keyboard.mjs | Passed: 168 normal-motion/collapsed cases, 56 additional screenshots |
| node docs/qa/UI-01/verify.mjs | Re-ran typecheck, lint, test and i18n:check; each exit code 0 in check-results.json |
| git diff --check | Passed |

The final route tests execute compiled actual route functions with isolated authorization/catalogue dependencies. They cover denial before query, genuine non-staff identity, propagated outage, and successful empty catalogue for both routes. Query tests mock Supabase and assert no product query on identity failure.

Harness setup initially failed on JSX-preserving configuration, then an undefined browser process variable; both were fixed in the isolated build only. Initial lint included generated bundles and scratch edit scripts; scratch files were removed and the generated bundle is marked as generated for lint. Final lint passes. The normal application configuration was not changed.

## Browser evidence

Evidence level: source + isolated fixture; NOT authenticated runtime.

All actual CSS widths: 390, 430, 768, 1024, 1440, 1920, 3440; height 900.
Both inventory/media and EN/SW state copy.

- browser-results.json: forbidden, first-use empty, filtered-empty, unavailable, loading, slow; expanded fixture shell; reduced motion.
- keyboard-results.json: forbidden, empty, filtered-empty, unavailable, loading, success; collapsed fixture shell; normal motion.
- Tab traversal reaches recovery actions; Enter clears real workspace filters and changes error into pending loading in the fixture.
- Centering measured within the available loading section; no loading card.
- Slow state uses Playwright clock advancement of the existing 12-second threshold, never a production delay.
- screenshots/: 224 PNGs named route-language-state-width[-collapsed-normal].png.
- render/index.html: runnable isolated preview; query parameters mode=inventory|media, locale=en|sw, state=forbidden|empty|filtered|error|loading|slow|success, collapsed=true.
- Agent visually inspected inventory-en-loading-3440, media-sw-empty-390, inventory-sw-error-430, media-en-slow-1440. Design Critic should review the full capture pack.

The harness uses actual CatalogueWorkspace/CatalogueStates/AdminState, actual global/admin styles, and a simplified shell with the existing sidebar width attributes. Next link/router/image are test adapters. Success data is explicitly labelled FIXTURE-ONLY. Retry's framework refresh is mocked; this proves action wiring and recovery presentation, not a real server retry. No live product, customer, order or account fixture was created.

## Content review: every new key

`adminCatalogue.forbiddenTitle`, `adminCatalogue.forbiddenBody`, `adminCatalogue.back`, `adminCatalogue.signIn`, `adminCatalogue.errorTitle`, `adminCatalogue.errorBody`, `adminCatalogue.retry`, `adminCatalogue.loading`, `adminCatalogue.slow`, `adminCatalogue.reload`, `adminCatalogue.inventoryEmpty`, `adminCatalogue.mediaEmpty`, `adminCatalogue.emptyBody`, `adminCatalogue.products`, `adminCatalogue.filteredTitle`, `adminCatalogue.filteredBody`, `adminCatalogue.clear`

English and Kiswahili were added together. The existing admin root is explicitly English-first and does not provide a locale selector/provider; no /sw/admin route was invented. The new states consume the existing LocaleProvider and are verified in both languages in isolation. Existing page headings, filter controls and stock labels remain English. A fully selectable Kiswahili admin experience would require Lead to expand scope to admin layout/navigation and existing copy.

## Limitations and handoff

No authenticated runtime is available. No shared-data mutation scripts, QA account resets, Sheet writes, database resets or deployment ran. Build is not proof of authenticated access or successful data reads. No production release approval is implied.

No original before screenshots were captured; before evidence is the failing regression run. Screenshots show post-fix isolated fixtures, not the complete authenticated shell. Normal/reduced-motion modes were exercised, but temporal animation fidelity and screen-reader announcements were not audited.

Lead: review both commits, route Design Critic to this capture pack and QA to the query/route regressions. Content reviews the keys above. After QA-01, QA-02 should verify authenticated denial, outage/retry and session changes against the integrated candidate. Other consumers of getAdminCatalogue now fail closed on non-staff; their route-specific forbidden presentation remains outside UI-01.
