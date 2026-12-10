# UI-20 accessibility
Pre-squash measurement provenance (historical commit IDs): b386f7a, after setup merge 587ea2e. UI-18/UI-19 already committed and skipped; their source changes retained. No ProductCard.tsx or showroom.css edits in UI-20.
Baseline reproduction: EN/SW filter selection and first add both dropped focus to BODY (before-focus.json). Installed only ignored tmp/ap06-tools/axe-core@4.11.1; project manifests unchanged.
0a46981: RubberSegment pending state exposes aria-disabled, guards pointer/keyboard activation and keeps the selected FilterTabs radio focusable.
9f73d8e: card/detail Add-to-cart controls restore focus across 0/1 transitions using event-owned refs; persistent localized atomic polite status, product name + quantity. No per-card effects or new subscriptions.
1c5e674: counted localized header accessible name (no live region); a single drawer-owned polite status updates only on its own actions, preventing background-card duplicates.
aaa31ba: drawer delivery/payment note and heading count use slate-600.
22076f5: stricter journeys exposed existing sort/delivery focus loss; GlideSelect restores selection-owned focus after pending settles, preserving disabled pending buttons and avoiding focus theft.
b386f7a: QA caught hidden status spans extending the homepage shelf; explicit top/left anchors remove overflow (browser trial 887px -> 0 excess), with a permanent home-width assertion.
AP-06 audit reused with port/output changes only: 64 production states, 0 axe violations; owned-file colour-contrast nodes = 0. Incomplete-check counts retained in after-axe-summary.json; (raw file kept locally in tmp/evidence-archive, not committed).
AP-06 keyboard reused with explicit BODY assertions: 4/4 journeys, 84/84 settled steps pass, 0 BODY focus records.
Focused checks: 4/4 EN/SW 390/1440 journeys; busy filter retains focus/ignores activation; card/detail 0->1->0 focus; same persistent status node; exactly one live-region mutation per tested add/drawer change and counted header labels.
UI-15: 12 centered disabled pending-loader checks pass. UI-17: 20/20 rapid double activations stay open; normal/reduced-motion Escape, close, backdrop, focus trap/return pass.
UI-19 regression check: AP-04 runner, 3 cold-cache shop runs per locale at 390x844/DPR3/CPU4x/200000 B/s/150ms: EN header 4483ms / BT* 327ms; SW header 4508ms / BT* 369ms. BT* is long-task excess, not Lighthouse TBT; historical header <2500ms target remains open.
QA-02: 254/254 assertions, 9.4/10, 0 P1 / 5 P2 observations, 0 fatal errors. Timing observations retained in QA02-REPORT.md and results-summary.json; (raw file kept locally in tmp/evidence-archive, not committed).
Gates: node docs/qa/UI-20/focus-announcements.mjs=PASS; npm run lint=PASS; npx tsc --noEmit -p .=PASS; npx vitest run=PASS; npm run i18n:check=PASS; git diff --check=PASS; node docs/qa/SEO-03/check.mjs=PASS; node docs/qa/UI-20/drawer.mjs=PASS; node docs/qa/UI-20/loaders.mjs=PASS; node docs/qa/QA-02/sweep.mjs=PASS; node docs/qa/UI-20/measure.mjs performance mobile shop=PASS. Production build PASS.
Evidence is signed-out Chromium DOM/AX/live-mutation verification, not a spoken screen-reader session. No authenticated E2E or order submission; quote/tracking allowlist stays source-hash pinned and read-only.
Cleanup: owned server stopped; port 3015 bind-tested free on IPv4/IPv6 (cleanup.txt). No database writes or deployments.
