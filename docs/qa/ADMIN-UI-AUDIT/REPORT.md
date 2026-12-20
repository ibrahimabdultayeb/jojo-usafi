# Staff Admin · Visual Audit

## Defects by page and shared component

|Page|Screen|Problem|Evidence|Severity|Shared cause|
|---|---|---|---|---|---|
|All staff pages|1366×768 rail|A 52 px link starts 3 px into a 41 px scroll area. It overflows by 14 px. The badge competes with the vertical scrollbar and a second scrollbar appears under the icons.|[Top](1366-rail-overview.jpg) · [End](1366-rail-overview-bottom.jpg)|High|AdminShell and admin.css|
|All staff pages|1366×768 expanded|The menu is 267 px taller than its visible area. The last entry is below the fold. It can be reached at the end, where the scrollbar terminates at the divider.|[Top](1366-open-overview.jpg) · [End](1366-open-overview-bottom.jpg)|Med|AdminShell and admin.css|
|All staff pages|1366×768 rail|The account and sign-out controls are both 44 px but have only 4 px between them. The lower arrow and horizontal scrollbar crowd the divider above them.|[Rail](1366-rail-overview-bottom.jpg)|Med|AdminShell staff footer|
|Overview|2560×1440|The 1360 px dashboard leaves 436 px unused on each side inside the workspace. Collapsing the sidebar increases those gaps to 548 px.|[Expanded](2560-open-overview.jpg) · [Collapsed](2560-rail-overview.jpg)|High|overview.module.css dashboard and admin.css content|
|Overview|2560×1440|All five cards stretch to 263 px. Only Revenue has a comparison chip and sparkline. The other four have a large gap before the previous value.|[Metrics](2560-open-overview-metrics.jpg)|High|AdminOverview, KpiCard and TrafficCards|
|Overview|390×844|The third action is cut in mid-word. A horizontal scrollbar under the first two actions is the main hint that more work is waiting.|[Phone](390-overview.jpg)|Med|AdminOverview action strip|

## Top 15 fixes by impact
## Patterns
## ROBLOX finding
## Route inventory, coverage and limits
