# Products and Inventory · admin lists, step 2b

## What changed

Both lists used to send all 213 local test products to the browser when they opened. The [Products](before-products.jpg) and [Inventory](before-inventory.jpg) screenshots show the old first page.

The two lists now start at 25 products. The page size is saved separately for each list on this device. A saved address can override it. The database searches the whole catalogue and sorts the matches before returning a page. Board starts with one page per column and loads more from just the chosen column.

Products keeps the website switch, status counts, brand, category, price sorting and cost controls. Inventory keeps its stock figures and reserved filter. Search on both lists includes the product name, SKU, brand, category, pack size and barcodes. Inventory now includes category in search.

## How the boards group products

| Column | Products |
| --- | --- |
| Active | Active lifecycle with the website switch on. A missing photo can still prevent publication. |
| Hidden | Hidden or draft lifecycle, or an active product with the website switch off. |
| Archived | Archived lifecycle, regardless of the switch. |

The existing Hidden **filter** checks the website switch only. For example, archiving a product switches it off, so it can match this filter and still belong in Archived.

Inventory uses available units at the main location (on hand minus reserved). Zero is **Out of stock**. Positive stock up to and including the product’s own alert level is **Low**. Anything higher is **In stock**. The existing catalogue treats a product without an inventory row as zero.

Owners and managers have catalogue access. Order staff cannot open either list. Product rows include the selling price and, when authorised, a missing-cost flag. No cost amounts or profit figures are returned. Cards open the existing product editor or stock receipt form. There is no dragging.

## Local checks

[Open the screenshot gallery](index.html) to switch between Products and Inventory, List and Board, English and Kiswahili, and 390, 1440 and 2560 pixels. The gallery also includes the old pages and examples of what order staff see. The records are synthetic. The [fixture](fixture.sql) uses 213 products, with 171 local copies of existing product photos. The photos illustrate thumbnail handling and are not intended to identify these test SKUs.

I tested the production build locally with real local Supabase sessions. Playwright signed in through Supabase Auth. The sign-in form was outside the check. No hosted database, push or deployment was involved.

| Check | What happened |
| --- | --- |
| [Database](database.json) | The [test](database.mjs) compared pages against the old browser search and sorting rules. It covered all nine sort choices across the two lists, combined filters, status counts, literal punctuation, barcodes, whitespace, clamping and one-column requests. Owner and Manager were allowed. Order staff, non-staff and anonymous callers were denied. |
| [Screens and network](matrix.json) | 68 combinations passed. Owner had 44 checks across both languages and views. The 24 order-staff checks showed the access message, no products, and HTTP 403 with an empty body from the data endpoints. The core widths were 390, 1440 and 2560. Owner in English also covered 430, 768, 1024, 1920 and 3440. |
| [Products](products.json) and [Inventory](inventory.json) | Each list passed 61 monitored requests. I checked 10, 25, 50 and 100, first, middle and last pages, all six Show more buttons, an empty search, finding the last SKU, a simulated failed request and retry. The lower pager returned keyboard focus to the loaded results. |
| Motion | 32 changes crossfaded over 1,358 sampled frames, including reduced motion. The heading, toolbar and top pager moved 0 pixels. Height changed over multiple frames on normal size and view changes. Reduced motion used a short fade without the height animation. These measurements cover the English Owner sessions at the three core widths. |
| [Back and device preferences](saved-links.json) | Both lists started at 25. The device kept 50 for Products and 10 for Inventory independently. At 390 pixels in Kiswahili, Back restored the selected second column, its extra page and the exact scroll position, 2,825 px in Products and 3,495 px in Inventory. English desktop Back also restored page 3 and the expanded boards exactly. |
| [Actions](actions.json) | Keyboard Next kept the old page on screen during a delayed request. I verified the website switch, Undo, archive and unarchive against the local database. The test product returned to its starting state. Receive stock opened the existing quantity input. I did not submit a receipt. |

**Network detail.** With 10 selected, each Owner page opened with a single records request containing 10 rows for List or 10 per column for Board. The initial HTML contained no fixture SKUs. The browser fetched 1 to 9 thumbnails per initial viewport across the matrix. Each requested photo belonged to a visible row. The images loaded and stayed inside their slots. Show more fetched only the requested column. The [matrix](matrix.mjs) and [interaction checks](interaction.mjs) record the assertions separately from the screenshots.

**Database totals.** Products split into 103 Active, 80 Hidden and 30 Archived. Inventory split into 54 Out of stock, 42 Low and 117 In stock. The new [migration](../../../supabase/migrations/20261222180000_catalogue_pages.sql) adds one function with caller permissions. I ran [rollback.sql](rollback.sql), verified the function was gone, reapplied the migration and read all 213 in the total again.

## Handoff

The application checkpoint is `11525d17` on `granular/jojo-frontend-c4b3e9`. I started at setup `a1f20d4c` and merged setup again through `84922490`. The paired pager was available in Accessibility & Performance commits `487f21cd` and `36dae509` before setup carried it. I merged those commits into this worktree and used the kit’s single Pager wrapper. It adds a lower pager above 10 rows or when a shorter list exceeds the viewport.

- `2cb0a17d` adds the migration, generated function type, local database checks and rollback.
- `a16a6476` adds the two records endpoints, shared catalogue controls, server loader, both list and board views, route tests and an update to the UI-14 fixture. The shared toolbar exports its existing size and view controls for the Products header.
- `bb50086c` limits editor reads to the opened SKU, restores the originating list and defers image loads until their slots enter the viewport.
- `2ac9ea29` and `11525d17` integrate the paired pager, keep filter spacing stable and retry a failed page.

**Code checks.** TypeScript passed with `npm run typecheck`. The full Vitest run passed 1,673 tests in 152 files. ESLint reported 0 errors and 12 existing warnings. `npm run schema:check` and `npm run i18n:check` passed with 2,471 translation keys. The local production build passed using `node docs/qa/ADMIN-LISTS-2-PRODUCTS/app.mjs build`.

**Local test setup.** The helpers require the separate `jojo-al2p-c4b3e9` stack under `tmp/al2p`, loopback API port 62321 and database port 62322. The app used port 3276. The [local helper](local.mjs) checks those bindings and uses the stack’s local keys. This temporary stack is outside Git. On that fixture I ran `node database.mjs`, `node actions.mjs`, `node matrix.mjs`, `node interaction.mjs products`, `node interaction.mjs inventory` and `node saved-links.mjs` with the paths prefixed by this report’s folder from the repository root.

**Next step.** Review the branch and migration together before integration. Filtering and counting still scan the catalogue inside Postgres. The transfer is bounded by the selected page size, and performance on a much larger catalogue remains unmeasured. No release approval is implied.
