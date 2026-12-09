# UI-15 — one loading system
Status: implementation verified locally; historical cart-loop cause remains unconfirmed. Base: dbebb94; source candidate: da5aa84.
Prior checkout evidence is preserved in [CHECKOUT-ARCHIVE.md](CHECKOUT-ARCHIVE.md); its images/results are historical, not this run.

## Root causes and fixes
PageLoading placed a 4×4 sweep at the top-left above skeleton cards; link feedback floated over icons; submit feedback inserted extra width.
One shared API now supplies the 3×3 Lattice orbit: InlineLoader (three sizes), PendingContent (retained label), SectionLoader and WorkspaceLoader.
Actual chrome bounds determine the cardless page centre. Pending labels retain dimensions; genuine slow navigation exposes localized reload recovery after 12 seconds.
Cart: baseline production DOM already used synchronous openCart, with no loader and zero running animations after 3 seconds. The reported loop could not be reproduced; no historical cause or cart repair is claimed.
A separate sticky-state risk existed in full-page locale navigation: local changing state could survive browser-cache restoration. pageshow now clears it; shared navigation also clears on history restoration.
All 43 LoadingLink consumers retain Next-owned pending lifecycle with effect cleanup; no click timer or CSS suppression of cart progress was introduced.

## Inventory and visual kinds
[Complete before/after source inventory and link consumers](inventory.json); [changed application files](changed-files.txt).
Page/section: PageLoading; EN/SW browse loading.tsx; admin loading.tsx, inventory/media loading.tsx, AdminState/CatalogueStates/AdminShell; cart hydration and checkout summary. Before: [page/skeleton](before-navigation.jpg), [admin](before-kinds.jpg).
Inline/icon: Spinner/LatticeLoader; Header search, AddToCartControl hydration/quantity, LanguageSwitcher/LanguageGate, admin sign-out, toggle and save badge, checkout quote. Before: [inline kinds](before-kinds.jpg), [settled cart](before-storefront.jpg).
Buttons: SubmitButton, PageRecovery, CheckoutView, TrackOrderView, sign-in/forgot/set-password/owner-claim forms, admin Button/PrimaryAction, SyncManager. Before: [auth submit](before-auth.jpg), [button kinds](before-kinds.jpg).
Controls/pending producers: FilterTabs/GlideSelect/ShopControls; OrderActions, ProductEditor/ProductPhoto, ShopSettingsEditor, StaffManager, WebsiteSettings, ZonesManager. Their shared progress rendering is covered by the same kinds above.
Grep proof: `git grep -n -E 'animate-spin|loading-skeleton|animate-pulse' -- 'src/**/*.tsx'` leaves only Hero's non-loading scroll cue; no spinner-ring or skeleton loading style remains.
Spinner aliases InlineLoader. Only Loader.tsx and protected global-error.tsx directly render LatticeLoader; global-error already uses the same square orbit. No not-found/error/global-error file was edited.

## Ratings and measurements
Evidence-based local ratings, not release approval: placement **2→9**, consistency **5→9**, cart **10→10** (observed baseline, historical report unresolved), smoothness **6→9**.
900px viewport height; table applies identically to EN and SW. Grid centre is compared to visible workspace below header; horizontal 7.5px difference is reserved scrollbar space.
| Width | Grid centre x,y | Target centre x,y | Absolute Δx,Δy |
|---|---|---|---|
|360|172.5,499|180,499|7.5,0|
|390|187.5,499|195,499|7.5,0|
|768|376.5,502|384,502|7.5,0|
|1024|504.5,508|512,508|7.5,0|
|1440|712.5,508|720,508|7.5,0|
|1920|952.5,508|960,508|7.5,0|
[All 12 production measurements](measurements.json); [24 isolated admin expanded/collapsed cases](fixture-results.json) pass ±8px.
After: [390 EN](after-en-390.jpg), [390 SW](after-sw-390.jpg), [1440 EN](after-en-1440.jpg), [component kinds](after-kinds.jpg).
Exactly eight new JPGs linked in this report, each 9–92 KB. Component-kind screenshots render real components with synthetic pending states; baseline fixture source is dbebb94.

