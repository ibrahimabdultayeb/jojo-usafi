# Plus Jakarta Sans in the Jojo Usafi admin

[Compare the ten screens](index.html) · [Phone customer before](before-customer-390.jpg) · [Phone customer after](after-customer-390.jpg)

## What changed

The admin and its sign-in, password and setup screens now use Plus Jakarta Sans. Body text uses 400, controls and labels use 500, and titles, headings and large figures use 600. Amounts, dates and counts use equal-width digits. Large values use −0.01 em spacing. The storefront retains its existing fonts.

- The [admin layout](../../../src/app/(admin)/admin/layout.tsx) loads the [Latin variable font](../../../src/app/(admin)/admin/fonts/plus-jakarta-sans-latin-wght-normal.woff2) locally with Next's swap setting and adjusted Arial fallback. The file comes from Fontsource Variable 5.3.1 and covers weights 200–800. Its [SIL Open Font License](../../../src/app/(admin)/admin/fonts/OFL.txt) sits alongside it.
- Adjusting Arial alone still changed line breaks. The first test moved some Overview content by 52 px. The first page response now includes the most common Jakarta characters while the full font downloads. This costs 15,520 bytes of font data, about 20.7 KB as encoded text before compression. The [subset generator](subset.py) reads the same licensed font.
- The customer card on a 390 px phone had 130.5 px available for a total measuring 133.1 px. Reducing horizontal padding from 16 to 12 px gives it 138.5 px. Reports wrap long product names and paths. The product editor arranges its figures according to the space available.
- Segment indicators, menu highlights, the sidebar, open tooltips and chart layouts refresh their measurements after fonts load. The date ruler checks its translated labels. Animated counters use a CSS sizing digit and percentage movement, so the browser recalculates them automatically. The shared GlideSelect change runs only inside the admin.

## Before and after

The pictures show the English Owner view and signed-out sign-in using local demo data. Customer detail shows Fatuma Mushi's eight demo orders. The order detail is one of those orders. Customer detail, Overview and order detail use full-page screenshots. Other pairs show the first viewport.

| Screen | 390 px | 1440 px |
| --- | --- | --- |
| Customer detail | [Before](before-customer-390.jpg) · [After](after-customer-390.jpg) | [Before](before-customer-1440.jpg) · [After](after-customer-1440.jpg) |
| Overview | [Before](before-overview-390.jpg) · [After](after-overview-390.jpg) | [Before](before-overview-1440.jpg) · [After](after-overview-1440.jpg) |
| Orders list | [Before](before-orders-390.jpg) · [After](after-orders-390.jpg) | [Before](before-orders-1440.jpg) · [After](after-orders-1440.jpg) |
| Order detail | [Before](before-order-390.jpg) · [After](after-order-390.jpg) | [Before](before-order-1440.jpg) · [After](after-order-1440.jpg) |
| Progress | [Before](before-progress-390.jpg) · [After](after-progress-390.jpg) | [Before](before-progress-1440.jpg) · [After](after-progress-1440.jpg) |
| Website Journey | [Before](before-journey-390.jpg) · [After](after-journey-390.jpg) | [Before](before-journey-1440.jpg) · [After](after-journey-1440.jpg) |
| Reports | [Before](before-reports-390.jpg) · [After](after-reports-390.jpg) | [Before](before-reports-1440.jpg) · [After](after-reports-1440.jpg) |
| Products | [Before](before-products-390.jpg) · [After](after-products-390.jpg) | [Before](before-products-1440.jpg) · [After](after-products-1440.jpg) |
| Store Settings | [Before](before-settings-390.jpg) · [After](after-settings-390.jpg) | [Before](before-settings-1440.jpg) · [After](after-settings-1440.jpg) |
| Sign-in | [Before](before-sign-in-390.jpg) · [After](after-sign-in-390.jpg) | [Before](before-sign-in-1440.jpg) · [After](after-sign-in-1440.jpg) |

## Checks

The baseline was `f339305f`. The final application was `a151b875`, following the first switch in `45c4fba4` and the font-loading fix in `43092e73`.

