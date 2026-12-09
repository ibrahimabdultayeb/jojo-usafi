# UI-04: Kitchen collection visibility

## Changes
Merged setup/granular-workspace-2026-12-09 (fast-forward to c7bedb1af5ebdc8402b2b52566b47de5d474f096); working tree was clean before and after.
- src/views/HomeView.tsx:21 passes hasKitchenCollection to ShopByNeed; UI-03 shelf gate unchanged.
- src/views/ShopView.tsx:81 computes availability from the full catalogue for ShopControls.
- src/components/shop/ShopControls.tsx:18,76 requires availability and omits Kitchen when false.
- src/views/home-sections.test.ts:98 adds eight EN/SW cases: no matching product and each of chap-chap, greez-off, multix. Brand rows alone do not qualify. Direct need=kitchen renders the usual empty state when absent.

## Verification
2026-12-09, code checkpoint 3fc508b19276e8e7a9747d91128518eea6fe9dcb, with the new tests in the working tree:
- npx vitest run src/views/home-sections.test.ts: PASS, 54 tests.
- npm run lint: PASS.
- npx tsc --noEmit -p .: PASS.
- npx vitest run: PASS, 389 tests across 31 files.
- npm run i18n:check: PASS, 342 keys.
- git diff --check: PASS.

Evidence: offline source review and React static-markup regression tests using isolated catalogue fixtures. Real HomeView, ShopView, ShopControls and ShopByNeed logic; navigation, catalogue loading and leaf controls are stubbed. Existing Vite future config-loader warning is non-blocking.

## Limitations and next action
Availability follows the supplied helper's public-product brand rule, not a new inventory or discount rule. No browser, screenshot, authenticated/live-data or production-build evidence is claimed. No database writes, shared-data changes, images or logs added; no server or background process started. Protected files remain unchanged by UI-04.

Next: lead reviews and integrates the code and test/report commits into the setup branch. This is not release approval.