## Verification
Production build and signed-out Next server on 3015; Playwright RSC delays expose actual loaders. [check.mjs](check.mjs) covers all 12 cases and cart at load, same route, /cart, back and forward: no loader/running animation after 3 seconds.
Final build repeated the 12 centre cases. [actions results](actions-results.json): add/quantity, sort, filters, locale/back, aborted sign-in, slow recovery/completion and reduced motion PASS.
Sort/filter/sign-in centre error <0.01px; sort and sign-in dimensions unchanged; pending submits disabled. Reduced-motion cells remain visible with animation=none, opacity=.65.
[Keyboard/navigation failure check](navigation-error.json): aborted RSC, intercepted 503 fallback and Back settle without stale progress. All test POSTs are blocked before the server.
[Fixture checks](fixture-check.mjs): shared submit dimensions/centre/disabled/completion and admin geometry PASS; no live staff authentication or saves claimed.
Gates: npm run build PASS (220 pages); npm run lint PASS (zero warnings); npx tsc --noEmit -p . PASS; npx vitest run PASS (646 tests/49 files, including route-loading.test.ts); git diff --check PASS.
Final `QA_BASE_URL=http://localhost:3015 node docs/qa/SEO-03/check.mjs`: all 12 checks PASS, including EN/SW browser/Googlebot unknown-product HTTP 404 and real-product JSON-LD.
Initial CSS syntax cleanup and generated-fixture lint failures were fixed and rerun. The slow-request harness now explicitly releases held requests rather than stacking artificial delays.
Server stopped; port 3015 verified free. No database writes, deployments, new credentials, or servers left by this task.
Limitations: protected global-error retains its existing direct API; authenticated admin actions are source/shared-component coverage only. The original cart-loop root cause needs the affected deployed revision to diagnose.
Next: see UI-15b below; historical header-loop acceptance remains unconfirmed.

## UI-15b — merge and staging investigation
Merge **2d772ee** resolves both conflicts: UI-16 RecoverySurface/cardless admin structure and CONTENT-10 copy retained; retry uses PendingContent. SEO03_BASE takes precedence, QA_BASE_URL remains supported. NotFoundView/catch-alls have no loaders; global recovery retains its Lattice orbit.
Fresh merge gates PASS: lint, tsc, 646 Vitest tests, i18n (380 keys), diff check, production build, SEO-03 (12 checks), UI-16 status (10 routes), and UI-15 centres (12 EN/SW cases). UI-16 status now accepts UI16_BASE/SEO03_BASE without changing its default.
[Exact 83a5ca5→merge cart-source diff](staging-cart.diff): Header differs only in nav accessibility copy; cart provider/drawer/mobile dock are unchanged. Header uses onClick=openCart with no loader; count animation is finite (260ms). Old LoadingLink already uses useLinkStatus, not a flag cleared only by pathname. That proposed header/same-URL mechanism is ruled out by source.
[Live staging probe](staging-cart-results.json): redirected to vercel.com, title Login – Vercel; interactions SKIPPED, no sign-in attempted. No claim of observed staging reproduction.
**Best-supported hypothesis, NOT confirmed cart cause:** staging predates AP-03’s keyed-Fragment fix for streamed-child hydration retry (#418). Its AddToCartControl renders a looping spinner until CartProvider’s hydration effect runs; failed/stale hydration could leave that *add-to-cart* indicator visible. This does not explain a literal header spinner, absent from this revision; an older deployed/browser-cached revision or misidentified control remains possible. [AP-03 evidence](../AP-03/report.md) is historical, not fresh staging reproduction.
[New cart regression](cart-lifecycle.mjs): [14 cases PASS](local-cart-results.json), home/cart clicks, back/forward and synthetic persisted pageshow at 390/1440; zero loader/animation after 3.1s. [Hydration regression](cart-hydration.mjs): [8 EN/SW filtered cases PASS](cart-hydration-results.json), one main/shop, no #418, pending buttons or visible loaders. These cover supported failure modes, not proof of the historical cause.
Cleanup: UI-15b production server stopped and port 3015 free; no database writes, submitted forms, credentials or deployments. Owner-session evidence from the protected deployment is still needed to establish the original cause.
