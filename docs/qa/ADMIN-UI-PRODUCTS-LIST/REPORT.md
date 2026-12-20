# ADMIN-UI W3: Products list

The redesigned `/admin/products` list is built from the owner-approved mockup ([products.html](../../design/admin-mockups/products.html), [README](../../design/admin-mockups/README.md)). It answers audit fixes 10 and 11.

- **Record layout:** every product uses one record:
  - photo;
  - full name, wrapping and never cut;
  - size chip;
  - right-aligned price;
  - stock with a bar and a low/out chip;
  - website state;
  - Open.
- **Widths:** the page uses the 1,600 px wide tier. At wide-screen width it gains extra columns (Category, On hand · Reserved) instead of stretching rows. On phones each record becomes a card with the same parts.
- **What's kept:** search, filters, sorting, paging, the cost-prices link, the empty, filtered-empty and error states, dashboard deep links and keyboard access.
- **Website switch:** a new SquishSwitch, backed by the **existing** save action, with pending, success + Undo, and failure + Try Again.

Inventory, Media Library and the product editor were not restyled. No database migration was needed. No push or deployment.

Commits: `c5ed8004` (list renders), `5b197bb0` (targets, price flag, spacing), then this report.

## What each width shows

|Width (content)|Layout|Columns|
|---|---|---|
|< 880 px (phones, small tablets)|Card per product|Name block + photo + Open · size chip + price · stock bar + switch|
|880–1,199 px (e.g. 1440 with sidebar open)|Table|Photo, Product, Size, Price, Available, On Website, Open (icon)|
|1,200–1,399 px (e.g. 1440 with sidebar collapsed)|Table|As above, with "Open" written out|
|≥ 1,400 px (e.g. 2560, capped at 1,600)|Table|Adds **Category** and **On hand · Reserved**|

The switch between layouts is a **container query on the page's own width**, so it follows the sidebar state, not just the window. Headers and rows share one grid template, so they line up at every width.

## Screens (production build, local Supabase, signed in as the disposable local Owner)

|Size|English|Kiswahili|
|---|---|---|
|390 × 844 (phone, touch)|[390-en](390-en.jpg) · [Filters open](390-en-filters.jpg)|[390-sw](390-sw.jpg)|
|1440 × 900, sidebar expanded|[1440-en-open](1440-en-open.jpg)|[1440-sw-open](1440-sw-open.jpg)|
|1440 × 900, sidebar collapsed|[1440-en-rail](1440-en-rail.jpg)|[1440-sw-rail](1440-sw-rail.jpg)|
|2560 × 1440, sidebar expanded|[2560-en-open](2560-en-open.jpg)|[2560-sw-open](2560-sw-open.jpg)|
|2560 × 1440, sidebar collapsed|[2560-en-rail](2560-en-rail.jpg)|[2560-sw-rail](2560-sw-rail.jpg)|

Behaviour: [Low stock tab](1440-en-tab-low.jpg) · [Filtered empty](1440-en-empty.jpg) · [Switch saving](1440-en-switch-pending.jpg) · [Saved, with Undo](1440-en-switch-saved.jpg) · [Failed, with Try Again](1440-en-switch-error.jpg).

All 16 JPGs are linked above; the largest is 66 KB.

### Measured in every one of the 10 screens

|Check|Result|
|---|---|
|Console or page errors|0|
|Sideways scroll|none|
|Product names clipped (overflowing their box)|0 of 25 per page|
|Interactive targets under 44 px in the page|0|
|Wide tier width at 2560|1,600 px (Category and On hand · Reserved shown)|
|Category / On hand · Reserved at 390 and 1440|hidden, as designed|
|Working switches for the Owner|25 of 25 on page 1|

## Behaviour checks (1440 EN unless noted)

