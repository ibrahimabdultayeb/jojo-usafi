# Admin layout stability

**All 912 checks passed across 50,987 samples.** The largest change was 0.078125 px in the Products status strip. Orders reached 0.03125 px. The dashboard, weekly heading, order action area and Journey controls stayed fixed.

The acceptance limit is **0.5 CSS px** on any edge or dimension of the surrounding controls, including intermediate frames. The table gives the largest observed movement or size change for each issue. A disclosure's intended height change is reported separately from movement of its neighbours.

## Measurements

| Place | What jumped | Before | Fix or existing protection | After |
| --- | --- | ---: | --- | ---: |
| Sidebar groups | Header, Overview, group arrow centre, avatar and page title | 0 | Kept the existing vertical group animation | < 0.001 |
| Page entry and fonts | Headings and controls slid in, then late fonts changed their widths | 8 vertical, up to 50.89 width | Fade in place and use optional display for both preloaded local fonts | 0 |
| Overview loading | The briefing, range, Right now and week panels moved as preceding data arrived | 157 | Start reads in parallel and reveal dependent sections in order | 0 |
| KPI loading | Card grid and information row moved during staggered responses | 226.78 grid, 414.89 information | Render weekly results and dynamic cards together, keeping the card covers inside their final boxes | 0 |
| Morning briefing on phone | Show more appeared in a single step | 47–126 height | Keep the button above the extra rows and interpolate their height | 0 outside expansion |
| Range presets | KPI grid and information row changed height or position | 109.73 | Reserve room for verdicts, charts, previous figures and tracking notes | 0 |
| Custom and drag | Surrounding cards | 0 | Keep the preview inside the existing range control | 0 |
| Compare | Performance heading and cards rewrapped | 152 | Reserve translated heading and comparison lines | 0 |
| Right now | Queue cards during initial loading and subsequent updates | 157 during loading | Keep context lines and numeric slots in the same grid | 0 |
| Progress measures | More arrow moved sideways and the list snapped open | 1.83 arrow, 1,033–2,853 height | Stack both labels in one cell and animate the detail body | < 0.001 outside expansion |
| Progress row | Detail body snapped open and closed | 154–184 height | Interpolate the vertical disclosure while keeping the summary still | < 0.001 outside expansion |
| Week navigation and What changed | Explanations rewrapped above the next heading. Visible rows shrank again | 72 heading, 488.88 row width | Reserve lines in Kiswahili and leave mounted rows at full size | 0 |
| Orders filters and sort | Stage strip moved down when a chip appeared | 54 | Reserve one horizontally scrollable row for chips | 0 |
| Orders search and empty results | Input and pill widths changed | 32 input, 31.91 strip | Reserve the erase inset and count widths | 0.03125 |
| Orders list entrance | First row shrank on load and after clearing search | 479.40 width | Fade newly inserted staff rows without scaling or replaying the entrance on existing rows | 0 |
| Single order | Next-step card resized during Undo | 4 height | Give advance, Undo and saving the same minimum dimensions | 0 |
| Cancellation and toast | Order page behind the sheet and toast | 0 on open and close | Kept the existing overlay. Checked a short hold and Undo | 0 |
| Products | Phone filters and category selection pushed status pills down | 180 open, 58 selection | Use the admin sheet on phones and reserve clear and count controls | 0 opening, 0.078125 selecting |
| Products search | Input width changed when clearing became available | 140.94 | Overlay the erase button and keep a slot for Clear | 0.078125 |
| Inventory | Sort moved totals, search narrowed the input | 54 totals, 32 input | Shared toolbar reservations | 0 |
| Product and inventory editor | Persistent header and navigation on entry and return | 0 | Kept the existing product detail route | 0 |
| Reorder settings and search | Settings expanded above the list, Edit changed width | 243.88–437.47 height, 11.94 button | Open the same forms in a sheet. Search was already stable | 0 |
| Website Journey | Copy confirmation resized the button | 13.58 EN, 48.78 SW | Size the button from both localized labels | 0 |
| Share destination | Extra selector and wrapped link moved Copy | 101.69 | Reserve a destination slot and space for the link | 0 |
| Dropdowns, popovers and page width | Page chrome and toolbars behind open menus | No shift isolated | Retained portal overlays and the stable root scrollbar gutter | 0 |
| Other shared lists | Customers, Activity Log, Order Issues and Team search | Additional coverage | Shared toolbar and row changes | 0 |

![Orders toolbar with all orders, an active filter, then an empty search](orders.png)

The three local screenshots show the same 1440 px crop. Search and the status strip stay on the same lines while the filter, erase button and counts change.

Before values come from local reproductions of the affected cases. The slow-read figures were taken before changing the dashboard loading boundaries, and the row widths before changing list animation. Copy was measured with its previous automatic sizing restored in the browser. These are per-issue baselines. The size of each jump varied by screen and language.

## Browser coverage

| Role | Language | Width | Checks | Samples | Max CSS px |
| --- | --- | ---: | ---: | ---: | ---: |
| Owner | EN | 390 | 86 | 4,674 | < 0.001 |
| Owner | EN | 1440 | 88 | 4,694 | 0.078125 |
| Owner | EN | 2560 | 88 | 4,753 | 0.078125 |
| Owner | SW | 390 | 86 | 4,730 | < 0.001 |
| Owner | SW | 1440 | 88 | 4,766 | 0.078125 |
| Owner | SW | 2560 | 88 | 4,709 | 0.078125 |
| Order staff | EN | 390 | 62 | 3,779 | < 0.001 |
| Order staff | EN | 1440 | 66 | 3,828 | 0.03125 |
| Order staff | EN | 2560 | 66 | 3,812 | 0.03125 |
| Order staff | SW | 390 | 62 | 3,680 | < 0.001 |
| Order staff | SW | 1440 | 66 | 3,797 | 0.03125 |
| Order staff | SW | 2560 | 66 | 3,765 | 0.03125 |

