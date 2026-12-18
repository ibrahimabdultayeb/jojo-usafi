# D2 · Admin Overview

Verified on 18 December 2026 against code commit `65f244d6b208d93cacfb3e69cb0a22e4e9e20f4f` in the dedicated worktree. The setup branch merged at `4f4ec099f44c841b4dc6e74fbfcfc31a8216135c`.

## What changed

The Overview opens with orders waiting for action. “To confirm” combines new orders and those awaiting confirmation. Changing the reporting period leaves that queue current. The default comparison covers the last seven Dar es Salaam calendar days and the preceding seven. Dates and the comparison switch persist in the URL.

Owners and Managers see collected revenue, delivery fees, covered gross profit and margin, order count and average order. Order staff see counts only. The profit card links to Products at zero cost coverage. The partial-coverage screenshot shows 53.26% of sales covered.

- `src/app/(admin)/admin/page.tsx`, `loading.tsx`, `AdminOverview.tsx`, `AdminShell.tsx` and `src/components/admin/overview/` provide the page, loading states, date controls, responsive grid, chips, cards and future band slots.
- `ActivityRibbon.tsx` adapts the existing React Bits port for daily points, including negative profit and missing costs. The English and Kiswahili dictionaries hold the Overview copy.
- `src/lib/admin/dashboard*.ts` handles ranges, comparisons, roles and data. D1 provides daily sales and placements. The average-order ribbon needs completions, so a separate signed-in, paginated read counts completion timestamps per local day for financial roles.
- `OrdersBrowser.tsx`, `orders.ts` and `model.ts` support the combined stage, unpaid deliveries and date filters by placement, payment or completion. Updated the catalogue consumer tests and added Overview regression tests.

## Local screenshots

| State | Desktop | Phone |
| --- | --- | --- |
| Owner | [1440 px](owner-1440.jpg) | [390 px](owner-390.jpg) |
| Order staff | [1440 px](order-staff-1440.jpg) | [390 px](order-staff-390.jpg) |
| Owner, empty period | [1440 px](empty-1440.jpg) | [390 px](empty-390.jpg) |

All six JPEGs are under 200 KB. The empty range is 1–7 January 2019. The current queue remains visible. The local Docker stack retained its existing fixtures. D2 added 82 synthetic orders with matching lines, four sample costs and test staff logins there only. These amounts are test data.

## Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit`, `npx eslint src` | Passed |
| `npm test --silent` | 816 tests passed in 73 files |
| `npm run i18n:check` | Passed for 443 keys |
| `npm run build` | Passed with loopback Supabase configuration, 252 pages generated |
| `git diff --check` | Passed |

Playwright signed in through the local sign-in form as Owner and Order staff on the production build. Both roles passed English and Kiswahili checks at 390, 430, 768, 1024, 1280, 1440, 1920 and 3440 CSS pixels. Checks covered card counts, grid columns, visible ribbons, phone scrolling, page overflow and money visibility. The collapsed sidebar was also checked at 1440.

Keyboard and browser assertions covered all presets, the comparison switch, invalid and valid custom ranges, Escape, reload, Kiswahili phone controls, ribbon arrow keys, reduced motion and first-load ribbon animation. After correcting a same-date navigation stall, eight repeated preset-to-custom and comparison sequences passed across desktop and phone.

All ten Owner links returned matching local order counts. The six action filters returned 47, 4, 3, 10, 6 and 10 orders respectively. The KPI links returned 55 paid, 54 completed, 123 placed and 54 completed orders.

Local server-side fault simulation verified the slow summary skeleton and retry. A failed completion read left three charts intact. A failed daily series left summary totals intact. A failed summary showed retry in the action strip and cards while all four charts remained. The normal view returned on retry.

## Limits and next step

- D1 can identify only unpaid orders already out for delivery. Checkout has no scheduled delivery date. Collection follows that definition.
- Manager access was covered by unit tests. Browser sign-in covered the two requested roles. No hosted database, shared QA suite, live Sheet or deployment was used.
- Installation reported 17 dependency findings, including three critical. The build skipped Product structured data for an existing local invalid-price fixture. No dependencies or business prices were changed.
- D3 can supply the trend and pipeline through `DashboardBands`. D4 has slots for the remaining bands. Release review remains separate.
