# Admin lists: pages, page size and List / Board views

Owner request, 22 Dec 2026: "Instead of massive long lists, a filter system that lets you choose how many records to see
on a page, different views (list or kanban), and a page system so you don't need to load all records at once."

## What you get

Every long list in the admin gets the same small bar of controls, next to the search and filters it already has:

- **Show 10 / 25 / 50 / 100 per page.** 25 is the default. Your choice is remembered per list on each device.
- **List or Board.** List is today's rows. Board groups the same records into columns by stage (for example
  New, Confirmed, Preparing, Out for delivery, Completed for orders), each column with its own count.
  The switch uses the same sliding segment control as the other admin filters.
- **Pages.** "Showing 26-50 of 201" with Previous / Next and page numbers. Only the page you are looking at
  is loaded, so long lists open fast even when the shop has thousands of records.
- **Board columns load in pages too.** Each column shows its first records and a "Show more" button with
  how many are left, so a column with 600 completed orders does not load all 600.
- **Everything lives in the address** (page, page size, view, search, filters, sort), so refresh, Back and a shared
  link open exactly the same view, and the page stays where you were when you come back from a record.
- Search, filters and sorting keep working across ALL records, not only the page on screen.

## Which lists get what

Board view only where the records move through stages; a board of things without stages is just a messier list.

| List | Pages + page size | Board columns |
|---|---|---|
| Orders | Yes | New, Confirmed, Preparing, Out for delivery, Completed, Cancelled / failed |
| Order Issues | Yes | By issue state (open, being handled, resolved) |
| Reorder list | Yes | Out of stock, Order now (order-by date reached), Order soon, Stocked |
| Inventory | Yes | Out of stock, Low, In stock |
| Products | Yes | Active, Hidden, Archived |
| Customers | Yes | Owners and managers: New, Returning, Due to reorder, Gone quiet. Order staff: list only |
| Customers due to reorder | Yes | Due now, Due soon, Later |
| Activity Log | Yes | No board (a log has no stages) |
| Short lists (staff, delivery zones, settings) | No: they stay on one page | No |

## How it is built

- One shared kit extends the existing toolbar (src/components/admin/toolbar/): page-size dropdown, List / Board
  segment, pager, and a Board component with paged columns. Every list uses the same kit, so they all look and
  behave alike.
- Today each list loads all its rows and filters them in the browser. Each list's loader changes to ask the
  database for one page at a time, with the search, filters and sort applied in the database, plus the total
  count (and per-column counts for Board). Lists that come from database functions (Reorder list, Customers due
  to reorder) get paged versions of those functions in new migrations; nothing old is edited.
- Permissions do not change: order staff still never see money, and every page is checked as Owner and order staff.
- Design rules still apply: nothing jumps when you change page, page size or view (the controls stay put, the rows
  crossfade), reduced motion is respected, phones get one board column per screen width with swipe, and
  numbers line up.

## Order of work

1. **Kit + Reorder list** (the list in the owner's screenshot): build the shared controls and paging, and the
   Reorder list's paged forecast and Board. This sets the pattern.
2. Then three in parallel, once step 1 is merged: **Orders + Order Issues**, **Products + Inventory**,
   **Customers + Customers due to reorder + Activity Log**.
3. Each step goes live as soon as it is checked (same 5 checks, live migrations through the release script).

## Decisions I made (say if you want them different)

- **Board cards don't drag between columns (yet).** Moving an order card to another column would change the order's
  status, which can deduct stock and message the customer, so a stray drag would do real damage. Instead each
  card keeps its normal next-step button (for example "Confirm"). Dragging can be added later if you want it.
- **25 per page by default**, with 10 / 25 / 50 / 100 to choose from.
- **Pages with numbers, not endless scrolling.** You asked for a page system, and numbered pages keep your place
  when you come back.
- **No board for the Activity Log or short lists.** They have no stages.