|Action|Result|
|---|---|
|Search "lemon"|`?q=lemon`, 21 rows, "Showing 1–21 of 21". Clear-search button empties it.|
|Category select|`?category=Housekeeping`, rows narrowed|
|Brand select|12 rows, every one of the chosen brand|
|Sort "Lowest price first"|`?sort=price`, prices ascending|
|"Low stock" tab|`?filter=low-stock`; the tab's count (5) equals the rows shown (5)|
|Dashboard-style link `?filter=missing-image`|Opens with that tab pressed|
|No-match search|Filtered-empty state with Clear filters, which restores all 201|
|Keyboard|Measured Tab order: search → Category → Brand → Sort → each of the 7 status tabs. Each record then has one Open link (stretched over the row) and its switch, both native controls in reading order. A focused Open link opened the editor on Enter (`/admin/products/EP01-A01`).|
|Phone (390): Filters and sorting|`aria-expanded` goes false → true, and the three selects appear (1 visible select before, 4 after)|

### Website switch (real save, then restored)

The list reuses **`saveProductAction`** (`src/lib/admin/actions.ts`), the same server action the product editor's "Show on website" switch calls:
- It re-sends the product's current price, offer price, featured, best seller and lifecycle, with only visibility changed.
- It's guarded by `updated_at`, so a stale page cannot overwrite someone else's change.
- It's interactive only for roles with both `products.editVisibility` and `products.editPricing` (Owner and Manager), because the server action itself requires `products.editPricing`.
- Otherwise, and for a product without a version or with an unrecognised lifecycle, the state is shown read-only as a chip.

Tested on **EP01-A01**, which was Hidden and has no photo, so it cannot reach the storefront even while "shown". Each server call was delayed by 0.9 s so the states could be seen.

|Step|Result|
|---|---|
|Tap|`aria-busy=true` and a spinner in the thumb; focus stays on the switch|
|Saved|Switch on; toast "… is now shown on the website." with **Undo**|
|Undo|Back to Hidden|
|Simulated network failure|Switch stays Hidden; error toast "Could not save the change. Check your connection and try again." with **Try Again**|
|Try Again|Saves|
|**Restore**|My script's final Undo hit an *older* toast's Undo, which left EP01-A01 shown. I switched it back and **confirmed Hidden from a fresh page load**. It ends as it started.|

No other product was changed. The local staff password was not changed.

## Real data only: what the mockup shows but this build does not

|Mockup element|Why not built|
|---|---|
|**Cost · margin column** (2560) and **margin under the price** (1440)|The cost data exists, but an existing test (`catalogue-consumers.test.ts`, "never leaks raw costs to the list") guarantees that only *which* products lack a cost reaches the list, never a cost value. A margin plus the price reveals the cost, so both would break that guarantee. **Owner decision needed:** allow costs in the list for Owner/Manager, or render the cost cell on the server. The "No cost price" tag and tab are built.|
|**Days left at the current pace** ("30+ days", "Not selling yet", "12 sold last month", tick = 7 days)|The list's catalogue has no sales rate. A `days_of_cover` figure exists only in the dashboard's 30-day best-sellers query: it needs `analytics.view` and covers only products that sold. I did not wire a second, heavier query into the list. The bar instead shows **available stock against the product's own low-stock alert** (the tick), and says so in a legend above the list. Possible follow-up.|
|**Adjust stock panel** in the row (ScrubField, JellyRadio, after-saving preview)|Stock adjustment belongs to the Inventory task. "Open" goes to the product editor, which already has Receive and Count stock.|
|**"Receive a delivery"** header button|There is no list-level receive flow (receiving is per product, in the editor). Not added.|
|**"Shows as sold out"** tag|Shown as the stock column's "Out of stock" chip instead (same data).|

Real fields used:
- name, SKU, brand, category and pack size;
- price and offer price (shown as the price, with "Was …" struck through);
- on hand, reserved, available and the low-stock alert;
- website visibility, lifecycle (an "Archived" chip), photo, and the catalogue's own `suspiciousPrice` flag, shown as **"Price not confirmed"** (the editor's wording).

## Kit use, and gaps wrapped locally

