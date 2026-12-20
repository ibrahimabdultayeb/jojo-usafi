# Admin filters

The selected pill now stretches and slides between choices. On phones, swipe across a long row to reach more options. A faded edge shows where there are more choices. With reduced motion the pill moves directly to its destination.

## Screenshots

Each link opens the signed-in page on the local production build. The list screenshots show the sort controls inside the filter panel. Orders and Customers use the DEMO search, and staff email addresses are masked.

| Control | Desktop | Phone |
|---|---|---|
| Orders · status counts | [1440](orders-1440.jpg) | [390](orders-390.jpg) |
| Orders · sort | [1440](orders-sort-1440.jpg) | [390](orders-sort-390.jpg) |
| Overview · date range | [1440](overview-1440.jpg) | [390](overview-390.jpg) |
| Daily trend · metric | [1440](trend-1440.jpg) | [390](trend-390.jpg) |
| Best sellers · ranking | [1440](sellers-1440.jpg) | [390](sellers-390.jpg) |
| Website Journey · date range | [1440](journey-1440.jpg) | [390](journey-390.jpg) |
| Website Journey · Kiswahili | [1440](journey-sw-1440.jpg) | [390](journey-sw-390.jpg) |
| Catalogue Sync · language | [1440](sync-1440.jpg) | [390](sync-390.jpg) |
| Order Issues | [1440](issues-sort-1440.jpg) | [390](issues-sort-390.jpg) |
| Inventory | [1440](inventory-sort-1440.jpg) | [390](inventory-sort-390.jpg) |
| Customers | [1440](customers-sort-1440.jpg) | [390](customers-sort-390.jpg) |
| Activity Log | [1440](activity-sort-1440.jpg) | [390](activity-sort-390.jpg) |
| Media Library | [1440](media-sort-1440.jpg) | [390](media-sort-390.jpg) |
| Team & Permissions | [1440](staff-sort-1440.jpg) | [390](staff-sort-390.jpg) |

## Motion

The three frames show Revenue changing to Orders at 0, 150 and 400 ms, from top to bottom. Chromium's animation clock was stepped between captures.

![Desktop motion](motion-1440.jpg) ![Phone motion](motion-390.jpg)

## What stayed the same

- The existing Rubber Segment supplies the motion, radio buttons and keyboard controls. The wrapper adds two sizes, counts, busy feedback, focus and horizontal scrolling. It uses the requested theme tokens with the current admin palette as a fallback. No storefront colours or icons were changed.
- The same Orders and date strips now work on phones in place of their compact versions. Independent dropdowns, including zone and payment, remain dropdowns. Checkboxes still let staff select several filters together. A combined Orders link displays the selected stages and matching count.
- Reports and Delivery Zones have no segmented filter on this branch. Website Journey shares the Overview presets. The Custom date form, comparison switch and individual Journey dropdowns retain their existing functions. Sidebar links, permission forms and payment forms are not filters.
- The first pass excluded Products and Store Settings. The follow-up below covers both rebuilt pages.

## Checks

| Check | Result |
|---|---|
| Production build and typecheck | Passed |
| Automated tests | 1,101 passed across 116 files, including three new scroll and edge cases |
| English and Kiswahili | Passed for 1,682 translation keys |
| [Browser checks](browser.mjs) | Passed at 1440 and 390 with local Supabase and disposable staff. Verified keyboard focus, arrow keys, Home, End, combined stages, reload, pending state, Custom and reduced motion. |
| Additional Playwright checks | Counts matched demo results, including zero. Sorting survived reload. The two Overview metrics, Journey in Kiswahili and the Sync language switch worked. Undo cancelled without a write. Order requests were intercepted as a precaution. |
| Appearance | All ten pages captured at both widths. No horizontal page overflow. Both ends of Inventory sort aligned within one pixel after removing the closed panel's scaling for these controls. |
| App and new browser test lint | Passed |
| Whole repository lint | Failed on 298 existing errors. 283 were under `tmp/` and 15 in earlier QA scripts. A second run excluding only those locations passed. No lint rules changed. |

The five earlier scripts are ADM-NAV-SPEED/speed.cjs, ADM-NAV-STALL/loop.cjs, ADM-NAV-STALL/ping.test.cjs, AUDIT2-A/fixture.cjs and UI-23/fixture.cjs. No excluded page files, database records or storefront components were changed by the implementation.

## Products and Store Settings follow-up

| Signed-in local page | Desktop | Phone |
|---|---|---|
| Products | [Low stock at 1440](products-1440.jpg) | [All at 390](products-390.jpg) |
| Store Settings | [Section links at 1440](settings-1440.jpg) | [Contact at 390](settings-390.jpg) · [Holding with an unsaved change](settings-holding-390.jpg) |

Products now uses the shared Segment for status counts at every width. Category, Brand and Sort by remain dropdowns, as with the standalone controls on Orders. Store Settings uses Segment on narrow screens and keeps the side links on wide screens.

On `99fd6ed5`, `npm run typecheck`, `npx eslint src` (three existing warnings), `npm test` (1,128 passed), `npm run i18n:check` (1,736 keys) and `npm run build` passed. Signed-in Chromium checks used local Supabase only. Both languages passed layout checks from 390 to 3440 pixels. At 390 and 1440 we checked counts, combined links, sorting, reload, filtered-empty results, keyboard controls, reduced motion, the save bar and the leave warning. The website switch request was intercepted to check pending and failure recovery. The empty catalogue was checked separately with an isolated render. No product or settings changes were saved.
