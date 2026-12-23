# Signed-in admin review

**Partial verification · 23 December 2026 · `ea49dad6` · Local Supabase only**

No new regression was reproduced. Chromium visited 24 routes as owner, manager and order staff, in English and Kiswahili at 390, 820 and 1440 CSS px. All 432 visits reached the signed-in shell. No hydration error, uncaught script error, raw dictionary key or document overflow was detected. **126 list requests returned HTTP 503** and logged console errors. Another 54 visits showed an unavailable section.

## Pages

Each cell covers six visits. "Restricted" includes access messages and intentionally hidden pages. "503" means the data failed to load, including on owner retry. The page shell alone did not count as a successful list.

| Page | Owner | Manager | Order staff |
|---|---|---|---|
| Overview | OK | OK | Limited overview |
| Orders | 503 | 503 | 503 |
| Order detail | OK | OK | OK |
| Order issues | 503 | 503 | 503 |
| Products | 503 | 503 | Restricted |
| Product edit | OK | OK | Restricted |
| Cost prices | OK | OK | Hidden (not found) |
| Stock / Inventory | 503 | 503 | Restricted |
| Delivery zones | Save and restore OK | Edit available | Read only |
| Customers | 503 | 503 | 503 |
| Customer detail | OK | OK | Limited |
| More | OK | OK | Limited menu |
| Staff | OK | Restricted | Restricted |
| Activity | 503 | 503 | 503 |
| Reports | OK | OK | Restricted |
| Progress | Order speed missing | Same | Same |
| Regular customers | 503 | 503 | Restricted |
| Reorder list | 503 | 503 | 503 |
| Website Journey | Products partial | Same | Same |
| Media library | OK | OK | Restricted |
| Website content | Draft field checked | Read only | Read only |
| Catalogue sync | Offline | Offline | Restricted |
| Store settings | Hours missing | Same | Read only, hours missing |
| Admin Kit (unlisted) | Demo | Demo | Demo |

## Interactions

- The admin language persisted after removing `?lang=`. Sync's separate language control worked for owner and manager. No sync, external check or spreadsheet access ran.
- Staff search returned 7 → 0 → 3 → 7 rows. Sorting and role filtering worked. Returning rows faded over 440 ms including stagger, or 120 ms without stagger under reduced motion. Media search, empty results, filters, sorting and page 2 worked against local records.
- The eight failed lists kept their error state on retry. **Browser-only fixtures** exercised paging, no match, search, sort and filter controls for those lists across all six owner combinations. These 48 checks cannot verify database results.
- Checked invite, delivery, cost entry, CSV preview, stock receipt and settings validation. Keyboard navigation opened and closed a delivery editor and returned focus. The owner renamed `Local QA Review` temporarily and restored it through the same form. Reload and database reads confirmed the original business fields. Update timestamps and audit history were retained.

## Comparison and checks

All **170** matched visits on `413fa9fa` showed the same page and error states. These included every desktop combination and 26 phone checks. No application files changed. [See the counts by route and role.](results.json)

- Local PostgREST returned `PGRST202` for `jojo_order_page`, `jojo_catalogue_page`, `jojo_customer_page`, `jojo_activity_page`, `jojo_customer_rhythm_page` and `jojo_stock_forecast_page`. The API also lacked `jojo_order_speed`, `jojo_analytics_product_opportunities` and `shop_settings.opening_hours` (`42703`). Live list checks need a local database exposing these. No migrations ran.
- Both builds showed the browser's English file picker on the Kiswahili cost page and mixed-language Admin Kit samples. Settings flagged a bad phone number on blur. The browser detected an invalid email but the app showed no field warning. No invalid value was saved.
- Passed `npm run typecheck`, `eslint src`, `npm run i18n:check` (2,560 keys), `npm test -- --maxWorkers=3` (1,939 tests in 180 files) and `npm run build`. Local test accounts used the passwordless flow in `docs/qa/local-admin.mjs` against `http://127.0.0.1:54321`. Port 3402 was stopped.

## Pictures

[Overview](owner-1440-en-overview.jpg) · [Product editor](manager-820-en-edit.jpg) · [Cost upload](owner-820-sw-costs.jpg) · [Delivery zones](owner-390-en-zones.jpg) · [Progress](order_staff-820-en-progress.jpg) · [Disconnected sync](manager-1440-sw-sync.jpg)

| Owner, unavailable catalogue | Order staff, restricted catalogue |
|---|---|
| ![Kiswahili load failure](owner-390-sw-products.jpg) | ![Kiswahili permission message](order_staff-390-sw-products.jpg) |
