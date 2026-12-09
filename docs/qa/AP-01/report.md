# AP-01 handoff

## Outcome

Base: dd96ea9. Branch: granular/jojo-accessibility-performance-8d8c55.
Reproduction checkpoint: 37136ab. Final implementation is the commit containing this report.

Before the change, load the isolated first-visit chooser, wait for English to receive focus, then press Shift+Tab: focus reaches a background link. All eight combinations reproduced this and the main landmark was not inert (before.json).

After the change, Tab and Shift+Tab wrap within the chooser. Background sibling branches up to body become inert, including newly inserted siblings; existing inert values are restored on dismissal/unmount. The original overflow lock is retained. Focus returns to the invoking control if present, otherwise the main landmark or first heading, without scrolling. A fresh remembered-preference page focuses content only when focus is still on body, covering full locale navigation without adding storage keys. This also provides content focus on ordinary remembered-preference page loads.

Locale choice, Escape-as-current-locale, storage keys/write ordering, session guard, full navigation, pathname and query retention are unchanged. Approved component classes and other shared controls are unchanged.

## Changed paths

- src/components/layout/LanguageGate.tsx: hook up modal focus lifecycle and focus destination after remembered-preference navigation.
- src/lib/a11y/modal-focus.ts: new containment, inertness, cleanup and focus helper.
- docs/qa/AP-01/browser.mjs and fixture.tsx: isolated Playwright runner using the real component, LocaleProvider/dictionaries and switchLocale.
- docs/qa/AP-01/before.json, results.json, before.png, after.png, keyboard-trace.zip: evidence.
- docs/qa/AP-01/next.md: AP-02 measurement plan only.
- This report and offline check logs.

## Checks actually run

- git log --oneline -1; git status; git remote -v: required base and clean assigned branch confirmed before editing.
- npm ci: succeeded; reported 16 dependency vulnerabilities (8 moderate, 6 high, 2 critical) and an unapproved unrs-resolver install script. No dependency changes or automatic fixes.
- Environment name-only check confirmed APP_ENV, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in the Granular terminal. No values printed or environment files created.
- node docs/qa/AP-01/browser.mjs --before: reproduced escape in 8/8 combinations on the original component. Use checkpoint 37136ab to rerun this pre-fix assertion.
- node docs/qa/AP-01/browser.mjs: passed 8/8 combinations with the final fix.
- npm run typecheck: PASS.
- npm run lint: PASS.
- npm test: PASS, 22 files / 260 tests. No pre-existing LanguageGate-specific test file was found; the new browser runner supplies component regressions.
- git diff --check: PASS after removing trailing blank lines.

Offline command output is in typecheck.log, lint.log and tests.log. No build, authenticated runtime, shared database/QA account, Sheets, deployment or forbidden mutation suite was run.

## Browser evidence and scope

Windows, installed Playwright Chromium; browser version is recorded in results.json. Actual viewport width asserted at 390 and 1440 CSS px (height 900, DPR 1), EN and SW, prefers-reduced-motion no-preference and reduce. Fixture uses React StrictMode and development React for effect lifecycle checks.

Explicit assertions cover initial focus, Shift+Tab wrap, repeated Tab wrap, inert background refusing programmatic focus, all-disabled fallback focus, Escape, same-language selection, cross-language full navigation, persistent choice/session guard, reload, stored-preference redirect exactly once, subsequent shared URL precedence, invoking-control focus, scroll at 400 px, prior overflow restoration, previously inert content, dynamically inserted siblings and abrupt unmount cleanup. Unexpected page errors fail the run.

The fixture aliases only next/navigation usePathname to location.pathname, fulfills all requests locally in Playwright and asserts the localhost:3004 origin. It starts no server and makes no remote requests. Its minimal fixture CSS is deliberately not a storefront screenshot: this proves browser focus/inert behaviour, not the full approved page layout or animation appearance. Reduced-motion emulation verifies the same keyboard contract under both preferences, not a visual motion audit.

before.png and after.png are fixture screenshots; keyboard-trace.zip records one EN/390/normal-motion run. JSON assertions are evidence for the whole matrix. Screenshots alone are not focus evidence.

Screen readers / physical devices tested: none. No NVDA, JAWS, VoiceOver, TalkBack, Firefox or WebKit claim. Evidence level: isolated fixture, plus source and offline checks; not authenticated runtime.

## Limitations and next action

Lead should review the exact diff and integrate sequentially. Verify the integrated storefront with its real surrounding components and perform assistive-technology testing before release. No paths outside the assigned scope need changes for this fix.

Granular Preview rejected the local screenshot path with: “That does not look like a web address or a file path - give set_preview an http(s) URL or an absolute/~ path to an HTML file.” Screenshots remain available in this folder. Files opened this report and the AP-02 plan, but reported that starring worktree files was unavailable.

AP-02 is ready for local measurement using next.md; no image implementation or performance claim is included.