- **Used:**
  - `PageHeader` (title, description, the Cost prices action and the toolbar slot);
  - `StatusChip` (No photo, No cost price, Price not confirmed, Low stock, Out of stock, read-only Shown/Hidden, Archived);
  - `SquishSwitch` (with `pending` and `pendingLabel`);
  - `useAdminToast` (rendered by Kit B's SwipeToast);
  - the wide tier (`data-admin-width="wide"`);
  - the existing shared `useAdminList` URL state, `AnimatedList` keyed rows and `Pager`.
- **Not used: `SpringCheck`.** The approved list has no checkboxes (filters are single-choice selects and tabs).
- **Gaps (kit files not edited):**
  - **No shared select or toolbar control.** The search box, the three selects and the status tabs are styled in this page's module from `--kit-*` and `--admin-*` tokens. If Orders and others need the same toolbar, this is a candidate to promote into the kit.
  - **No token for a product-photo tile.** Product photos sit on white. Rather than write a colour, the photo box also carries the existing `admin-product-thumbnail` class, whose `admin.css` rule supplies the white tile. A lighter theme should add a token for it.
  - **`kit/index.ts` exports only four pieces,** so `PageHeader`, `StatusChip` and `SquishSwitch` are imported from their own files.

## Text (EN and Kiswahili)

- **20 new keys, all inside `admin.products`**, in natural Kiswahili alongside English. Existing terms are reused wherever they exist, from `adminToolbar` (sorts, Brand, Status), `adminProduct` (Category, Price, Available, Archived, No photo, Price not confirmed) and `adminCosts` (Cost prices, No cost price).
- **9 visible labels registered in `title-case-keys.json`:** All, On Hand · Reserved, Product, Size, On Website, Hidden, Open, Show, Shown. They go on a new `admin.products` line in alphabetical position: "admin" sorts first, and the keys within the line are alphabetical. `npm run i18n:check` reports EN and SW in sync, and the Title Case test passes in both languages.

## Files

- `src/components/admin/products/ProductsBrowser.tsx`: the list, toolbar, status tabs and switch logic. Same export, so existing mocks still work.
- `src/components/admin/products/ProductRecord.tsx` (new): one record.
- `src/components/admin/products/ProductsList.module.css` (new): the page module, tokens only.
- `src/components/admin/products/productListModel.ts` (new) + `productListModel.test.ts`: the stock level and bar, status tags, the visibility patch and the local-save merge (6 unit tests).
- `src/app/(admin)/admin/products/page.tsx`: wide wrapper. It passes only the cost link flag and the SKUs without a cost.
- `src/components/admin/catalogue-consumers.test.ts`: assertion moved to the new shape. Same guarantees, plus a new check that no cost value appears in the list's props.
- `src/lib/i18n/dictionaries/en.ts`, `sw.ts`, `title-case-keys.json`.

**Not touched:** kit files, `admin.css`, `AdminShell.tsx`, `BranchedMenu.tsx`, `THIRD_PARTY_NOTICES.md`, the shared `AdminToolbar` (still used by other lists), the editor, Inventory and Media. For the `admin.css` owner: the old `.admin-product-row*` and `.admin-product-status` rules are now unused by Products.

## Checks

|Command|Result|
|---|---|
|`npx tsc --noEmit`|pass|
|`npx eslint src --quiet`|pass|
|`npm run i18n:check`|pass: 1,681 keys, EN and SW in sync|
|`npm test`|pass: 1,099 tests in 115 files|
|`npm run build`|pass|

- **Environment:** production builds served with `next start -p 3017`, against local Supabase only. `. ./scripts/dev/Use-LocalSupabase.ps1` reported `http://127.0.0.1:54321`.
- **Sign-in:** the disposable local Owner (`seed-local-staff.mjs` found it existing; nothing was reset).
- **Cleanup:** my server was stopped by PID and the scratch folder was deleted.
- **Not tested:** a physical handset and other browser engines.
