# UX-01 — Orders, Products & Inventory acceptance specification

Task UX-01 (audit U4) · base `dd96ea9` · 2026-12-09 · Design Critic.
Binding source: `brain/DESIGN.md`. This spec does not redesign anything. It turns
the existing dark navy/blue workspace into conditions a reviewer can check.

## How to read this spec

- Each item is an **observable condition**: *at which width/state → what must be true*.
  None of them is a rating. An item passes or fails.
- **Widths** are CSS px viewport widths with no zoom: 390, 430, 768, 1024, 1440,
  1920 and 3440. "Desktop" means ≥ 820 (the sidebar is visible from 820,
  `admin.css:306`). "Phone" means 390 and 430.
- **Sidebar** is checked in both states: expanded (`--sidebar-width: 312px`) and
  collapsed (`88px`) (`admin.css:23,72`).
- **Evidence tag** on each section: `[source]` means derived from code. No
  authenticated admin screen was captured, because no development staff account was
  available. Every admin item therefore still needs a capture or assertion
  during the UI-01 review. Storefront and sign-in evidence is in `baseline/`.
- An item ID (e.g. `O-3`) is what the UI-01 review will cite.
- Out of scope here: transaction safety, RLS and the stock-arithmetic correctness
  of UI-01/U3. A visual pass cannot certify them.

## 1. Shared workspace frame `[source]`

Files: `src/components/admin/AdminShell.tsx`, `src/app/(admin)/admin/admin.css:23-120,306-325`.

| ID | Width / state | Must be true |
|---|---|---|
| F-1 | ≥ 820, expanded | Sidebar outer width = 312 px ± 1. Every nav label is shown on one line or wraps without `…`. |
| F-2 | ≥ 820, expanded | The staff member's full name is readable. A 32-character name (fixture `Mwanaisha Abdallah Kassim-Mwinyi`) is either fully visible (wrapping allowed) or fully exposed as visible text in the profile row. An ellipsis alone fails. Today `.admin-staff strong` truncates (`admin.css:66`; see `defects.md` DEF-7). |
| F-3 | ≥ 820, collapsed | Sidebar = 88 px ± 1. Each rail icon is a ≥ 44×44 target with an accessible name equal to the expanded label. The new-orders count badge stays inside the rail and does not overlap the next icon. |
| F-4 | ≥ 820, toggle | Toggling shows width as the only animated property (≤ 300 ms). After the toggle the main content left edge moves by exactly 224 px and no row reflows mid-animation into a horizontal scrollbar. Reload keeps the chosen state with no expanded flash (cookie `jojo_admin_sidebar_collapsed`). |
| F-5 | ≥ 820 | Icons and labels in nav rows share a vertical centre (±1 px). The icon is 20 px; the icon-to-label gap is the same on every row. |
| F-6 | < 820 | No sidebar. A sticky top bar (≥ 66 px) and a bottom nav (≥ 68 px tall items) are shown. The bottom nav never covers the last row's action: the last interactive element on a scrolled-to-end page is fully above the bottom nav. |
| F-7 | 3440 | Content column ≤ 1760 px wide (`admin.css:81`), centred in the area right of the sidebar (left gap = right gap ± scrollbar width). The navy background fills the whole viewport, with no light band at either edge. |
| F-8 | all | Breadcrumb/title, page header and the first control row share one left edge (±1 px). |
| F-9 | all | No horizontal document overflow: `scrollWidth ≤ clientWidth`. |
## 2. Page states `[source]`

Files: `src/components/admin/AdminState.tsx`, `src/components/admin/ui.tsx:348`,
`src/app/(admin)/admin/{loading,error,not-found}.tsx`, `admin.css:416-469`.

**Loaders**

| ID | Width / state | Must be true |
|---|---|---|
| S-1 | Signed-out route loading (`/admin/sign-in` boot) | The loader has no card or border around it. The loader group's centre (lattice + label, `.admin-loading-center`) equals the viewport centre (±4 px in both axes). The viewport excludes the reserved scrollbar strip on the right. |
| S-2 | Workspace route loading, ≥ 820, expanded and collapsed | The loader has no card. The centre of its group (lattice + label) is measured. The workspace excludes the reserved scrollbar strip. Its centre x = the centre of the area right of the sidebar (±4 px). Its centre y = the centre of the area below the 68 px desktop header (±4 px). The centre is **not** relative to any card or page body. |
| S-3 | Workspace route loading, < 820 | Centre = the centre of the area between the 66 px top bar and the 68 px bottom nav (±4 px). |
| S-4 | Pending link navigation | Exactly one loader is visible. The old page stays visible underneath, dimmed and `inert`. The sidebar stays clickable. No second spinner appears inside the clicked link. |
| S-5 | Still loading after 12 s | The text "This is taking longer than usual." and a **Reload page** button (≥ 44 px tall) appear below the loader without moving the loader. |
| S-6 | Busy button (any `Button`/`PrimaryAction`) | Width and height are identical (±0.5 px) before, during and after busy. The spinner centre = the button centre (±1 px). The accessible name is unchanged and the label stays in the DOM. `disabled` + `aria-busy=true` are set, so a second click submits nothing. The spinner disappears as soon as the request resolves, with no minimum display time. |

