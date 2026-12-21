# Reorder list and shared admin controls

This is Step 1 of the [admin lists plan](../../plans/ADMIN-LISTS-PLAN.md). The changes are local to this worktree.

## What changed

Reorder opens with 25 products. Staff can choose 10, 25, 50 or 100. A shared link overrides the saved choice. Each list keeps its own preference on that device. The old screen initially displayed 12 products and sent the whole catalogue to the browser.

List keeps the original priority order and adds numbered pages. The filter button also lets staff choose urgency, product name, SKU or lowest stock. Search covers the name and SKU of every active product. The address holds the current search, selected filters, sort, page, size and view. A change to the results starts at page one.

Board starts with one page per urgency. **Show more** adds a page to just that column. The address records how far each column has been opened and which one is visible on a phone. Cards cannot be dragged. Receive stock opens the existing product flow for people with stock-edit permission. Order staff see neither that action nor costs, supplier settings or slow-stock figures.

The Owner and Manager slow-stock summary counts all matches, including products beyond the current page. Its button filters the paged list so a second long table is unnecessary. The original forecast explanation is available under **How estimates work**.

## How urgency is decided

The shop date is the date in Tanzania. The original forecast calculates an order-by date by subtracting supplier lead time (or the shop default) from the estimated run-out date. The same positive suggested quantity that makes the list show an order-by date makes an item actionable.

| Column | First matching condition |
| --- | --- |
| Out of stock | Available quantity is exactly zero, including products without a sales estimate. |
| Order now | There is a positive suggestion and the order-by date is today or earlier. |
| Order soon | There is a positive suggestion and the order-by date is in the future. |
| Stocked | All other active products. This includes insufficient history or missing stock records. The card labels missing data explicitly. |

“Soon” uses the forecast's existing suggestion. There is no new cutoff in days. “Stocked” is the remaining group and does not guarantee that a stock record exists.

## After merging the font switch

The Reorder list and Board now inherit Plus Jakarta Sans from the admin. Body text uses 400, labels and controls use 500, and headings and key figures use 600. Numbers use equal-width digits. The Board indicator and the result container check their measurements again when fonts finish loading. The List / Board switch uses the updated shared segment. The numbered pager uses CSS sizing and stores no text widths.

The merge is `35b64bf1` with setup `849ee9a9`. A second merge, `5c272cbe`, included the Product Opportunities migration rename from setup `8204c4be`. The rename left the SQL and application code unchanged. The forecast timestamp `20261222160000` already follows Product Opportunities at `20261222150000` and Order Speed at `20261222153000`.

| Fresh local check | Result |
| --- | --- |
| Code and build | 1,571 tests in 150 files passed. TypeScript, 2,468 translation keys, schema check and the local production build passed. ESLint found zero errors and 12 existing warnings. The [font audit](../ADMIN-FONT-JAKARTA/audit.mjs) found a single admin family and only the three approved weights. |
| [Database](database.json) | I applied Order Speed before the paged forecast in the separate local stack. All 201 test products matched the original in both roles. Permissions, sorting, search, counts and rollback with reapplication passed again. |
| [Browser](browser.json) | 68 layout combinations passed, including both roles, both languages, both views, both sidebar settings and 390, 1440 and 2560 px. All sizes, individual column loads, saved links, Back, reload and empty search passed. Each List request returned at most one page. |
| [Font loading](font-swap.json) | The [delayed download test](font-swap.mjs) held the full font until the initial font and rows were visible. Across 12 Owner cases in both languages and views, measured positions and sizes changed by 0 px. No clipping, overlaps or non-tabular digits were detected. |
| [Motion and interaction](interaction.json) | The heading, toolbar and pager moved 0 px across 607 sampled frames. All 14 transitions crossfaded, including reduced motion. The sidebar moved 0 px vertically over 68 frames. Keyboard controls, slow loading, retry, scroll restoration and phone swipe passed. |

All 24 List and Board screenshots were refreshed. The original [before image](before.jpg) is retained for comparison. [Owner Board at 1440 px](owner-en-1440-board.jpg) · [Order staff Board at 390 px in Kiswahili](order_staff-sw-390-board.jpg) · [Owner List at 2560 px](owner-en-2560-list.jpg).

The results below describe the first implementation. The linked evidence files now show the merged version.

## Original local verification

I used a separate loopback Supabase project and a local production build. [The fixture](fixture.sql) contains 201 synthetic active products, including a missing inventory record and demo sales. Playwright used real local Supabase sign-ins for Owner and order staff. The sessions were set up directly with Supabase Auth. The sign-in form and a stock receipt submission were outside these checks.

