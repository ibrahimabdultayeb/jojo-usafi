# Admin Overview review

The rebuilt page is at `/admin`. These pictures show real sign-ins to the local app using demo accounts. The customer names are masked. No production or hosted database was used.

## What changed

- **Right now** puts confirmations and failed deliveries first. Six owner cards show a count or amount with context. Staff without financial access see five. Collection uses the shared TZS label on the same baseline as the amount.
- **At a glance** has five cards and four supporting figures for the owner. Order staff see completed orders and units sold, with orders placed and the tracking status below. Missing website coverage stays unknown. An average is left blank on days without completions.
- **Daily trend** sits beside the pipeline on wide screens. Each date has two bars when Compare is on. The old curved line is gone. The small graphs join real readings with straight segments and leave gaps where readings are missing.
- **Trim Range** sits under the greeting. The shared preset control, both handles, the move grip and Compare update the page. The first selected day was 20 December, the last complete day in Tanzania. Its actual revenue was TZS 0. The partial 21 December was still available.
- **Best sellers and Stock watch** use the shared animated list. Expanding a seller draws its daily units chart from the data already loaded. Order and customer links have larger hit areas, including on phones.

### Data and permissions

The existing daily request includes the surrounding calendar for the range band. The selected dates are separated out before drawing the trend and the small graphs. The existing delivery read also brings back waiting and failed orders, stage times and customer IDs. Only active delivery rows reach the delivery table. Daily completions come from the existing grouped sales read. No new database query was added. Wider reads may need more pages when there are many orders.

The code keeps access checks, independent loading and retry states, and links to the underlying orders. The shared currency formatter, animated list and AdminIcon were reused. No local copies were added.

## What we checked

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| ESLint on `src` | Passed with three warnings outside the Overview |
| Automated tests | 1,179 passed across 126 files |
| English and Kiswahili | All 1,825 keys matched |
| Production build | Passed with the local database |

The existing warnings are in `QuickAdvance.tsx`, `PdpAddBar.tsx` and `PhotoZoom.tsx`.

## Screenshots

Each link opens the whole page. Widths are in CSS pixels. The browser was tall enough to fit the page so the fixed phone navigation stays at the bottom of each picture.

| Account and language | Phone | Desktop | Wide desktop |
| --- | --- | --- | --- |
| Owner · English | [390](owner-en-390.jpg) | [1440](owner-en-1440.jpg) | [2560](owner-en-2560.jpg) |
| Owner · Kiswahili | [390](owner-sw-390.jpg) | [1440](owner-sw-1440.jpg) | [2560](owner-sw-2560.jpg) |
| Order staff · English | [390](order_staff-en-390.jpg) | [1440](order_staff-en-1440.jpg) | [2560](order_staff-en-2560.jpg) |
| Order staff · Kiswahili | [390](order_staff-sw-390.jpg) | [1440](order_staff-sw-1440.jpg) | [2560](order_staff-sw-2560.jpg) |

### Alignment at double size

| Section | Kiswahili at 390 | English at 1440 |
| --- | --- | --- |
| Right now | [Phone](zoom-now-390.jpg) | [Desktop](zoom-now-1440.jpg) |
| At a glance | [Phone](zoom-performance-390.jpg) | [Desktop](zoom-performance-1440.jpg) |

Chromium measured 912 links, buttons and disclosure controls in all 12 views. Each visible target was at least 44 by 44 pixels. The measured KPI rows were aligned without overlaps. The page had no horizontal overflow. On narrow screens the preset control scrolls sideways. The two languages kept the same information and the order staff view contained no money amounts.

At 390 pixels the expanded lists also passed with 140 controls, including 42 delivery links. Opening an order number and a customer name led to the corresponding pages. The Today view also passed size and overflow checks at 430, 768, 1024, 1920 and 3440 pixels.

In all 12 charts, the centres of all seven bar pairs and the available date labels were within 0.001 pixels of the expected day positions. For owner revenue, the browser also checked every nonzero point against its bar, 30 checks in total, after projecting the mini onto the same width and height. Automated tests cover every point in 1, 7, 30 and 61 day periods, including zeros, negative values and gaps.

### Motion and interaction

Read each strip from top to bottom. The first and last frames show the starting and ending views. The middle two show the change. For Compare and the daily bar count, the browser clock was stepped forward to capture the fast middle frames.

- [Moving the selected date](motion-day.jpg)
- [Switching from revenue to gross profit](motion-metric.jpg)
- [Turning off comparison](motion-compare.jpg)
- [Changing the range band from 7 to 30 days](motion-range.jpg)
- [Changing the number of days in the daily chart](motion-bars.jpg)

Home moved the daily chart and all three visible mini charts to the first day. Dragging the start handle shortened the range from 30 to 27 days. The right arrow then shortened it to 26. Returning to the seven-day preset reset the selection to the last complete day. With reduced motion, the selected day changed immediately and the position and height checks stayed the same after 450 milliseconds. A period before tracking began showed dashes for both website figures.

Separately, the isolated chart tests in Chromium 153 passed in both languages at seven widths. They checked touch dragging, cancelled and superseded edits, keyboard and mouse controls, meter values, missing readings, failure states and the orders-only view. Reduced motion keeps a short fade while skipping chart movement. Those tests used fixtures. The full-page pictures and navigation checks used the signed-in local app.

## Files and checkpoints

| Work | Main files | Commit |
| --- | --- | --- |
| Right now | AdminOverview, DashboardCard, dashboard loader and language files | `299fc4a0` |
| At a glance | KpiCard, InfoRow, ChartDay, mini graphs and geometry tests | `565847cf` |
| Trend, range and pipeline | Admin page, RangeBand, TrendPanel, Insights and DailyBars | `9104938b` |
| Lists and delivery links | Operations, SellerList and delivery styling | `4e38c83a` |

The verification changes cover shared day selection, missing averages, range tests, phone alignment, expanded links and the evidence in this folder.

## Limits and handoff

These checks used Chromium at simulated widths and local Supabase test accounts. They do not establish behaviour on physical phones or on the hosted service. The preview server was stopped. No shared account reset, deployment or push was performed.

For design review, start with the [English desktop view](owner-en-1440.jpg) and the [Kiswahili phone view](owner-sw-390.jpg). The local demo order warning is intentional.
