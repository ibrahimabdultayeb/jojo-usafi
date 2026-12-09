# UI-05: Admin catalogue copy

## Outcome
Applied CONTENT-03 items 1–8, using curly apostrophes as requested. Signed-out users get their own message and retain Sign in again. Empty inventory/media states now return to /admin using the existing back label; the unused products key is removed in both languages. No outside-scope observations were changed.

Setup branch merged cleanly by fast-forward to b0f28eb. Application checkpoint: bb09485 (before screenshots). The first focused test attempt exposed a test-only module interop issue; corrected before all verification below.

Changed source: src/lib/i18n/dictionaries/en.ts:11, sw.ts:19; src/components/admin/CatalogueStates.tsx:12,38. Tests extend src/components/admin/catalogue-routes.test.ts:60.

## Every changed adminCatalogue key
Old → new, grouped by language. Unchanged SW forbiddenTitle and errorTitle are preserved.

### EN

| Key | Old | New |
| --- | --- | --- |
| signedOutTitle | (new key) | You’re signed out |
| signedOutBody | (new key) | Sign in again to view the catalogue. |
| forbiddenTitle | Catalogue access unavailable for this account | You don’t have access to the catalogue |
| forbiddenBody | Your account cannot view this catalogue. Ask the Owner or a Manager for access. | Your account can’t view the catalogue. Ask the Owner for access. |
| errorTitle | We could not load the catalogue | We couldn’t load the catalogue |
| errorBody | We could not verify access or load the latest information. Try again; no stock quantities are shown until loading succeeds. | We couldn’t confirm your access or load the latest catalogue, so no stock figures are shown. Try again. If it keeps failing, tell the Owner. |
| inventoryEmpty | Your inventory is empty | No products yet |
| emptyBody | Products will appear here when they are added to the catalogue. | Products appear here once they’re added to the catalogue. If you expected to see products, tell the Owner. |
| filteredBody | Try another search or filter. Your other products are still available. | Try a different search or filter. All your products are still here. |
| products | View products | Removed; empty-state action reuses back (Back to overview) and points to /admin. |

### SW

| Key | Old | New |
| --- | --- | --- |
| signedOutTitle | (new key) | Hujaingia kwenye akaunti |
| signedOutBody | (new key) | Ingia tena ili kuona katalogi. |
| forbiddenBody | Akaunti yako haina ruhusa ya kuona katalogi hii. Omba ruhusa kwa Mmiliki au Meneja. | Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki. |
| errorBody | Hatukuweza kuthibitisha ruhusa au kupakia taarifa za karibuni. Jaribu tena; kiasi cha bidhaa hakitaonyeshwa hadi taarifa zipakie. | Hatukuweza kuthibitisha ruhusa yako au kupakia katalogi ya sasa, kwa hiyo hatuonyeshi idadi ya bidhaa zilizopo. Jaribu tena. Tatizo likiendelea, mjulishe Mmiliki. |
| inventoryEmpty | Hakuna bidhaa kwenye orodha ya stoo | Bado hakuna bidhaa |
| emptyBody | Bidhaa zitaonekana hapa zikiongezwa kwenye katalogi. | Bidhaa huonekana hapa zikishaongezwa kwenye katalogi. Kama ulitarajia kuona bidhaa, mjulishe Mmiliki. |
| filteredBody | Jaribu utafutaji au kichujio kingine. Bidhaa zako nyingine bado zinapatikana. | Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo. |
| products | Angalia bidhaa | Removed; empty-state action reuses back (Rudi kwenye muhtasari) and points to /admin. |

## Verification
Fresh checks on 9 December 2026 against bb09485 plus the test/harness changes in this report's commit:
- npm run lint: PASS.
- npx tsc --noEmit -p .: PASS.
- npx vitest run: PASS, 415 tests / 32 files.
- Focused catalogue-routes.test.ts: PASS, 20 tests (12 new state-copy tests).
- npm run i18n:check: PASS, 343 keys.
- git diff --check: PASS.
- node docs/qa/UI-05/build-fixture.mjs: PASS.
- node docs/qa/UI-05/capture.mjs: PASS, ten isolated 390 × 900 captures with reduced motion; no page errors or document horizontal overflow. Action focus and target checks pass; Enter clears filters and retry reaches the fixture loading state.

Build output is in ignored tmp/UI-05-render, not committed. No logs or render folders are included. Capture closes Chromium in finally; no server or background process was started.

## Mobile evidence and wrapping
Evidence level: offline source/React markup tests plus fresh Playwright browser assertions and visual inspection of real components in an isolated fixture. These are not authenticated admin runtime tests.

All ten JPGs are 13,841–28,047 bytes, quality 75, below 150 KB. No revised text is clipped or wraps badly. Forbidden headings use two lines; empty bodies three; filtered bodies two. English error heading uses two lines and body four. Kiswahili error body uses five lines, ending with “Mmiliki.” alone; readable with ample space and no overlap. Signed-out titles and bodies each fit one line.

| State | English | Kiswahili |
| --- | --- | --- |
| forbidden | [390 px JPG](inventory-en-forbidden-390.jpg) | [390 px JPG](inventory-sw-forbidden-390.jpg) |
| empty | [390 px JPG](inventory-en-empty-390.jpg) | [390 px JPG](inventory-sw-empty-390.jpg) |
| filtered | [390 px JPG](inventory-en-filtered-390.jpg) | [390 px JPG](inventory-sw-filtered-390.jpg) |
| error | [390 px JPG](inventory-en-error-390.jpg) | [390 px JPG](inventory-sw-error-390.jpg) |
| signed-out | [390 px JPG](inventory-en-signed-out-390.jpg) | [390 px JPG](inventory-sw-signed-out-390.jpg) |

## Limitations and next useful task
Only the requested 390 px inventory states were captured. No database writes, authentication, real permission switches, live outages, screen-reader audit or production build. Harness navigation and data are isolated. Admin remains English-first; SW evidence uses the fixture LocaleProvider, not a newly enabled SW admin. Existing surrounding English controls and horizontally scrolling filter tabs are unchanged.

The proposed Kiswahili still needs native-speaker sign-off before release, as Content requested. Preview rejected Windows JPG paths; the images were nevertheless loaded and visually inspected and are linked above.

Next: lead reviews and integrates the application and evidence commits; obtain native Kiswahili review. Keep the interim overview action until the Owner explicitly decides about Catalogue sync.
