# UI-03 — honest homepage controls

Status: needs-review. Agent: Codex / GPT-6. Role: Jojo — Frontend.
Base: 8d2b55a. Branch: granular/jojo-frontend-c4b3e9.
Implementation checkpoint: a27435c. Final evidence is in the subsequent commit.

## Outcome

Implemented CONTENT-01 Part 1 exactly within the assigned application paths.

- HomeView gates FeaturedShelf on featured alone. The Surfex condition and every component/order remain unchanged.
- Website settings now expose six real sections in page order, using Content's exact labels and hints. Best sellers and Category product rows are removed from the switch list; the full draft still saves unchanged, retaining both columns.
- Promotion hint distinguishes hidden, visible with EN or SW text, and enabled without text (including whitespace-only).
- Product Featured and Best seller hints describe card labels/default shop sorting without promising homepage placement.
- Only English shop.sortFeatured changed to “Best sellers first”; its key, sort URL value and Kiswahili translation are unchanged.
- No changes to FeaturedShelf, Showroom, SurfexStory, showroom-copy, Footer, ShopView, site-content, settings, owner-actions, queries, schema, migrations or catalogue data.

The caller-session security-comment feedback from UI-01 is acknowledged: future replacements must retain the reason for preserving caller RLS rather than merely name it. No out-of-scope catalogue edits were made in UI-03.

## Reproduction and fixtures

Copied only settings-rows.json and catalogues.json from the explicitly supplied read-only main checkout into fixtures/. These are labelled isolated TEST DATA and were never sent to any service.

Before application changes, the final reproduction run had 46 tests: 44 passed, with only F-03 failing in EN and SW because the shelf remained visible after Featured was disabled. before-tests.json records this. After the one-line gate change, all 46 passed (after-tests.json).

Tests compile actual TSX and render it with React server rendering; no parallel production section-selection helper was added. HomeView receives isolated content/catalogue dependencies. Actual Showroom and FeaturedShelf are exercised; motion, cart controls, Next images/links and Surfex presentation are isolated adapters. The unchanged Surfex gating is exercised in HomeView.

Coverage:
- F-01 through F-17 in EN and SW, section ids in exact order. F-04/F-06 prove no effect from the retained unused columns.
- C-01, C-02, C-03, C-04, C-05 and C-08 in both locales: ordered curated SKUs, absent/partial selection, exclusion of flagged non-curated products, empty catalogue.
- Input catalogue order is reversed to prove the shelf's own fixed composition determines output order.
- C-05 checks every actual shelf image src against its showroom cutout; none comes from product.image.
- Eight additional WebsiteSettings render tests: exactly 2 + 6 switches, ordered labels, each section field binding, hand-picked hint, and five promotion visibility/text combinations. Save action is mocked to throw if unexpectedly called.

## Checks actually run

| Command | Result |
| --- | --- |
| git log --oneline -1; git status --short; git remote -v | Base 8d2b55a verified; clean initial working tree, own branch |
| npm test -- src/views/home-sections.test.ts --reporter=json --outputFile=docs/qa/UI-03/before-tests.json | 44 passed, 2 expected F-03 failures before fix |
| npm test -- src/views/home-sections.test.ts --reporter=json --outputFile=docs/qa/UI-03/after-tests.json | 46 passed after fix |
| npm run typecheck | Passed |
| npm run lint | Passed |
| npm test | 328 passed across 26 files; 54 new tests |
| npm run i18n:check | Passed |
| node docs/qa/UI-03/verify.mjs | Runs the four required commands above, records each exit code/output in check-results.json |
| node node_modules/next/dist/bin/next dev -p 3001 | Task-owned local Next development server started |
| node docs/qa/UI-03/capture.mjs | Four public runtime captures and section/shelf assertions passed |
| git diff --check | Passed |

Initial test-harness default-import interop and anonymous fixture-component lint issues were fixed before the final runs. No production import configuration was changed. Existing Vite config-loader warning remains non-failing. Existing src/lib/site-content.test.ts is unchanged and all ten tests pass.

React review: preserved parallel server reads, existing component composition, hook order, keyed switch rendering, disabled/pending controls and full-draft submission. No dependencies, effects or production client state were added.

## Public runtime evidence

Evidence: source + isolated fixture + unauthenticated public runtime. NOT authenticated admin.

Fresh Chromium GETs to http://localhost:3001/ and /sw, at 390 and 1440 CSS pixels (900px viewport height), read the live public storefront. No interception or fixture catalogue is used for these captures.

Every run returned HTTP 200, six curated shelf links, no promotion band, and this unchanged order matching Content's runtime-evidence.md:

hero → brands → needs → shelf → surfex → why → proof → ordering → closing

Details and links: runtime-results.json. The all-on default fixture additionally proves the same order against the actual HomeView component.

Four full-page JPEGs only:
- en-390.jpg
- en-1440.jpg
- sw-390.jpg
- sw-1440.jpg

Combined capture size: 1,750,231 bytes (about 1.75 MB), below the approximately 10 MB budget. Reduced-motion browser preference and isolated local language preference were used for captures. Agent visually reviewed en-1440.jpg and sw-390.jpg. This is not a temporal animation audit or a pixel-diff against an old screenshot.

## Changed paths

- src/views/HomeView.tsx
- src/views/home-sections.test.ts
- src/components/admin/website/WebsiteSettings.tsx
- src/components/admin/website/WebsiteSettings.test.ts
- src/components/admin/products/ProductEditor.tsx
- src/lib/i18n/dictionaries/en.ts
- docs/qa/UI-03/** (fixtures, report, scripts, JSON results and four images)

No new dictionary keys. The only existing dictionary key changed is shop.sortFeatured (English).

## Limitations and next action

The signed-in admin Website screen was not checked: no authenticated session is available. Its switch behaviour is proven with isolated tests, not live toggles or save assertions. No shared development setting, account, Sheet or database was changed. No .env file, deployment, merge, rebase or push was created. No ignored log was added; server logs remain local and ignored.

The first terminal capture omitted the Supabase URL name, but a later names-only check confirmed all three required environment variables before server startup; no credentials were printed or copied.

Lead: review the UI-03-only diff from 8d2b55a through this branch's HEAD, confirm the Content wording, and integrate the two task commits. UI-01 logs already tracked at this branch's base were left untouched because Lead owns their removal. After integration, QA can inspect the signed-in Website screen when authentication is available. Outstanding Content business decisions and CONTENT-02 changes remain separate.