The sidebar groups passed through 11–19 distinct heights, the phone briefing through 19, and the Progress disclosures through 19–20. Tiny residual centre differences during icon rotation were below 0.001 px. Journey also passed without the font delay for Owner in both languages at all three widths.

- Authenticated Chromium on a production build using only the local Supabase proof accounts. Each role ran in English and Kiswahili at 390 × 844, 1440 × 900 and 2560 × 1080. The sidebar groups are on the desktop rail. Phone tests cover the mobile header and bottom navigation.
- Owner has product and inventory access, Reorder editing and Team management. Order staff must get no product or inventory controls and no Reorder Edit. The test checks the restricted views and runs the shared workflows with the shorter navigation.
- The frame recorder samples DOM rectangles in the renderer before the action, on each animation frame and after settling. It compares x, y, width and height to the original box, tracks centres for rotating arrows, checks viewport width and fails for missing anchors. On load it starts when the first admin heading arrives and tracks each visible element from its first appearance. No rounding is applied before the 0.5 px assertion.
- The intended disclosure area can grow downwards. Its summary, header and surrounding controls stay fixed. Content directly following an expanding list moves with its height. Animated disclosures must have at least three distinct heights. Navigation to the product editor intentionally replaces the main page, so the persistent shell is the reference for that transition.
- Slow local reads exercise streaming, including the briefing, KPI and weekly cards. The QA preloader delays selected loopback dashboard and analytics calls by 300–1,300 ms without changing payloads. Font requests can be delayed by 250 ms. A late optional font can leave the fallback face in place for that view. Icons are inline SVGs.
- The Right now digit stress case temporarily changes only painted number text and restores it. Normal loading and range changes use actual local data. Browser writes are blocked. The order test starts a reversible advance, immediately chooses Undo, selects a cancellation reason and releases Space after 125 ms of the 1,200 ms hold. It never submits cancellation. The copy test supplies a successful clipboard stub and checks the confirmation and reset without touching the user's clipboard.
- This checkout has no control literally named “Split by”. The Journey checks cover the actual category, zone, source, device and campaign menus, plus share placement and destination. No business logic, permissions, alert or record calculations changed.

## Verification

The app under test was `9c3fb3fb`, based on the requested setup merge at `72828501`. All measurements used local Supabase. The background Next servers were stopped, and port 34187 was checked for listeners. No push or deployment was performed.

| Gate | Result |
| --- | --- |
| TypeScript | Passed |
| ESLint | 0 errors, 12 existing warnings in unchanged files |
| Translation keys | 2,172 matching keys in English and Kiswahili |
| Unit tests | 1,449 passed in 141 files |
| Production build | Passed, 227 static pages generated |
| Sidebar regression | Passed the separate desktop, reduced-motion, keyboard, scroll and phone checks for both roles and languages. Maximum vertical movement was 0 px. |

### Repeating the checks

Use the local proof accounts with their existing orders, product shelf, categories and weekly history. The local stack was missing the stock forecast RPC. I applied the repository's pending `20261221190000_stock_forecast.sql` locally so the Reorder screen could render. There was no reset. The tests do not seed accounts or apply migrations.

Run these PowerShell commands from the project root with the local stack running. The test helper verifies the loopback URLs and the local server's Supabase configuration before signing in. It creates temporary local sessions without sending email or recording credentials.

```powershell
. ./scripts/dev/Use-LocalSupabase.ps1
if ($env:NEXT_PUBLIC_SUPABASE_URL -notmatch '^http://(localhost|127\.0\.0\.1):54321/?$') { throw 'Local Supabase required' }
$env:APP_ENV = 'staging'
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:34187'
$env:SIDEBAR_ORIGIN = $env:NEXT_PUBLIC_SITE_URL
if (Get-NetTCPConnection -LocalPort 34187 -State Listen -ErrorAction SilentlyContinue) { throw 'Port in use' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$argsForNext = '--require ./docs/qa/ADMIN-NO-JUMP/slow-local.cjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p 34187'
$server = Start-Process node -ArgumentList $argsForNext -WindowStyle Hidden -PassThru
try {
  for ($i = 0; $i -lt 60; $i++) {
    if ($server.HasExited) { throw 'Local Next server exited' }
    if (Get-NetTCPConnection -LocalPort 34187 -State Listen -OwningProcess $server.Id -ErrorAction SilentlyContinue) { break }
    Start-Sleep -Milliseconds 500
  }
  if ($i -eq 60) { throw 'Local Next server did not start' }
  node docs/qa/ADMIN-NO-JUMP/verify.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Admin layout check failed' }
} finally {
  if (!$server.HasExited) { Stop-Process -Id $server.Id }
}
```

The default run covers all 12 combinations. Optional comma-separated environment variables `JUMP_ROLES`, `JUMP_LANGS`, `JUMP_WIDTHS` and `JUMP_CASES` narrow a run. Cases are `overview`, `progress`, `orders`, `detail`, `products`, `inventory`, `reorder`, `records` and `journey`. Omit the preloader for normal network timing and set `JUMP_FAST_FONT=1` to remove the font delay.

### Limits

These checks exercise the measured interactions in Chromium at emulated widths and with the available local data. They do not certify every possible label, dataset, browser or device. The smooth native Progress disclosure uses CSS intrinsic-size interpolation where supported. Other browsers retain functional native disclosure, and reduced motion skips the size transition. The recorded dimensions relate to the named anchors. They do not measure every painted pixel.