**Result states.** Each must use its own wording and icon. Two states must never
be distinguishable only by body text.

| ID | State | Trigger for review | Must be true |
|---|---|---|---|
| S-7 | First-use empty | Zero rows exist | Icon and title name the object (e.g. Orders: `bag`, "Your first order starts here"). The card spans the full content width. Its top is 12–24 px below the result count / last control row. Its bottom sits 24–40 px above the viewport bottom (desktop) or above the bottom nav (phone); on a tall viewport it is not a small box. A useful action is shown (e.g. View store). |
| S-8 | Filtered empty | Rows exist, filters hide all | Icon `search`. The title says no match. The body says the other rows still exist. A **Clear filters** button is shown, and clicking it restores the full list and moves focus to the first row or the search box. The fill rules from S-7 apply. |
| S-9 | Unavailable (read failed) | Read error | Error tone (`data-tone=error`). The body is announced via `role=alert`. A **Try again** action re-runs the read. The page shows no zero counts, empty lists or "0 available" anywhere (U3). |
| S-10 | Forbidden | Signed-in role without the capability | A complete state card (not a header with an empty body; today Inventory/Media do that, U2). It names the restriction and offers a working route back (e.g. Overview). The heading level is consistent with the page. |
| S-11 | Missing | Unknown order ID / SKU | The admin not-found card ("Order not found" / "Product not found") has a back link to the list. It is not the storefront 404 and not the error card. |
| S-12 | All of S-7–S-11, at 390 → 3440 | The card's content block is ≤ 470 px wide (`admin.css:426`) and centred in the card. At ≤ 479 container width, action buttons are full width. Body copy is ≥ 16 px (14 px for the compact variant). |
## 3. Orders list `/admin/orders` `[source]`

Files: `src/app/(admin)/admin/orders/page.tsx`, `src/components/admin/orders/OrdersBrowser.tsx`,
`admin.css:193-243,294-329`.

**Layout switch.** The table is shown when its container is wider than 1200 px; at
1200 px or below it switches to cards (`admin.css:298`). Expected widths, calculated
from CSS and not captured: **1440 expanded → 2-column cards; 1440 collapsed →
table; 1920 / 3440 → table; 1024 collapsed → 2-column cards; 1024 expanded, 768 and phones → 1-column cards (container ≤ 760).**
The review records which layout appears at each width and sidebar state.

| ID | Width / state | Must be true |
|---|---|---|
| O-1 | Table | Column order: Order/placed · Customer · Delivery zone · Total/payment · Status · Next step. Every cell in a row is vertically centred (`vertical-align: middle`, ±2 px). Header text ≥ 14 px; body ≥ 16 px. |
| O-2 | Table and cards, long data | Fixture: customer `Mwanaisha Abdallah Kassim-Mwinyi wa Bagamoyo` (44 chars), phone `+255 712 345 678`, zone `Mbezi Beach / Kawe / Mikocheni B`, total `TSh 1,234,500`. All four are fully visible: wrapping is allowed, `…`, clipping or overlap are not. The phone number stays on one line (no break inside the number). |
| O-3 | Table and cards | The order number is a link ≥ 44 px tall. The placed time is directly beneath it, in muted 14 px. |
| O-4 | Table, ≥ 1201 container | The **next-action button** (e.g. "Confirm order", fallback "View order") is ≥ 48 px tall and fills its column. Its label is never truncated (wrapping to 2 lines is allowed; a long Kiswahili label like `Thibitisha agizo na mteja` fits in 2 lines). The accessible name = label + order number. |
| O-5 | Cards, < 480 container | The next-action button is full card width and ≥ 48 px tall. The total sits above it at ≥ 18 px. The badge and order number never overlap; the badge wraps under the number if needed. |
| O-6 | Status badge | Text ≥ 14 px with 6/10 px padding. Each stage has its own tone. Exceptions (cancelled, delivery failed) use the `bad` tone. Badge text has ≥ 4.5:1 contrast on its fill. |
| O-7 | Filters, all widths | Status tabs show counts, and the active tab is shown by more than colour alone (underline or fill). Search, Zone and Sort controls are ≥ 48 px tall and wrap to new rows without horizontal scroll. **Clear filters** appears only when a filter is active. The result count "N of M orders" sits 12 px below the controls. |
| O-8 | Filter change | The list replaces within ≤ 250 ms using a fade/slide (`AnimatedList`). The page does not jump: the scroll position and the control row stay put (±2 px). With reduced motion, no translate is applied. |
| O-9 | Long history, ≥ 500 orders | Scroll, filter and sort stay responsive. A filter change paints in under 200 ms on a mid-range laptop (to be measured by AP-03). Every row stays readable; no virtualisation artefacts (blank rows) while scrolling. *Measurement belongs to AP-03; Design checks only that no row loses information.* |
| O-10 | First-use / filtered / failed | S-7 / S-8 / S-9 respectively. A failed orders read must not render "0 orders" in the subtitle (`orders/page.tsx:17`). |

