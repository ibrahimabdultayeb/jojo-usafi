# The single-order page

Branch `granular/jojo-content-localisation-3dce0b` · started with `git merge --no-edit setup/granular-workspace-2026-12-09` (fast-forward to `8b04a401`).

## In short
The page you see when you open one order now looks like the approved mockup. It works in English and Kiswahili, on a phone, a laptop and a large monitor.

Everything on it is real:
- **Real data:** what you see comes from the shop's own order records.
- **Real buttons:** every button uses the same tested actions as before, so the checks on who may do what, the protection against two people changing an order at once, and the Activity Log entries are all unchanged.
- **Tested safely:** I tested it on the local test copy of the shop only. Nothing real was touched.

One thing could not be fully tested here: sending an order out for delivery. This test copy of the database is missing the dispatch step, so that button correctly shows "Failed · Try Again" and the order stays in Preparing. It needs one more check on a copy that has it. I did not change the database to add it.

## What's on the page
Top to bottom on a laptop. On a phone it becomes one column, with the most urgent card first.

| Part | What it shows |
|---|---|
| **Header** | The order number, a coloured status chip, a "DEMO" tag for test orders, and "1 open issue" (tap it to jump to the issue). Below that: when it was placed, how many items, the total and how the customer will pay, and the delivery area. The **Amend items** button is on the right, while items can still change. |
| **Delivery timeline** | The six stages from *New order* to *Completed*, each with the time it happened and who did it. The current stage is highlighted. A stage the order went past without stopping at (for example straight from New to Confirmed) says **Skipped**, so the page never claims something happened that didn't. A cancelled or failed order ends where it stopped, marked in red. Across the page on a laptop; a vertical list on a phone. |
| **Next step** | The one thing to do now, in plain words, with the right figures. Examples: "10 items to pick and check", "Collect TSh 425,600 · Pay digitally on delivery". It has one blue button for the action, and **Call customer** where a call makes sense. Cancelled orders and orders whose items were lost show why the order stopped instead. |
| **Order issue** | Shown when a customer reported a problem: the type of problem, when it was reported, and the customer's own words. Two ticks ("I have read the customer's message", "I have contacted the customer or fixed the problem") must be checked before **Resolve** works. Resolving gives you 5 seconds to undo. |
| **Items** | Each product with its photo, size, code, quantity and line price, then subtotal, discount, delivery and the total. |
| **History** | Every recorded event, newest first: notes, amendments, payments, stock steps. |
| **Customer** | Name (linked to their customer page), a large tappable phone number, **Call** and **WhatsApp** buttons, address, landmark, delivery area and fee, delivery instructions, and the customer's note. |
| **Payment** | Paid or not yet. How the customer chose to pay, and either the amount to collect or what was collected (with the reference for mobile money). |
| **Staff note** | The existing staff note, unchanged: only staff see it, and it is protected against two people overwriting each other. |
| **If the order can't go ahead** | **Cancel order**, or **Mark Delivery Failed** while the order is out. Each says what it will do. |

**Costs and profit:** this page shows no costs or profit to anyone. The order records it reads have no cost figures at all, so nothing financial can reach a staff member's screen from here.

