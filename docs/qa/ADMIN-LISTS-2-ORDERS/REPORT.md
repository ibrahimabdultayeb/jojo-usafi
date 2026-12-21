# Orders and order issues

Both screens now request one page at a time. The old pages sent all 808 order numbers and all 404 open issue numbers in the initial HTML in the [local comparison](before.json). The new pages sent zero fixture order numbers in that HTML. The browser then requested the selected page from a private staff endpoint.

## Changes and board columns

List starts at 25 per page. Each screen remembers its own 10, 25, 50 or 100 setting. A link overrides the device setting. Board requests that many cards per column. **Show more** appends just the next page in that column. The shared pager appears above List and also below long results. Cards do not drag.

| Orders column | Stored order states |
| --- | --- |
| New | `new`, `awaiting_confirmation` |
| Confirmed | `confirmed` |
| Preparing | `preparing` |
| Out for delivery | `out_for_delivery` |
| Completed | `completed` |
| Cancelled / failed | `cancelled`, `delivery_failed` |

All eight states fit. The chip and stage filter still distinguish each one. The sidebar badge counts only `new`. The New column also includes orders waiting for confirmation. The oldest waiting marker covers the whole queue. Stage shortcut counts include all other filters, even when the current page contains only one stage.

Order Issues keeps the open work queue as its List. Its Board includes **Open** (`open`) and **Resolved** (`resolved`), the only stored states. A resolved report leaves the open list and moves to Resolved on the board. Staff can still open the order for the full review checklist. The existing issue-list Resolve button is available on open issue cards.

The two quick steps on Orders are Start preparing and Send out for delivery. Both keep the five-second Undo period. Steps requiring a call, payment, stock decision or further review still use the order workspace. The link back from the workspace returns to the originating list or board with its query.

## Who can see what

Both endpoints require active staff with order access. The database function also checks staff status and runs with the caller's row permissions. Owner and order staff retain the individual order totals and collection instructions already shown on Orders. The [existing access review](../ADMIN-FUNCTIONAL-AUDIT/REPORT.md) also identifies individual order totals as permitted. Order staff receive no monetary field on issue cards. Only Owner and Manager can see totals there. Neither endpoint returns profit, costs, customer spend, payment references or private notes.

## Local database and rollback

The [new migration](../../../supabase/migrations/20261222171000_paged_orders.sql) adds one read function. The [rollback](rollback.sql) removes only that function. I applied it in the isolated local stack, rolled back, checked that the function was gone, then reapplied it and reran the comparisons. Existing migrations are unchanged.

[Setup](setup.mjs) checks the dedicated project and loopback ports via [local.mjs](local.mjs). The [synthetic fixture](fixture.sql) contains 101 orders in each state, 404 open issues and 404 resolved issues. [Database tests](database.mjs) made 52 list comparisons per role, checked the first two pages of every column, and confirmed both requests were denied for an anonymous caller and an authenticated nonstaff user. [Results](database.json) give each column's total and page lengths.

The checks cover literal percent and underscore characters, case and spaces, displayed phone numbers, translated issue labels, grouped stages, comma-containing zones, paid methods, placement dates, all five dashboard date bases, SKU, all sorts, ties and page clamping. Filters run before ranking and paging. PostgreSQL still counts and ranks all matches, so network savings do not prove latency at much larger volumes.

## Browser checks and evidence

These were real local Supabase sessions in Chromium with synthetic records. The runner signs in through Supabase Auth and sets the local browser session. It does not type through the login form.