| Check | Result | Evidence |
| --- | --- | --- |
| Admin source | 269 files, including 46 stylesheets. One family declaration and only 400, 500 and 600 weights. All 32 negative spacing declarations use −0.01 em. | [Source check](audit.mjs) |
| Layout and permissions | 720 views, 71,239 visible text boxes and 27,946 boxes containing numbers. No detected overflow, clipping, overlapping text or newly wrapped button and badge labels. | [Before](before.json) · [After](after.json) · [Page checks](matrix.mjs) · [Measurements](inspect.mjs) |
| Segmented controls | 200 visible selections. Largest measured difference between a pill edge and the selected control was under 0.001 px. | [Measurements](after.json) |
| Delayed font | 18 cases across Overview, order detail and customer detail. The full request stayed pending for at least 1.8 seconds after the heading appeared. The check confirmed the initial subset and then the full font loaded. Maximum movement was **0 px** with no Chromium layout-shift entries. | [Results](swap.json) · [Script](swap.mjs) |
| Numbers | All ten digits had equal width at each of the three weights. The demo total stayed on one line at 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 px in both languages. | [Measurements](numbers.json) · [Script](numbers.mjs) |
| Sidebar | 42 motion checks. Maximum vertical movement was **0 px**. Row heights stayed at 44 px. Keyboard, mobile navigation and reduced motion passed. | [Run log](sidebar.txt) · [Original check](../ADMIN-SIDEBAR-NO-JUMP/verify.mjs) |
| Loader | All 49 scenarios passed. Movement and centring error were **0 px**, including slow reads and timeout recovery. | [Measurements](loader/after.json) · [Original check](../ADMIN-LOADER-CLEAN/verify.mjs) |
| Comparison gallery | 40 local screenshots, 10 screens and 2 widths. | [Open gallery](index.html) · [Capture](capture.mjs) · [Gallery check](gallery.mjs) |
| Code | 1,543 unit tests across 148 files passed. Typecheck, 2,379 translation keys and the production build passed. ESLint reported 0 errors and 12 warnings in unchanged files. | [Results and changed files](checks.txt) |

## Coverage and limitations

These measurements use Chromium, the local production build, local Supabase and real sessions for the existing local Owner and order staff accounts. The data is demo data. No hosted database, deployment or push was involved.

- The [route list](views.mjs) has 29 entries. Each was requested in English and Kiswahili at 390, 1440 and 2560 CSS pixels with both sidebar preferences for each role. This covers 696 views. Four authentication routes were also checked signed out in each language at each width, bringing the total to 720.
- Restricted routes show the response allowed for that account, including permission and missing-page states. The check never elevates the staff role. At 390 px the phone navigation replaces the desktop rail. Authentication screens have no rail. The saved preference was exercised in both cases.
- The layout check inspects rendered text, including SVG, across the document. It compares scroll width with available width, checks clipped heights and intersecting text rectangles, compares wrapping against the baseline, and measures the two edges of each visible segment pill. The collapsed avatar's decorative chevron overhangs its button, so the script measures the initials directly. Off-screen rows in scrollable lists are checked for width but only their painted areas count for overlap.
- These checks cover the pages as loaded, the tested navigation interactions and the local data. They cannot guarantee every possible record length, browser, open dialog or font character. The delayed-font check covers the demo text with JavaScript enabled. Other characters and browsers without the FontFace API may use adjusted Arial until the main font arrives. Existing English-only authentication copy was left unchanged.
- During an earlier concurrent run, local Supabase returned errors on authenticated user reads. Some pages redirected or timed out. The browser suites were rerun separately with their original assertions. The table includes only complete runs.

## Repeat locally

The [local runner](local.mjs) discards inherited Supabase and database credentials. It reads the local CLI status and requires port 54321 on loopback. The existing [session helper](../local-admin.mjs) also checks the local app's security policy before using the demo accounts. Run from the repository root with the local stack running. The two browser servers use different loopback ports. The runner's `--baseline` flag selects 34262, including when reusing that port for the delayed server.

1. On the original build from `f339305f`, run `capture.mjs before` and `matrix.mjs before` with the local runner. The saved baseline includes the two matching [demo routes](demo.json). Skip this step when using the checked-in baseline.
2. Build the current code and start the local server. Use a separate terminal for browser checks. Run each browser command to completion before the next one.

```powershell
$qa = 'docs/qa/ADMIN-FONT-JAKARTA'
node "$qa/local.mjs" build
node "$qa/local.mjs" node_modules/next/dist/bin/next start -H 127.0.0.1 -p 34261
```

```powershell
$qa = 'docs/qa/ADMIN-FONT-JAKARTA'
node "$qa/audit.mjs"
node "$qa/local.mjs" "$qa/capture.mjs" after
node "$qa/local.mjs" "$qa/matrix.mjs" after
node "$qa/local.mjs" "$qa/numbers.mjs"
node "$qa/local.mjs" "$qa/swap.mjs"
node "$qa/local.mjs" "$qa/gallery.mjs"
node "$qa/local.mjs" docs/qa/ADMIN-SIDEBAR-NO-JUMP/verify.mjs
```

3. Start the same build with the local delay helper. Run the second command separately once the server is ready. The [loader wrapper](loader.mjs) uses a byte-identical copy of the existing verification script to keep its original evidence intact.

```powershell
node "$qa/local.mjs" --baseline --require ./docs/qa/ADMIN-LOADER-CLEAN/slow-navigation.cjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p 34262
node "$qa/local.mjs" --baseline "$qa/loader.mjs"
```

The [code checks](checks.txt) used the same local runner with `test`, `typecheck`, `i18n:check`, `lint` and `build`. No database resets or shared mutation suites were used.
