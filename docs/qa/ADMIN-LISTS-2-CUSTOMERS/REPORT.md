# Customers, Regular customers and Activity Log: pages, page size and Board

Step 2c of the [admin lists plan](../../plans/ADMIN-LISTS-PLAN.md). Local only: no live database, push or deployment.

## What changed

All three lists now load one page at a time. Staff choose 10, 25, 50 or 100 per page (25 by default, remembered per list on each device). Search, filters and sorting run in the database, so they cover every record, not only the page on screen. Page, size, view, search, filters and sort live in the address, so refresh, Back and shared links reopen the same view. Before, Customers sent every customer and every order to the browser, and the Activity Log showed only the latest 50 events.

**Customers** (`/admin/customers`)
- List rows look exactly as before. The existing filter (No orders, One order, Repeat customers) and sorts (Newest, Oldest, Name, Most orders) still work, now across all customers.
- **Owners and managers** also get a **Board**: New, Returning, Due to reorder, Gone quiet. Each card shows the name, phone, paid orders and last paid order, a status badge where it helps ("Overdue", "Due 30 Dec 2026"), and the amount spent. Tapping a card opens the customer, as before. Each column loads 10, 25, 50 or 100 at a time with **Show more**.
- Customers with no paid, completed order yet have no place on the Board. A note above the Board says how many there are, with a **Show List** button. **How the Board groups customers** explains the columns underneath.
- **Order staff** get List only. There is no Board switch, and no amounts appear on screen or in any response. If someone asks for the Board anyway, the server and the database both refuse.
- Opening a customer keeps the list's address. Both the browser's Back and the record's own Back link return to the same page, filters and scroll position.

