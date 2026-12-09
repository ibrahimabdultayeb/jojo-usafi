# UI-11: Accessible Kiswahili labels and Surfex corrections

Completed 9 December 2026. Branch: granular/jojo-frontend-c4b3e9.

## Outcome and commits

UI-10 was already committed and integrated. Setup fast-forwarded from 9d4163d to 6c9062e; the working tree was clean before implementation. The first merge found stale MERGE_HEAD metadata referencing 2591348, already an ancestor of HEAD, with no staged changes or conflicts. git merge --quit cleared only that metadata, then git merge --ff-only --no-edit setup/granular-workspace-2026-12-09 succeeded.

1. **90c7e0f** — K-5: dictionary-backed accessible navigation, breadcrumbs and loading copy; grep-based regression guard.
2. **6d1025a** — Surfex caption derives from EP18-A07 catalogue data, with offline render coverage.
3. **1dde5b7** — Surfex secondary link targets Housekeeping; EN/SW link assertions.

## Dictionary keys

| Key | English | Kiswahili | SW review |
| --- | --- | --- | --- |
| a11y.mainNav | Main navigation | Menyu kuu | Needs native review |
| a11y.breadcrumb | Breadcrumb | Mahali ulipo | Needs native review |
| common.loading | Loading… | Inapakia… | Reused wording; confirm in native review |

Both src/lib/i18n/dictionaries/en.ts and sw.ts contain these three new keys. Desktop and mobile navigation reuse mainNav.

## Changed files and behavior

- src/components/layout/Header.tsx and MobileMenu.tsx: use t.a11y.mainNav.
- src/views/ShopView.tsx, ProductView.tsx and CheckoutView.tsx: use t.a11y.breadcrumb. CheckoutView's only change is that attribute; the Lead's ×, — and − glyphs are preserved.
- src/components/ui/FilterTabs.tsx and LoadingLink.tsx: use the locale provider's t.common.loading. Existing filter scrolling and navigation feedback behavior are preserved.
- src/components/ui/PageRecovery.tsx: resolves common.loading from its existing sw prop.
- src/components/layout/PageLoading.tsx: resolves common.loading from its locale prop.
- src/lib/i18n/accessibility.test.ts: git grep scans working-tree source outside admin and test files for the specified literals, then checks aria-label and sr-only contexts, including multiline text. Unexpected grep failures fail the test. Positive detector cases and exact EN/SW dictionary assertions accompany the guard.
- src/views/HomeView.tsx: passes the matched catalogue brand plus productName(surfex), and surfex.packSize, to SurfexStory. No extra catalogue request.
- src/components/home/SurfexStory.tsx: renders the supplied name and exact pack size. EP18-A07 yields **Surfex Surface Sanitizer · 500ML** in either language. Missing product still suppresses the entire section; missing caption props render no caption. The secondary link targets ?category=housekeeping and retains copy.surfaceCare.
- src/views/home-sections.test.ts: now renders the real SurfexStory with isolated catalogue data and mocked leaf dependencies. Covers both languages, changed product names/packs, missing SKU, missing caption props and the destination plus unchanged link copy.

## Verification

All requested checks passed on application commit **1dde5b7**:

| Command | Result |
| --- | --- |
| npm run lint | PASS, exit 0 |
| npx tsc --noEmit -p . | PASS, exit 0 |
| npx vitest run | PASS, exit 0 |
| npm run i18n:check | PASS, exit 0 |
| git diff --check | PASS, exit 0 |

Focused checks before the step commits:
- npx vitest run src/lib/i18n/accessibility.test.ts: 7 tests passed.
- npx vitest run src/views/home-sections.test.ts: 64 tests passed after caption changes.
- npx vitest run src/views/home-sections.test.ts --reporter=dot: 66 tests passed after link changes.

Full-run terminal output was truncated by the tool, so its five captured exit codes were read back separately and all were zero. No full-suite test count is inferred from the truncated output.

Reviewed the complete application diff and the React best-practices checklist: hooks remain unconditional, locale selection remains deterministic, only strings cross the HomeView/SurfexStory boundary, and existing data fetching and video effects remain unchanged.

Vitest emitted its existing future configLoader warning about ESM syntax in vitest.config.ts. It did not fail the checks. Initial write_file calls returned exit=1 because they used Unix shell syntax in PowerShell; native PowerShell UTF-8 edits through run_in_terminal succeeded, and diffs were inspected afterward.

## Evidence limits and next action

Evidence is source inspection, grep-based regression tests and offline React render tests with explicit fixtures. No screenshots, browser assertions, authenticated end-to-end tests, build, deployment or database writes were performed. This is not launch approval.

Next: Lead reviews/integrates the three implementation commits and this report; native Kiswahili reviewer confirms the three listed strings.