| Check | Result |
| --- | --- |
| [Database tests](database.mjs) and [results](database.json) | All 201 rows matched the original forecast after the original list ordering, for each role. Counts were 50 out, 50 now, 50 soon and 51 stocked. Every column's second page matched. Search, literal wildcards, multi-select, all sorts, clamping, slow-stock filtering and denied access passed. |
| [Browser checks](check.mjs) and [measurements](browser.json) | 68 layout combinations passed. Both roles, EN and SW, both views and both sidebar settings at 390, 1440 and 2560 px. Additional Owner EN checks at 430, 768, 1024, 1920 and 3440 px. Mobile uses its own top bar for either saved sidebar setting. No page overflow. Measured controls were at least 44 px. |
| Paging and history | Both roles exercised all four sizes in both views, first, intermediate and last pages, empty search, all four Show more buttons, Back, reload, saved size and overriding links. An expanded Board link replays the requested column pages. |
| Network | 146 recorded responses. A List change fetched one page. Owner page 2 at 25 returned 25 products and the total of 201 in 8,764 bytes. Board at 10 returned 40 cards, then just 10 from the requested column. No fixture SKU appeared in the initial page HTML. |
| Motion | Across 620 animation frames in 14 checks, the heading, toolbar and page bar shifted 0 px. Normal size and view changes had 13 measured heights. Reduced motion used a 100 ms crossfade with no height tween. An earlier reduced-motion run exposed a blank frame. Running both fades together fixed it. |
| [Interaction tests](interaction.mjs) and [results](interaction.json) | Keyboard selection and Escape, switching sort and filter, clamping, retry after an injected 503, and scroll restoration after opening Receive stock passed. Horizontal wheel and touch gestures advanced the phone Board. A delayed request reached the slow state and recovered. The exact middle page at each size began with AL-101 in SKU order. The sidebar toggle, avatar and 14 icons had zero vertical movement across 68 frames. |

[Before](before.jpg) · [Owner List](owner-en-1440-list.jpg) · [Owner Board](owner-en-1440-board.jpg) · [Phone Board in Kiswahili](order_staff-sw-390-board.jpg) · [Ultrawide List](order_staff-en-2560-list.jpg)

The other captures follow the same role, language, width and view naming convention. Screenshots show settled pages. The frame and network measurements come from browser assertions.

### Checks and reproduction

The application revision is `15678f11` on top of `3f901ca4`. The two additional response tests are in `ba4ab1d9`. `npm test` passed 1,564 tests in 149 files. `npm run typecheck`, `npm run schema:check`, `npm run i18n:check` and the local Next production build passed. `npm run lint` completed with 12 unrelated warnings and zero errors. The local Supabase advisors reported no issue naming the new function.

The runners expect a private local project named `jojo-al1-8d8c55` under ignored `tmp/al1`, with API and database ports 64321 and 64322 bound to 127.0.0.1. I copied this revision's base migrations, config and empty seed there before adding the new function. I used the repository's Windows loopback binding approach scoped to these containers. The test setup refuses other project IDs or port bindings. Keys come from local status and passwords are generated in memory.

From the repository root I ran `node docs/qa/ADMIN-LISTS-1/database.mjs` against the isolated catalogue. The app runner uses `node docs/qa/ADMIN-LISTS-1/app.mjs build` and then `node docs/qa/ADMIN-LISTS-1/app.mjs start` on port 3196. It runs the same Next build as the package script with explicit local settings. I ran `node docs/qa/ADMIN-LISTS-1/check.mjs` and `node docs/qa/ADMIN-LISTS-1/interaction.mjs` against that build. These checks use Chromium. A physical phone and a spoken screen-reader session remain untested.

## Rollback

Use the prior Reorder app version with [rollback.sql](rollback.sql). The script drops only the new eight-argument function and requests a schema cache reload. In the isolated rehearsal, the original forecast still returned 201 rows after the drop. Reapplying [the migration](../../../supabase/migrations/20261222160000_paged_stock_forecast.sql) restored the paged result. No old migration changed.

## How to adopt the kit

1. Define the permitted facets, sort choices and column IDs in one shared configuration. Reorder's [config.ts](../../../src/components/admin/reorder/config.ts) is an example. Omit restricted choices on the server as well as the screen.
2. Implement a staff-authorized, private, uncached GET endpoint. Parse with `parseList` from [model.ts](../../../src/components/admin/toolbar/model.ts). Implement `ListLoader<Row, Extra>` with a deterministic last sort key. Apply filters and sorting before counting and paging. Clamp the page after counting. Validate the response and return an error if data is unavailable.
3. Return `{ total, page, rows, columns }`. List sends one page and empty columns. Board sends empty rows and one `{ total, rows }` per column. For a request with `column` and `page`, return only that column's requested page. Extra fields can carry safe summaries.
4. Call `useAdminList(facets, sorts, [], { id, board })` with a stable per-list ID and pass the result to `usePagedData` and `AdminToolbar`. Set `board` to false for lists without stages. Keep the heading and pager outside `PageTransition`. Render the existing row in List and pass a keyed card renderer and the hook's `more` callback to `Board`. See [ReorderList.tsx](../../../src/components/admin/reorder/ReorderList.tsx).
5. Check the real role responses, empty results, retry and saved links before enabling another list. Never send all rows in the page component alongside the paged endpoint.

## Handoff

The shared controls and URL state are in `src/components/admin/toolbar/`. The Reorder page and its `records` endpoint, the components in `src/components/admin/reorder/`, the server loader, both dictionaries, database types and the SQL migration changed. The database and browser evidence is in this folder.

The database computes the existing forecast for the whole catalogue inside Postgres on each request, then filters, ranks and returns just the requested rows. This keeps the original demo exclusions, finance permissions and calculations intact. It reduces data sent to the app. The cost of computing the full forecast for a much larger shop remains unmeasured. With 100 selected, a column containing fewer than 100 products fits on its first page.

The font work is integrated. The next step is review for integration into the setup branch. The other lists keep their current behaviour until their adapters are added. No live database, remote push or deployment was involved.