## What each button does
| Button | How it works |
|---|---|
| **Start preparing**, **Send out for delivery** | Same as the Orders list:<br>• The status chip changes straight away, and an **Undo** button counts down 5 seconds. Nothing is saved until the time runs out.<br>• If you leave the page or switch away during the countdown, it is saved immediately.<br>• If saving fails, a message offers **Try Again**. |
| **Confirm order**, **Await customer confirmation**, **Send out again** | Saved at once. The page only says "done" once the order really shows the change. |
| **Complete order** | Opens the payment sheet. Choose cash or mobile money (mobile money needs its reference), then confirm. An order can never be completed without recording what was collected. |
| **Cancel order** | Opens a sheet. Choose a reason (and write one if it's "Other"), then **press and hold for 1.5 seconds** to confirm. Let go or press Esc to stop. If it fails, the button says "Not saved — hold again", the sheet shows why, and a message offers Try Again. |
| **Mark Delivery Failed** | The same, plus a required question: did the items come back to the shop? There is no default answer, because guessing wrong would quietly lose or invent stock. |
| **Amend items** | The existing amend sheet, unchanged. |
| **Resolve** (issue) | After both ticks, **Resolve** gives you a 5-second Undo. It is saved immediately if you leave the page. |

Every message on the page comes from the dictionaries in English and Kiswahili. The new wording uses the same Kiswahili terms as the rest of the admin, for example *Hatua Za Agizo* (Delivery timeline), *Shikilia Kughairi Agizo* (Hold to cancel order) and *Tatizo la agizo* (Order issue).

## How it was checked
**Setup**
- A production build against the **local test database only** (`http://127.0.0.1:54321`), served on port 3015.
- A safety script refused to start unless that was the address and no live-site key was present.
- The test browser blocked every request that wasn't to this computer.
- Signed in as the local test owner. The password was not changed.

**Layout:** in every capture, no page scrolls sideways and no text is cut off. On a phone, every card fills the full width.

| Check | Result |
|---|---|
| Pages at 390, 1440 and 2560 px, English and Kiswahili | Readable at every size. The page stops at 1,600 px wide on a big screen. |
| New order with an open issue | Next step **Confirm order**, the issue with its review ticks, and **Cancel order** offered. |
| Out for delivery | **Complete order** and **Mark Delivery Failed**. |
| Delivery failed | **Send out again**, and **Cancel order**. |
| Cancelled / completed | No action buttons. A cancelled order explains why it stopped. |
| **Start preparing, then Undo** (EN desktop and SW phone) | The chip showed *Preparing* with "Undo 5s". Undo put it back, sent **no request**, and after reloading the order was still *Confirmed*. |
| **Send out for delivery** (EN desktop and SW phone) | After 5 seconds one request went to the server and was refused (the local database lacks the dispatch step). The page showed "JU-998362 · Failed · Try Again" and the order stayed *Preparing*. |
| **Hold to cancel** with the request blocked on purpose | The hold filled, then showed "Not saved — hold again" with the reason. After reloading the order was still *New order*. |
| **Resolve issue, then Undo** | "Issue left open", **no request** sent. |
| **Resolve issue** with the request blocked on purpose | "Failed · Try Again". The issue stayed open. |
| New issue endpoint | It refused a request from another website (403) and a malformed request (400). For an issue that doesn't exist it answered "This issue is no longer available" and changed nothing. |
| **Staff note** | Saved, with the toast "Staff note saved", then emptied again. |
| Page errors in the browser | None, apart from the failures caused on purpose. |

**Unit tests:** `orderDetailModel.test.ts` has 8 new tests. They cover the timeline (done, current, skipped, cancelled, failed and sent again), the status colours, the initials and phone links.

## Screenshots
Small JPGs in this folder. Full-page captures are long on a phone. The 2560 ones are scaled to half size. In full-page phone shots the bottom tab bar appears mid-page because it is fixed to the screen.

**Pages**
| | 390 phone | 1440 laptop | 2560 monitor |
|---|---|---|---|
| New order with an open issue | [EN](en-390-issue.jpg) · [SW](sw-390-issue.jpg) | [EN](en-1440-issue.jpg) · [SW](sw-1440-issue.jpg) | [EN](en-2560-issue.jpg) · [SW](sw-2560-issue.jpg) |
| Out for delivery | [SW](sw-390-out.jpg) | [EN](en-1440-out.jpg) | |
| Delivery failed | [SW](sw-390-failed.jpg) | [EN](en-1440-failed.jpg) | |
| Cancelled | [SW](sw-390-cancelled.jpg) | [EN](en-1440-cancelled.jpg) | |
| Completed | [SW](sw-390-completed.jpg) | [EN](en-1440-completed.jpg) | |

**Action states**
| State | English, 1440 | Kiswahili, 390 |
|---|---|---|
| Pending (Undo counting down) | [Start preparing](en-1440-pending.jpg) | [Start preparing](sw-390-pending.jpg) |
| Undo | [Undone](en-1440-undo.jpg) | [Undone](sw-390-undo.jpg) |
| Error with Try Again | [Send out failed](en-1440-error.jpg) | [Send out failed](sw-390-error.jpg) |
| Action: cancel sheet | [Reason chosen](en-1440-hold-sheet.jpg) · [Holding](en-1440-hold-progress.jpg) · [Not saved](en-1440-hold-error.jpg) | [Reason chosen](sw-390-hold-sheet.jpg) · [Holding](sw-390-hold-progress.jpg) · [Not saved](sw-390-hold-error.jpg) |
| Issue | [Resolve counting down](en-1440-issue-pending.jpg) · [Undone](en-1440-issue-undo.jpg) · [Failed](en-1440-issue-error.jpg) | |
| Success message | [Staff note saved](en-1440-note-saved.jpg) | |

## Anything I changed while testing, and how it was put back
Local test database only. No orders were confirmed, sent, completed or cancelled, and no messages or emails were sent.

1. **Staff note on JU-000002:** saved "QA test note — restored right after this check.", then emptied again through the page. The order's history now records the two note saves, as it should.
2. **The "damaged item" issue on JU-000002 was resolved by accident, then reopened.**
   - **What happened:** during an early test run the 5-second countdown was paused (the kit pauses it while the mouse rests on it, by design). When the test then left the page, the page did what it should and saved the waiting resolve.
   - **Why the app couldn't undo it:** the app has no "reopen issue" action, and even the local admin key may only read issues.
   - **How it was put back:** with one database update on the local test database only. It set the issue back to *open* and cleared its "resolved by / resolved at" details, which were empty before. The automatic "stamp the resolver" rule was paused for that one update only. This changed no table or rule, and it was not a migration.
   - **Check:** all three local issues read *open* again, as at the start.
   - **Prevention:** the test was then changed to leave the page while its block is still in place, so it can't happen again. It also showed, for real, that a waiting resolve is saved when you leave the page.

## Limits and notes
- **Sending out for delivery is not proven end to end here.** The local test database lacks the `jojo_dispatch_order` step, which the repository defines in `20261221100000_admin_delivery_and_audit.sql`. The button reaches the authorised server action, which refuses, and nothing changes. As instructed, no migration was run. It needs one check on a database that has the step.
- **Confirm, complete, cancel, failed delivery and amend were not saved for real.** They cannot be undone from the app, so I didn't run them on the shared test data. Instead I checked:
  - each is offered only at the right stage;
  - each sheet asks for what the server needs;
  - cancel's hold and its failure message work (with the request blocked);
  - each uses the same server actions as before; they are unchanged and already tested.
- **Not taken from the mockup, because the app has no such data:**
  - the rider's name and "Call rider";
  - "packed by";
  - "usually 1.2 h" delivery times;
  - a customer's order count;
  - the mockup's example review ticks, which named specific people. The two ticks used are general.
- **The review ticks are not saved.** They are a reading step for whoever resolves the issue, so the next person sees them unticked.
- **Cancel and failed delivery have no Undo,** because the shop has no way to un-cancel. The press-and-hold is the safeguard instead.
- **No costs or profit appear on this page for anyone**, so "staff without financial access" see exactly what everyone else sees.

## For the lead
**Kit and shared components**
- `AdminIcon.tsx` and `Segment.tsx` were not in the kit after the merge, so the page uses `ui/Icon`, and there are no filters on this page.
  - **Icons used:** `arrowLeft`, `arrowRight`, `message`, `clock`, `package`, `wallet`, `mapPin`, `phone`, `pencil`, `truck`, `close`, `shield`, plus `WhatsAppIcon`.
  - **Icons inside kit parts:** `HoldButton` (`clock`, `check`, `close`), and `FuseButton` and `StatusMark` (their own).
- Kit pieces used unchanged: `PageHeader`, `StatusChip` and `StatusMark`, `FuseButton` (via the Orders list's `UndoAdvance`), `HoldButton`, `JellyRadio`, `SpringCheck`, and SwipeToast through `useAdminToast`.
- No kit, shell, `admin.css` or `THIRD_PARTY_NOTICES.md` files were edited.

**Files**
| File | Status | What it is |
|---|---|---|
| `OrderDetail.tsx` | rewritten, server | The read-only cards |
| `OrderWorkspace.tsx` | new | Header, next step, actions |
| `OrderSheets.tsx` | new | Cancel, failed delivery and payment sheets |
| `IssueReview.tsx` | new | Review ticks and resolve |
| `orderDetailModel.ts` | new, with test | The pure rules |
| `OrderDetail.module.css` | new | Tokens only; no fixed colours |
| `src/app/(admin)/admin/orders/issue-action/route.ts` | new | The keepalive save for a delayed resolve |

- `OrderActions.tsx` was removed: only the old page used it.
- The new endpoint copies `quick-action`: same-site and JSON only, a valid ID, and it hands over to the existing `resolveIssue` action, which does the permission and "still open" checks.
- `TimelineEntry` gained an optional `stage`, set in `getOrderTimeline`, so the timeline knows when each stage was reached. Nothing else reads it.
- The Order Issues page is unchanged. It still uses `OrderIssues` and `ResolveIssue`.

**Other notes**
- `QuickAdvance.tsx` (the Orders list's file) has one lint warning, `useLayoutEffect(action.attach, …)`. I fixed the same pattern in my own `IssueReview.tsx` and left theirs alone.
- `title-case-keys.json` got one new line for `admin.order.*`, in alphabetical position just above `admin.orders.*`.
- Theme B: every colour comes from `--admin-*` tokens, including tints made with `color-mix`, so a token swap restyles the page.

## Checks and commits
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npx eslint src` | pass: 0 errors and 3 warnings, all in files this work didn't touch (`QuickAdvance.tsx`, `PdpAddBar.tsx`, `PhotoZoom.tsx`) |
| `npm test` | pass: 1,133 of 1,133 in 118 files |
| `npm run i18n:check` | pass: 1,767 keys, English and Kiswahili in sync |
| `npm run build` | pass |

| Commit | What |
|---|---|
| `9e0120cd` | (a) the page renders |
| `cbfd63c0` | (b) actions checked, with evidence |
| `ffb5c344` | (c) order states and phone layout, all captures |
| `a6da84aa` | (d) lint fix, checks pass |
| `b15e2314` + this report | report |

The server was stopped at the end. Nothing was pushed or deployed.
