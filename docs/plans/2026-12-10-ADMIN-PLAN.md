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
| Step | Result | Status |
|---|---|---|
| **Stage 1: code check (ADM-01)** | **135 admin actions mapped: 40 OK, 2 broken, 15 risky, 78 need a signed-in test.** Every database function and field the admin calls exists, and no admin screen is broken by this morning's order/stock permission tightening | ✅ Merged. [Full map](../qa/ADM-01/WORKFLOWS.md) · [Report](../qa/ADM-01/REPORT.md) |
| Bugs fixed during stage 1 | Error messages that showed as success; double-click saves (photos, website settings, reservations); pages not refreshing after a save (orders, stock, products); a failed staff invite leaving a half-made account; photo replacement losing the old photo on failure; password-reset and logout errors; a sales report counting days on the wrong clock (now Tanzania time) | ✅ Merged; all 694 automatic tests pass |
| **The 2 broken actions** | "Use Sheet value" / "Keep shop value" when your Google Sheet and the shop disagree: saved in separate steps, so a failure part-way leaves mismatched data | ✅ **ADM-02 fixed and installed** on the development database: one function now saves the choice, the agreement, the history and the audit record in a single step, and refuses if someone else changed the value first. While reviewing it I caught and fixed a bug that would have made every click fail (a label the database doesn't accept). Verified: only signed-in staff can run it, the public can't, and all 712 tests pass. Final proof needs a signed-in test (stage 3) |
| Missing features noticed | No screen to edit the **staff note** on an order (the database allows it); no separate **payment editor**, **logo upload** or **customer editor** | 💡 Your call: tell me which you want built |
| Stage 2: QA setup (QA-01h) | Stopped safely at step 9b; no data touched. Testing on the shared database needs more safety wiring per test script | ⏸ See the decision below (A: local database / B: look-only account) |
| Stage 3: signed-in testing | A 24-step script per role is ready (sign-in, invites, order lifecycle, amendments, prices, stock, photos, delivery zones, staff, website, sync, reports, keyboard) | ⏳ Waiting for the decision below |

## Decisions taken (you chose A, plus "build what's needed")
- **Docker Desktop installed and running** (engine 29.10.1). QA is now starting a **private copy of the database on this computer** with every update installed, and running the 19 database test suites against it (**QA-03a**). A hard rule: QA's setup refuses to run unless the database address is local, so your shared development database can't be touched by mistake.
- **Being built (ADM-03, Backend):**
  1. A **staff-note editor** on each order.
  2. Long lists and reports no longer stop at 1,000 rows (or they clearly say "partial").
  3. A warning **"Someone else changed this — reload"** instead of one staff member silently overwriting another (products, delivery zones, website, settings).
  4. Other code-only safety fixes from the risk list.
- **Not built for now (my call; say if you want them):** a payment editor (needs a new controlled database rule), a customer editor (personal data; customers update details when they reorder) and logo upload (your logo rarely changes).
- **Next after QA-03a:** browser tests of every admin workflow as owner, manager and order staff on the private database, plus signed-in screenshots for Design Critic to score.

## Earlier decision (answered: A)
### Where signed-in admin tests run
QA stopped its last setup step safely (no data touched). Its framework for testing on the **shared** development database still needs a reviewed safety wiring for each admin test script, which means several more rounds before any admin workflow is tested live. Two faster options:

- **A. Recommended: a private test database on this computer.** Install **Docker Desktop** (free; about 10 minutes; may ask to restart). The project already has the database tool and its settings, so a worker can then start a throwaway copy of your database locally, with every update installed and test staff accounts created. It can run **all 19 existing database test suites plus every admin workflow** with full freedom to create, edit and delete, and **zero risk** to your shared data. Install from https://www.docker.com/products/docker-desktop/, open it once so it shows "Engine running", then tell me.
- **B. One test manager account on the shared development database**, for **look-only** browsing (screens, layouts, navigation, no save buttons pressed). It's clearly named, and I'd remove it afterwards. This lets Design Critic score the admin screens right away, but it can't test the actions that change data.

A and B can both happen. B gets the visual review going today, and A covers the actions properly.

### Later, in stage 3
1. **Catalogue sync from your Google Sheet.** Testing "run sync" for real pulls your live Sheet into the development database. The default plan is a **dry run** (reads the Sheet, shows what *would* change, writes nothing). Say if you want a real sync tested too.
2. **Real staff accounts.** Stage 3 uses temporary test accounts only. If you want me to check that your actual staff accounts (there are 12 sign-in accounts) have the right roles, say so, and I'll list them by role without showing passwords or emails in chat.