**Regular customers** (Reports → Regular customers)
- The returning-buyers summary and the consent notice are unchanged. The list is now paged and searchable by name or phone. It can be sorted by most overdue first (S8's order and the default), name, most orders or latest order.
- A shortcut strip under the search shows **All · Due now · Due soon · Later**, each with its count. **Due now** is exactly the old "Due to reorder" list (tested).
- **Board**: Due now, Due soon, Later. Cards show the name, phone, status, orders, spend and last order. The WhatsApp button still appears only for customers who agreed to reminders.
- Opening a customer from here returns to Regular customers, not to Customers.

**Activity Log** (`/admin/more/activity`)
- It now covers the **whole history** instead of the latest 50. Search works in the language on screen, so Kiswahili words find Kiswahili sentences.
- **Event type** (Owner and Manager) and **Recorded by** (every name in the log) filters remain, along with Newest or Oldest first. Entries with recorded changes still expand to show before and after.
- There is no Board, because a log has no stages.
- Order staff still see order events only. Stock and audit records stay Owner and Manager only.

## How the Board columns are decided

Both Boards use S8's own rules from `jojo_customer_rhythm()`, which runs unchanged:

- Only paid, completed orders count. They are grouped by phone number, and demo orders are left out.
- A customer's usual gap is the median time between their orders. With only two orders, S8 uses the category's median instead.
- S8 calls a customer "due" once 125% of that gap has passed.

Example: someone who usually buys every 8 days is due on day 10.

| Board | Column | Who is in it | Example, every 8 days |
| --- | --- | --- | --- |
| Customers | New | Exactly one paid, completed order | — |
| Customers | Returning | Two or more, not due yet (including "too early to tell") | days 1–9 |
| Customers | Due to reorder | S8 "due today" or "overdue" | days 10–19 |
| Customers | Gone quiet | Still no order at twice S8's due point | day 20 onwards |
| Regular customers | Due now | S8 "due today" or "overdue" (the old due list) | day 10 onwards |
| Regular customers | Due soon | Past their usual gap, inside the extra 25% S8 waits | days 8–9 |
| Regular customers | Later | Everyone else, including "too early to tell" | days 1–7 |

No new number of days was invented: every column comes from S8's own gap and due date. Cards cannot be dragged between columns.

## Decisions to confirm

S8 had no definition for "gone quiet" or "due soon", so I chose these. Each is a one-line change if you want it different.

1. **Gone quiet** = no order by twice S8's due point, meaning a second reorder has been missed.
2. **Due soon** = past the usual gap but not yet due. The window scales with each customer: 2 days for an 8-day buyer, 8 days for a 30-day buyer. A fixed "due within 7 days" would be the alternative.
3. **Customers with no paid, completed order** stay off the Board, and a note gives the count. These are customers whose orders are pending, cancelled or demo only. The other option is to show them in New.
4. **Board cards count paid, completed orders**, because that is what decides the column. List rows keep counting every order, as they always have. The same customer can show "4 orders" in List (one cancelled) and "3 paid orders" on the Board. Without this, an overdue card could say "last order 6 days ago" because of a later cancelled order.
5. **Regular customers now opens on everyone, most overdue first.** The old first view showed only those due. Due people are still at the top, and **Due now** brings back the old view with one tap. Old links (`?view=all`) still open.
6. **Name sort** uses the database's alphabetical order. On the test data it matched the old screen exactly. Names with unusual punctuation could sort slightly differently.

## Local verification

All checks ran on application revision `daef58dd`. That revision includes the latest setup branch, with the shared paired pager and the Glide Select page-size menu. Everything ran against a private loopback Supabase stack and a local production build. The [fixture](fixture.sql) is synthetic:

- 248 customers and 486 orders.
- Regular customers at every stage of S8's timing, demo customers and customers who agreed to WhatsApp.
- 1,397 order events, 36 stock movements and 16 audit records.

Sign-ins used real local accounts for Owner, Manager, order staff and a signed-in non-staff user.

| Check | Result |
| --- | --- |
| [Database tests](database.test.ts), [results](database.json) | **11 passed.** Every customer page matched the old screen's order for all four sorts, for Owner and order staff. Search plus every filter combination, 55 in all, returned exactly the records the old screen's own matching rule finds across all customers. Board columns came to New 50, Returning 53, Due 50, Gone quiet 32, with 63 outside. Each column's every "Show more" page matched S8, and each card's paid orders and last date matched S8. Regular customers returned S8's report unchanged in S8's order; Due now (82) is the old due list; Due soon 10, Later 43. Activity sentences and "recorded by" matched the old code word for word in English and Kiswahili, for all 1,448 entries (1,397 for order staff). |
| Permissions (same tests) | Order staff get no amounts, no Board and no Regular customers. Stock and audit sources are refused for them. Non-staff and signed-out callers are refused by all three functions. Invalid sizes, sorts and columns are rejected, and impossible page numbers are clamped to the last page. Withdrawing a customer's WhatsApp consent removes the link. |
| Unit tests | 10 new endpoint tests cover roles, money, Board refusal, lane checks, labels and partial-page rejection. The whole suite passed: **1,689 tests in 154 files**. TypeScript, the schema check, 2,516 translation keys and the production build passed. ESLint: 0 errors, 11 older warnings in other files. The database linter found nothing in the three new functions. |
| [Browser matrix](browser.json) | **42 combinations passed.** These cover Owner and order staff, English and Kiswahili, 390, 1440 and 2560 px, and List and Board. In every one: no page overflow, every control at least 44 px, tabular figures, one font and no weight above 600. Order staff never saw a Board switch or an amount. A Board link opened as List for them, and the server returned 403 for a direct request. The first HTML of each page carries no customer or event records. |
| Paging | Each list was checked at 10, 25, 50 and 100. Each time the first, middle and last pages loaded with the right row counts, and the chosen size was remembered. A search with no matches showed the right empty message. Six "Show more" buttons each loaded just their own column (10 → 20). On a phone, the Board shows one column per screen; swiping to Due to reorder and reloading kept that column in view. |
| Network | **246 responses checked:** each change sent exactly one request and never returned more than one page. Examples: Customers Board at 10 was 40 cards, 10.8 KB. Activity page 2 at 25 was 25 of 1,448 entries, 6.0 KB. |
| Back | Each list was opened on page 3, scrolled down, a record opened, then Back pressed. Each returned to page 3 with the same rows and exact scroll: Customers 120 → 120 px, Regular customers 957 → 957, Activity 872 → 872. The customer record's own Back link also returned to page 3. |
| Motion | **52 transitions, 2,613 frames** at 1440 and 390 px. For page, size, search and view changes, the heading, toolbar and pager moved **0 px** while rows crossfaded. The height glides when content changes. Reduced motion used a quick crossfade with no height glide. The first filter (and Clear all) opens or closes the chip row over 8–9 frames instead of one, and further filter changes move nothing. |

Screenshots (all role, language, width and view combinations, named `role-lang-width-list-view.jpg`) include: [Owner Customers Board 1440](owner-en-1440-customers-board.jpg) · [Owner Customers Board 2560](owner-en-2560-customers-board.jpg) · [Order staff Customers 1440](order_staff-en-1440-customers-list.jpg) · [Order staff Regular customers (not for this role)](order_staff-en-1440-regular.jpg) · [Regular customers Board, Kiswahili, 390](owner-sw-390-regular-board.jpg) · [Activity Log 1440](owner-en-1440-activity-list.jpg) · [Customers Board, Kiswahili, 390](owner-sw-390-customers-board.jpg).

Not tested: a physical phone and a spoken screen-reader session.

## Changes to the shared kit

Verification found two problems that affect **every** paged list, not only these three. I fixed both with small changes:

1. **Back near the bottom of a short page came back short** (`useAdminList.ts`). On a page of 10 or fewer rows, the bottom pager joins a moment after the rows. The kit restored the scroll position during that moment, so the browser cut it short (957 → 894 px). The restore now re-applies until it holds, for at most about three quarters of a second, and stops the instant the person scrolls, taps or types.
2. **The first filter made the pager jump 54 px in one frame** (`AdminToolbar.tsx` / `.module.css`). The chip row's space now opens and closes smoothly, so the pager glides instead of jumping.

I made no other kit changes. I made existing functions in `orders.ts` and `audit-activity.ts` exportable, without changing their behaviour, so the database sentences come from the same source. I split S8's validation so one page can be checked with S8's exact rules; S8's own tests still pass. `RecordList`'s customer and activity modes are no longer used; I left them for the kit owner to remove.

## Database changes and rollback

There are three new migrations; no old migration was edited:

- [`20261222190000_paged_customers.sql`](../../../supabase/migrations/20261222190000_paged_customers.sql)
- [`20261222191000_paged_customer_rhythm.sql`](../../../supabase/migrations/20261222191000_paged_customer_rhythm.sql)
- [`20261222192000_paged_activity.sql`](../../../supabase/migrations/20261222192000_paged_activity.sql)

Each adds one read-only function that runs with the caller's own rights:

- Only signed-in users may call it.
- Each checks the staff role first.
- Regular customers keeps S8's Owner/Manager check, because it calls S8's function.

Tables, grants and row security are unchanged.

**Rollback, rehearsed:** restore the previous app version first, then run [rollback.sql](rollback.sql), which drops only the three new functions. In the [rehearsal](rollback.mjs), S8 still returned all 135 regular customers. Customers, orders and events were untouched, and a call to a dropped function got "not found". Re-applying the migrations restored all three with the same permissions ([results](rollback.json)).

## Reproduce

These scripts expect a private local project `jojo-al2c-a108f3`, set up as follows:

- Under the ignored `tmp/al2c`: copies of this revision's config (ports 65321/65322), empty seed and migrations.
- Started on its own Docker network, then pinned to 127.0.0.1 with [bind.mjs](bind.mjs).
- Each script refuses any other project or binding.

From the repository root:

1. `node docs/qa/ADMIN-LISTS-2-CUSTOMERS/seed.mjs` loads the fixture once.
2. `node docs/qa/ADMIN-LISTS-2-CUSTOMERS/apply.mjs` reloads the three functions.
3. `npx vitest run --config docs/qa/ADMIN-LISTS-2-CUSTOMERS/vitest.config.mts` runs the database tests.
4. `node docs/qa/ADMIN-LISTS-2-CUSTOMERS/app.mjs build`, then `… app.mjs start` (port 3197).
5. `node docs/qa/ADMIN-LISTS-2-CUSTOMERS/check.mjs matrix`, then `paging` and `motion`.
6. `node docs/qa/ADMIN-LISTS-2-CUSTOMERS/rollback.mjs`.

## Not measured

- Every request computes S8's full report inside Postgres, as S8 always has. The Activity Log builds every sentence so search can cover them. Both are quick at this test size (1,448 log entries), but the cost for a much larger shop is unmeasured.
- The customer record page still loads all customers to find one. It is unchanged and outside this step.

## Kiswahili for native review

| Key | English | Kiswahili |
| --- | --- | --- |
| customers.lanes | New · Returning · Due to reorder · Gone quiet | Wapya · Wanaorudi · Wanatarajiwa kununua tena · Wamekaa kimya |
| customers.completedMany | {count} paid orders | Maagizo {count} yaliyolipwa |
| customers.outside | {n} customers without a paid, completed order are only in List. | Wateja {n} wasio na agizo lililolipwa na kukamilika wako kwenye Orodha tu. |
| customers.showList | Show List | Onyesha Orodha |
| customers.boardHow | How the Board groups customers | Jinsi Ubao unavyopanga wateja |
| adminRhythm.now · soon · laterLane | Due now · Due soon · Later | Wanatarajiwa sasa · Wanatarajiwa karibuni · Baadaye |
| adminRhythm.timing | Reorder timing | Muda wa kununua tena |
| adminRhythm.sortDue · sortRecent | Most overdue first · Latest order first | Waliochelewa zaidi kwanza · Agizo la karibuni kwanza |
| activity.subtitle | Everything recorded that your role can see, newest first. | Kila kilichorekodiwa kinachoonekana kwa wajibu wako, vipya kwanza. |

The longer explanations (`customers.boardMethod`, `adminRhythm.lanesHow`) and the no-match and error messages are in both dictionaries too.
