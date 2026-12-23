# Signed-in admin review

**Update** · [Lists retested](#lists-retested) covers the local database update and replaces the earlier list and panel failures below.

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

## Lists retested

**23 December 2026 · `9eb3e171` · Local Supabase only**

All **126 permitted list checks** returned real data or a verified empty result. The **18 restricted checks** showed the access message and returned HTTP 403 on direct list requests. All **54 previously incomplete panels** loaded. These results supersede the missing-schema findings above. No redesign or start-up regression was reproduced. No application code changed. The earlier file picker, Admin Kit language and email warning observations remain open.

### Local database

I followed the only loopback binding on `127.0.0.1:54321` from Kong `d7b8ee365c0a` through its REST route to PostgREST `cc910ddd26d0` and its configured database `supabase_db_jojo-usafi` (`d350eb1ebe28`, port 54322 on the host). All three shared the same Docker network. Before writing, I saved `%USERPROFILE%\Jojo Usafi Backups\20261223-54321-before-lists.dump` outside Git. I verified the archive directory and decoded the full dump without restoring it.

I reviewed and applied only these missing files from `supabase/migrations`, in order. Each ran in its own transaction with a short lock timeout and stop on error.

| Migration | Restored |
|---|---|
| `20261222150000_product_opportunities.sql` | Website Journey product opportunities |
| `20261222153000_order_speed.sql` | Order speed and `shop_settings.opening_hours` |
| `20261222160000_paged_stock_forecast.sql` | Reorder List |
| `20261222171000_paged_orders.sql` | Orders and Order Issues |
| `20261222180000_catalogue_pages.sql` | Products and Stock |
| `20261222190000_paged_customers.sql` | Customers |
| `20261222191000_paged_customer_rhythm.sql` | Regular Customers |
| `20261222192000_paged_activity.sql` | Activity |

Local history went from 42 to 50 and matched the migration files. I refreshed the API schema cache without restarting services. No reset, reseed, data deletion or hosted access.

Home, Shop and the product page loaded. Cart matched SKU `EP01-A06` at TZS 11,400. Checkout listed all five active areas. The receipt and database agreed on TZS 15,400 including TZS 4,000 delivery. I cancelled the single new test order `JU-000163` as owner. Both the stock and reservation changes netted to zero. The labelled test customer, cancelled order and audit trail remain. No existing business records were edited.

### Staff results

Chromium used the passwordless flow from `docs/qa/local-admin.mjs` with the existing local owner, manager and order staff accounts. The temporary runner selected the manager's matching proof account explicitly. Each role visited all 11 pages at **390, 820 and 1440 px** in **English and Kiswahili**. No mocked responses, console errors, uncaught page errors or raw wording keys were observed in the final checks. [Results by page and role](lists-retested.json)

Other local testing continued during the run. Orders increased from 425 to 430. I repeated comparisons affected by those writes. The last comparison matched these database totals.

| Page | Owner and manager | Order staff |
|---|---|---|
| Orders | 430 orders, quantities and amounts checked | Same |
| Order Issues | 3 open, 9 including resolved on the board | Same counts, amounts hidden |
| Products and Stock | 201 each, prices and stock checked | Both restricted |
| Customers | 95, order counts and completed spend checked | 95, spend hidden, board denied |
| Activity | 4,484 entries | 2,150 order events only |
| Regular Customers | 0 qualifying buyers | Restricted |
| Reorder List | 201 active products | 201, supplier and stock value details hidden |
| Progress | Five stages across eight weeks, no qualifying history | Same |
| Website Journey | Five figures matched for each of eight flagged products | Same figures without product links |
| Store Settings | Mon–Sat 08:00–18:00, Sun closed. Editor opened and dismissed | Same hours, read only |

Search, no-match, clear, filter, sort and row fades passed in all 126 permitted combinations. All 96 lists with a second page loaded distinct rows. In all 108 cases with a linked record, I opened one record and Back restored the exact URL, page and scroll position. The Issues list fit on one page. Regular Customers had no rows to open, reorder or page through. There were no paid, completed non-demo orders for timing or repeat purchases. I left those data gaps intact.

At 390 px in Kiswahili, all eight lists crossfaded under normal and reduced motion. Across 782 sampled frames there were no blank results frames. Reduced motion skipped the height animation. Separate signed-in API checks verified last-page boundaries, board totals and extra column pages where available.

Typecheck, `eslint src`, `i18n:check` (2,560 keys), Vitest (1,939 tests in 180 files) and the production build passed. I stopped the test server on 3404 and verified the original listener on 3000 remained running.

### Retest pictures

| Owner · Products | Manager · Stock |
|---|---|
| ![Products with prices and available stock](lists-owner-1440-en-products.jpg) | ![Stock in Kiswahili](lists-manager-820-sw-stock.jpg) |

[Reorder List](lists-order_staff-390-en-reorder.jpg) · [Order staff access message](lists-order_staff-390-sw-products.jpg) · [Regular Customers](lists-manager-820-en-regular.jpg) · [Order speed](lists-owner-1440-sw-progress.jpg) · [Product opportunities](lists-owner-1440-sw-website.jpg) · [Opening hours](lists-manager-390-en-settings.jpg)