## 4. Order detail `/admin/orders/[id]` `[source]`

Files: `src/components/admin/orders/OrderDetail.tsx`, `OrderActions.tsx`, `AmendSheet.tsx`, `admin.css:244-292`.

| ID | Width / state | Must be true |
|---|---|---|
| D-1 | all | Hierarchy, top to bottom: order number + status → progress steps → **Next step** card with one primary action (≥ 56 px tall) → items + totals → customer → activity. Below 1100 container these form one column in that order; above it, two columns (main 1.65 : side 1). |
| D-2 | Line items, missing photo | A product without a photo shows the 56×68 placeholder with an icon, the same size as a photo. Text columns do not shift between rows with and without photos. |
| D-3 | Line items, long names | A 70-character product name with pack size wraps fully. The amount column stays right-aligned and never overlaps the name. |
| D-4 | Customer | Name, phone, zone and address are fully visible. Call/WhatsApp actions are each ≥ 48 px tall and share one row when ≥ 320 px fit. |
| D-5 | Activity, 60+ entries | Every entry shows its label, actor and exact time. Entries do not all animate in one after another for more than 300 ms in total: a long history must not take seconds to reveal. |
| D-6 | Amend sheet | Product names in the picker are fully readable (today `AmendSheet.tsx:218` uses `truncate`, see DEF-8). The sheet is a bottom sheet below 640 px and a centred 520 px dialog above. Focus is trapped; Escape closes unless busy; focus returns to the opener. |
| D-7 | Action failure | The input is preserved, an inline notice appears in the sheet, focus returns to the submit button, and Retry is possible. |
| D-8 | Action success | A toast is anchored 24 px above the viewport bottom (84 px on phones, above the bottom nav). It is dismissible and does not move the page. |
## 5. Products `/admin/products` `[source]`

Files: `src/app/(admin)/admin/products/page.tsx`, `src/components/admin/products/ProductsBrowser.tsx`,
`ProductPhoto.tsx`, `admin.css:402-410`.

| ID | Width / state | Must be true |
|---|---|---|
| P-1 | > 640 container | Each row is a 3-column grid: 56 px photo · identity · price/stock (right-aligned). Every row is ≥ 56 px tall and the whole row is one link with a visible focus ring. |
| P-2 | ≤ 640 container | Price and "N available" move under the identity in the same left column as the name, not right-aligned in a squeezed column. |
| P-3 | Long data | The name (70 chars), brand · pack size · SKU and the badges all wrap fully. Nothing is truncated. The price never overlaps the name. |
| P-4 | Missing photo | The thumbnail keeps its 56×56 box with a centred `package` icon. A **Missing image** badge (warn tone) is shown. |
| P-5 | Stock context | Every row shows "N available" in tabular figures. 0 available uses the bad colour plus the **Out of stock** badge, so colour is not the only signal. Low stock shows the **Low stock** badge. |
| P-6 | Dark workspace contrast | Rows and text use workspace tokens. Any remaining light-theme utilities (`text-slate-900`, `hover:bg-slate-50`, `ring-slate-200` in `ProductsBrowser.tsx:133-176`) must render ≥ 4.5:1 text contrast on the navy surface. On hover, no row may flash a white/near-white background. **Verify in capture**; source alone cannot prove how `admin.css` overrides these. |
| P-7 | Search + filter tabs | Search ≥ 48 px tall and full width. Tabs show counts. Filtered empty → S-8, with the Clear action resetting both term and tab. |
| P-8 | Signed-out / partial catalogue | The subtitle "Showing only products that are already public…" is never shown to a signed-in staff member whose read failed. A failed staff read → S-9 (U3). |

