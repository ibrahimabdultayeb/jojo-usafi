# UI-10: Shared category labels and order

Completed 9 December 2026. Merged main with merge commit 0103c70 after UI-09; working tree was clean.

## Changes

- ShopControls.tsx:70, ShopView.tsx:49, ProductView.tsx:66/199 and MobileMenu.tsx:97 now render Content's categoryLabel(category, locale).
- Footer.tsx:21 and Showroom.tsx:160 use the same label source. Kitchen retains showroom copy. Vehicle care appears in the footer only when it has a public product (availability is publication, not positive stock).
- src/lib/catalogue/category-order.ts: shared pure ordering helper. Default: All first, Laundry care, Kitchen, Washroom, Housekeeping, Personal care, Vehicle care. All remains outside the ordered categories. Owner categoryOrder takes precedence; omitted categories follow the default; unknown categories remain stable last. Duplicate preferences use their first occurrence.
- Footer, ShopControls and homepage tiles call that helper. ShopView and Footer read cached site content; Showroom remains catalogue-fetch-free and browser-safe. Kitchen's stable key is kitchen. No new Vehicle tile.
- Removed src/components/home/CategoryStrip.tsx with git rm after rg --no-ignore found only its declaration.
- Content's label module and dictionaries are unchanged. UI-09 FilterTabs scroll behavior is unchanged.

Source commits: f9d3df8 (labels), 7e7f3ff and d3c295b (footer/tile labels and immediate markup repair), 4067fc4 (shared order), b88e19e (unused strip). An initial footer edit truncated markup because of CRLF matching; TypeScript caught it and the next commit restored it before further implementation.

## Verification

- npm run lint: PASS.
- npx tsc --noEmit -p .: PASS.
- npx vitest run: PASS, 576 tests across 46 files.
- npm run i18n:check: PASS, 363 keys, EN/SW synchronized.
- git diff --check: PASS.
- npm run build: PASS.
- node docs/qa/UI-10/check.mjs: PASS on a temporary production server, EN/SW at 390 and 1440 CSS pixels.
- Browser assertions cover all five public categories: shop heading/breadcrumb, tabs, product breadcrumb/category row, footer, homepage eyebrows, and mobile menu at 390. Footer/strip order matches and tiles preserve that relative order. Active category tabs remain inside the strip. No page exceptions recorded.
- Unit tests cover default/Owner/partial/duplicate orders, subsets, unknown keys and immutable inputs. Rendered footer tests in both locales cover Owner placement of Kitchen and hiding/showing Vehicle care based on public products. Content's label/showroom equality tests still pass.
- Four visually inspected JPGs at quality 72: en-390-shop (36,633 bytes), sw-1440-shop (97,012), sw-390-menu (17,651), sw-390-tiles (53,928). All under 150 KB. Measurements are in measurements.json.
- Initial harness runs needed a corrected label-map lookup and native-dialog selector; one networkidle wait timed out. Final run waits for page content and settles before assertions. These were harness corrections, not application changes.
- Temporary server exited and its Preview tab was closed. No database writes, settings changes, authenticated operations or real orders.

## Evidence level, limitations and next task

Evidence: offline unit/render tests plus read-only browser assertions and screenshots against this copy's production build using public catalogue data. This is not authenticated end-to-end or release approval.

Owner ordering and missing Vehicle products are isolated test scenarios; no live settings were edited. Mobile menu ordering was not requested to change. Unknown slugs intentionally retain category.name. The mobile housekeeping eyebrow wraps to two readable lines without clipping; shared typography was preserved.

Content's Kiswahili labels still need native review, especially Usafi wa magari and the reused labels in heading/breadcrumb contexts. The SW shop description remains English catalogue copy (UX-02 K-5), outside this task. No wording corrections were made.

Next useful task: Design/Content review these captures and native Kiswahili labels, then address the separately scoped K-5 catalogue descriptions.