| Check | What happened |
| --- | --- |
| [Orders](orders-browser.json) and [Issues](order-issues-browser.json) | 68 layout combinations per screen, including Owner and order staff, English and Kiswahili, both views, sidebar expanded and collapsed, and 390, 1440 and 2560 px. Extra Owner English checks at 430, 768, 1024, 1920 and 3440 px. No page overflow. Each phone showed one column at a time. |
| Every size | The [second pass](sizes.mjs) checked all combinations of role, language, screen, requested width and page size after the saves. Each of the 96 combinations checked the first, middle and last List pages and the Board, for 384 checks in all. [Owner results](sizes-owner.json) and [order staff results](sizes-order_staff.json) include the returned lengths. |
| Network | The [main browser runner](check.mjs) recorded 296 responses before the separate size sweep. Each tested change made one page request. Owner page one at 25 returned 25 of 808 orders in 7,863 bytes and 25 of 404 open issues in 7,496 bytes. At 10 per page the boards returned 60 orders or 20 issues, then 10 more in only the requested column. Every column was checked. |
| Navigation and motion | The three measured boxes were the heading, toolbar and page bar. They moved 0 px over 1,529 frames across 32 transitions, plus 340 frames across eight checkbox changes. All 32 transitions showed overlapping fades. Reduced motion kept the fade and skipped height animation. The first filter originally pushed the pager down 54 px. The fix reserves space for one row of filters. |
| [Interaction results](interaction.json) | Both roles returned from a detail page to page three with exactly the same scroll offset on phones and desktop. Touch swipes and column restoration worked. The lower pager returned focus to the results. A simulated 503 showed an error and retry preserved the query. Both views handled no matches. |
| [Slow and denied states](states.json) | A delayed first response triggered the slow loader and recovered. Simulated 403 responses cleared previous records. An out-of-range page clamped to the last page. Back restored a board with 20 cards in its expanded column at the same scroll offset on each screen. Kiswahili issue search and combined SKU, stage and zone filters worked. |
| [Saved actions](actions.json) | Both roles undid a card advance, then moved a confirmed order to Preparing. Confirmed fell from 101 to 99, Preparing rose from 101 to 103, and the new badge stayed at 101. Resolving one open issue per role took Open from 404 to 402 and Resolved from 404 to 406. The sidebar count followed the saves. The checks read the saved states from the local database. |

[Orders before](before-orders.jpg) · [Orders list](orders-owner-en-1440-list.jpg) · [Orders board](orders-owner-en-2560-board.jpg) · [Kiswahili phone board](orders-order_staff-sw-390-board.jpg) · [Issues before](before-order-issues.jpg) · [Issue cards for order staff](order-issues-order_staff-sw-390-board.jpg) · [After resolution](resolved-owner.jpg)

## Checks and reproduction

The [check excerpts](checks.json) are from application revision `5307e790`. TypeScript, translation parity for 2,475 keys, the offline schema check, 1,674 tests in 152 files and the local production build passed. Lint reported 11 warnings and zero errors. The [six new unit tests](../../../src/lib/admin/order-page.test.ts) include malformed results and staff restrictions.

The dedicated stack was `jojo-al2o-a8abb4`, under ignored `tmp/al2o`, with a copy of the base migrations and an empty seed. The API and database were bound to 127.0.0.1 on ports 61321 and 61322. Credentials came from that stack's local status. Use a fresh private fixture for replay because the action checks intentionally change two orders and two issues.

```powershell
npm run typecheck
npm run i18n:check
npm run schema:check
npm test
npm run lint
$qa = "docs/qa/ADMIN-LISTS-2-ORDERS"
node "$qa/setup.mjs"
node "$qa/database.mjs"
node "$qa/app.mjs" build
node "$qa/app.mjs" start
```

With the local build running on port 3198, the browser checks run from a second terminal in this order.

```powershell
$qa = "docs/qa/ADMIN-LISTS-2-ORDERS"
node "$qa/check.mjs" orders
node "$qa/check.mjs" order-issues
node "$qa/interaction.mjs"
node "$qa/states.mjs"
node "$qa/actions.mjs"
node "$qa/sizes.mjs" owner
node "$qa/sizes.mjs" order_staff
```

## Handoff

The route pages and their private `records` endpoints, the [shared server reader](../../../src/lib/admin/order-page.ts), the [order components](../../../src/components/admin/orders), the single-order issue reader, database types and contract tests, both dictionaries and the new migration changed. The shared pager came from the accessibility branch's commits `487f21cd` and `36dae509`. The requested setup branch was merged at the start. Its last merge at handoff reported up to date at `84922490`. The paired pager changes were still on the accessibility branch, so I merged those two commits into this worktree directly.

The next step is integration review with the other list adapters. Review the migration and its rollback together with the app. This work did not touch a hosted database, push a branch or deploy. Chromium checks used emulated screen sizes. The sign-in form, physical devices, other browsers and the full checkout, dispatch and payment workflows were outside this check.