## 6. Inventory `/admin/inventory` `[source]`

Files: `src/app/(admin)/admin/inventory/page.tsx`, `src/components/admin/CatalogueWorkspace.tsx`, `admin.css:355-391,404-410`.

| ID | Width / state | Must be true |
|---|---|---|
| I-1 | Grid | Cards use `auto-fill, minmax(320px, 1fr)`. Expected columns, calculated from CSS with a 15 px scrollbar gutter: 390/430 → 1; 768 → 2; 1024 expanded → 1 (≈ 646 px content), collapsed → 2; 1440 expanded → 3; 1920 expanded → 4; 3440 (content capped at 1760) → 5. The review records the actual counts. All cards in a row have equal height. |
| I-2 | Photo | Every card shows the product photo in a 112×130 white tile (84×108 at ≤ 360 container), contained and never cropped. With no photo, a navy tile of the same size shows the `image` icon + "Photo needed". The text column starts at the same x on every card. |
| I-3 | Stock context | Three columns: **On hand · Reserved · Available**. Numbers ≥ 23 px, tabular, separated by rules. Available is green / amber / pink for healthy / low / out, **and** the top badge says In stock / Low stock / Out of stock. The footer reads "Low stock at N units". |
| I-4 | Long data | Name (70 chars), SKU and barcode wrap fully. The brand eyebrow and the badge share a row and wrap rather than overlap. A long Kiswahili category name wraps. |
| I-5 | Actions | **Manage stock** is ≥ 48 px tall. The photo and name links go to the same product and have distinct accessible names. |
| I-6 | Filters | Tabs All/Low/Out/Reserved show counts. Search, Brand and Sort are ≥ 48 px. "N of M products" and "Stock quantities in units" sit on one line ≥ 768 and wrap below it. |
| I-7 | States | First-use empty uses a different icon from filtered-empty (today both use `search`, `CatalogueWorkspace.tsx:46`; see DEF-9). Forbidden → S-10 (today a heading with `null` body, `inventory/page.tsx:8`). Failed identity read → S-9, never fallback quantities. |

## 7. Motion, focus and scrollbars `[source]`

| ID | Must be true |
|---|---|
| M-1 | Drawers/sheets enter in ≤ 250 ms and leave in ≤ 200 ms. A sample taken 100 ms after closing shows a mid-transition transform or opacity, not an instant disappearance. |
| M-2 | GlideSelect dropdowns open and close with a ≤ 200 ms transition, close on Escape and outside click, and return focus to the trigger. |
| M-3 | `prefers-reduced-motion: reduce` turns off translates/scales in `AnimatedList`, the sheets, the loader orbit and sidebar width easing. Final layouts are identical to the motion version. |
| M-4 | Focus rings are visible (≥ 2 px, ≥ 3:1 against the navy) on every link, tab, select trigger, row link and button. |
| M-5 | Opening and closing a sheet, the mobile nav or a dropdown does not move the content's left edge (±0 px). The overlay covers the full viewport including the reserved scrollbar gutter. |
| M-6 | Short and long pages (an empty Orders state vs 200 rows) put the content's left edge at the same x (±0 px) (`scrollbar-gutter: stable`, `globals.css:49`). |

## 8. Test data the reviewer needs

The UI-01 review needs **either** a development staff account (one Owner and one
role without `products.view`) **or** an isolated fixture that renders these
components with clearly labelled synthetic data, never shared-database writes.
Minimum fixture set:

- Orders: 0; 3 (one per tone); 500 (history scaling); one with each long field in O-2; Kiswahili labels.
- Order detail: 1 line item and 25 line items; one item without a photo; 60 activity entries.
- Products/Inventory: 0; 1 healthy, 1 low, 1 out, 1 reserved-only; 1 with no photo; 1 with a 70-character name; 1 with a long Kiswahili category.
- States: read failure, forbidden role, unknown ID/SKU.
- Both sidebar states at 1024, 1440, 1920 and 3440; phone at 390 and 430.

## Changelog

- **2026-12-09 (UX-01b, UI-01 review).** S-1/S-2 wording clarified: the measured
  centre is the loader *group* (lattice + label), and the workspace/viewport excludes
  the reserved scrollbar strip. Why: `brain/DESIGN.md` asks for the *loader* to be centred,
  and the label is part of that loader. Effect: UI-01's lattice alone sits 21.5 px
  above centre, so it would have failed the old literal wording; its group is exactly
  centred. No other item changed. See `review-ui-01.md`.
