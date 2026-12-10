# Admin plan: make every admin workflow work (10 December 2026)

_Status: running. Updated as each step finishes._

## What the admin side contains
About 20 screens: **Dashboard · Orders** (list and detail: confirm, prepare, dispatch, complete, cancel, payment, staff notes) **· Customers** (list and detail) **· Products** (list and editor: price, offer, badges) **· Inventory** (stock in, counts) **· More →** Media, Catalogue sync (Google Sheet), Delivery zones, Staff, Website switches, Activity, Analytics, Settings. Plus **sign-in, forgot/set password and first-owner setup**.

Behind them: 6 files of server code that change data, 82 database functions, 33 tables, 101 access rules and 3 photo folders. Your development database already has 12 sign-in accounts.

## How we check it safely
Admin actions change real data (orders, stock, prices), so checking happens in three stages:

1. **Stage 1, no data changes (started now).** Trace every admin button through the code to the database function it calls. Using a read-only snapshot of your database, confirm that function exists, takes the right inputs and is allowed for that role (owner, manager or order staff). This finds anything already broken without touching data. One thing it specifically checks: this morning's database update stopped staff changing an order's status or stock directly, and any admin screen still trying to do that would now fail.
2. **Stage 2, finish QA's safety setup (started now).** The last two steps of QA's 12-step setup, ending with a first real test run that uses only clearly labelled `QA-RUN:` test data and proves it cleaned up after itself. Real orders, customers and products are counted before and after to show they weren't touched.
3. **Stage 3, signed-in admin testing (after 1 and 2).** QA creates temporary test staff accounts (owner, manager, order staff) and runs every admin workflow as each one: allowed actions must work, blocked ones must be refused. Then Design Critic scores the admin screens from signed-in screenshots, the same way the shop was done. Fix, retest, re-score.

## Who is doing what right now
| Worker | Job | Model |
|---|---|---|
| Backend | **ADM-01**: a map of every admin action, button to database to permission to on-screen reaction, marked OK / BROKEN / RISK / NEEDS-LIVE-TEST. Fixes clear code bugs without touching the database, and writes the exact list of signed-in tests for stage 3 | Sonnet 5.5 |
| QA | **QA-01h**: the last setup steps plus the first real test run, with before/after counts of real data | Sonnet 5.5 |
| Frontend | Finishing the shop's "Added ✓" confirmation and the reason under a greyed-out "Place order" (UI-21) | Sonnet 5.5 |
| Design Critic | Waits for stage 3, because most admin screens need someone signed in | (not running yet, to save your limits) |

## Results and scoreboard
(filling in as results arrive)

## What needs you
Nothing right now. Two decisions are coming in stage 3:
1. **Catalogue sync from your Google Sheet.** Testing "run sync" for real pulls your live Sheet into the development database. The default plan is a **dry run** (reads the Sheet, shows what *would* change, writes nothing). Say if you want a real sync tested too.
2. **Real staff accounts.** Stage 3 uses temporary test accounts only. If you want me to check that your actual staff accounts (there are 12 sign-in accounts) have the right roles, say so, and I'll list them by role without showing passwords or emails in chat.
