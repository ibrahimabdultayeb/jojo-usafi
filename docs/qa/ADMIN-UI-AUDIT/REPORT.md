# Staff Admin · Visual Audit

## Defects by page and shared component

|Page|Screen|Problem|Evidence|Severity|Shared cause|
|---|---|---|---|---|---|
|All staff pages|1366×768 rail|A 52 px link starts 3 px into a 41 px scroll area. It overflows by 14 px. The order and issue counts sit beyond the visible right edge and a second scrollbar appears under the icons.|[Top](1366-rail-overview.jpg) · [End](1366-rail-overview-bottom.jpg)|High|AdminShell and admin.css|
|All staff pages|1366×768 expanded|The menu is 267 px taller than its visible area. Only 9 px of the Media Library row fit at first. It can be reached at the end, where the scrollbar terminates at the divider.|[Top](1366-open-overview.jpg) · [End](1366-open-overview-bottom.jpg)|Med|AdminShell and admin.css|
|All staff pages|1366×768 rail|The account and sign-out controls are both 44 px but have only 4 px between them. The lower arrow and horizontal scrollbar crowd the divider above them.|[Rail](1366-rail-overview-bottom.jpg)|Med|AdminShell staff footer|
|Overview|2560×1440|The 1360 px dashboard leaves 436 px unused on each side inside the workspace. Collapsing the sidebar increases those gaps to 548 px.|[Expanded](2560-open-overview.jpg) · [Collapsed](2560-rail-overview.jpg)|High|overview.module.css dashboard and admin.css content|
|Overview|2560×1440|All five cards stretch to 263 px. Only Revenue has a comparison chip and sparkline. The other four have a large gap before the previous value.|[Metrics](2560-open-overview-metrics.jpg)|High|AdminOverview, KpiCard and TrafficCards|
|Overview|390×844|The third action is cut in mid-word. A horizontal scrollbar under the first two actions is the main hint that more work is waiting.|[Phone](390-overview.jpg)|Med|AdminOverview action strip|
|All staff pages|1440×900|The last visible expanded link loses 7 px. In rail mode only 1 px of Activity Log is visible at the bottom. There is no clear cue to continue scrolling.|[Open](1440-open-overview.jpg) · [Rail](1440-rail-overview.jpg)|Med|AdminShell, BranchedMenu and admin.css|
|All staff pages|2560×1440 rail|Even without a vertical scrollbar the icon links extend 4 px past the available width. The small horizontal scrollbar remains near the account controls.|[Rail](2560-rail-overview.jpg)|High|AdminShell rail sizing in admin.css|
|Overview|768×1024|The first two figures start on different lines. Completed Orders leaves an empty middle next to the Revenue graph. The second row meets the fixed navigation.|[Tablet](768-overview.jpg)|Med|TotalsRow in JourneySummary and KpiCard|
|Overview and lists in Kiswahili|390×844|The greeting changes language but the shell stays English. Orders mixes a Kiswahili search prompt with English actions and statuses. Products translates search and cost prices. Store Settings stayed English.|[Overview](390-overview-sw.jpg) · [Orders](390-orders-sw.jpg) · [Products](390-products-sw.jpg) · [Settings](390-settings-sw.jpg)|High|AdminShell, AdminPage, toolbar copy and page-level labels|
|Orders|390×844|One complete order fits above the dock. Seeing the next total requires scrolling past repeated labels. The current page of 25 orders is 10,207 px tall.|[Phone](390-orders.jpg) · [Tablet](768-orders.jpg)|High|OrdersBrowser and admin-order-card|
|Orders|2560×1440|Repeated solid blue buttons dominate the status column. "Start preparing" looks like a status change but opens the order first.|[List](2560-open-orders.jpg) · [Detail](2560-open-order.jpg)|High|OrdersBrowser OrderButton and admin-order-open|
|Order detail|390×844|Six stages read as two rows of three with a second start at the left. The tiny stage bars give little indication of how to follow that turn.|[Steps](390-order.jpg)|Med|OrderDetail and OrderSteps|
|Order Issues and linked report|390×844|The way into the order is a 24 px-high number link. The 48 px Resolve button is easier to hit, even before the staff member has reviewed the order.|[Reports](390-issues.jpg) · [Opened issue](390-issue.jpg)|High|OrderIssues, ResolveIssue and shared Button|
|Products and Inventory|768×1024|A product fits in a single row in Products, while Inventory stacks the same identity above status, action and four stock figures. Comparing stock takes more vertical scanning.|[Products](768-products.jpg) · [Inventory](768-inventory.jpg)|Med|ProductsBrowser, inventory list and RecordList layouts|
|Edit product|390×844|Edit Product repeats in the top bar and page heading. Four status pills, a visibility sentence and the missing-photo panel push pricing off screen.|[Editor](390-product.jpg)|Med|AdminPage, ProductEditor and ProductPhoto|
|Cost Prices|2560×1440|The upload card runs 1,672 px wide. The template action sits at the far end from the file chooser even though the two are used together.|[Upload](2560-open-costs.jpg)|Med|CostUpload and shared Card|
|Customers|390×844 and 2560×1440|On phone, spend sits below and across from each identity, with little separation between people. On desktop a long empty line separates names from amounts.|[Phone](390-customers.jpg) · [Wide](2560-open-customers.jpg)|High|Customers page row inside RecordList|
|Customer detail|390×844|Three summary tiles wrap into two plus an orphan. The amount splits its currency from its number while half the next row is empty.|[Customer](390-customer.jpg)|Med|Customer detail summary grid and Card|
|Reports|390×844|Completed item labels have 161 px for names measuring 200–206 px. Several products lose the text that distinguishes them, forcing staff to decode SKUs.|[Names](390-reports-labels.jpg)|High|AdminReportsPage ranking rows and truncation style|
|Website Journey|390×844|Date controls, comparison, four filters and Apply fill the first part of the page. Purchase conversion is cut at the bottom on arrival.|[Filters](390-journey.jpg)|Med|Journey filters, TotalsRow and journey.module.css|
|More and missing route|390×844|The missing-page screen still says More in the top bar. The same shell heading is used for a real navigation hub and an error.|[More](390-more.jpg) · [Missing page](390-missing.jpg)|Low|AdminShell title lookup and recovery view|
|Activity Log|1366×768|Technical phrases such as "settings logo remove" repeat down one edge while the person and time sit on the other. A staff member must scan the full row to connect them.|[Log](1366-open-activity.jpg)|Med|Activity page event formatter and RecordList|
|Catalogue Sync|768×1024|The disconnected state, a long warning and a strong Sync Now button compete. The reason syncing is unavailable is far from the action.|[Sync](768-sync.jpg)|Med|SyncManager and status panels|
|Media Library|390×844|Missing and approved photos use similarly small squares. "Add photo" at the far right is visually weaker than the warning badge.|[Library](390-media.jpg)|Med|Media list rows, image fallback and Badge|
|Delivery Zones|390×844|Fee, availability and display order are compressed onto one small line. Edit has more visual weight than the delivery charge.|[Zones](390-zones.jpg)|Low|ZonesManager and shared Badge|
|Store Settings|2560×1440|Short phone numbers get fields nearly the width of the workspace. The missing-details checklist is remote from most fields it describes.|[Settings](2560-open-settings.jpg)|Med|ShopSettingsEditor and shared field layout|
|Team & Permissions|1366×768|A destructive Switch off control spans almost half the row beside each routine role selector. It gives an exceptional action the same prominence as everyday edits.|[Staff](1366-open-staff.jpg)|High|StaffManager and Button variants|
|Website|390×844|Two primary blue preview buttons wrap around subdued Publish and Discard controls. Status and action priority are hard to read as a group.|[Publishing](390-website.jpg)|Med|WebsiteSettings and shared Button variants|
|Sign-in and recovery|390×844|The same large logo band and lock precede three different tasks. Forgot password lands on "Set A Password" and the invalid-link state starts with "Choose A Password". The headings suggest a form before explaining the email or expired link.|[Sign in](390-signin.jpg) · [Request](390-forgot.jpg) · [Invalid link](390-password.jpg)|Med|Admin auth layout, auth.css and recovery copy|
|Owner setup|1440×900|The already-configured state changes to a small unbranded card, unlike the split-panel sign-in page it links to.|[Setup](1440-open-setup.jpg) · [Sign in](1440-open-signin.jpg)|Low|Setup page and auth layout|
|Empty results|390×844|Filtering customers to zero leaves only "No matches" below the field. The only recovery cue is the small clear icon inside search.|[No results](390-empty.jpg)|Med|RecordList, AdminToolbar and empty-state treatment|

## Top 15 fixes by impact

1. **Fix the rail width first.** Size the nav from its actual client width after the scrollbar. Keep icons, focus rings and badge counts within that width. Verify zero horizontal scrolling with a 10–17 px native scrollbar.
2. **Make the end of navigation obvious.** Leave space above the footer for scrollbar arrows, reveal the selected link fully, and show an overflow cue when more links remain. Keep every item reachable by keyboard.
3. **Give the account area room.** Provide a separate footer row or account menu, keep the avatar and logout targets at least 44 px and separate them by more than the current 4 px.
4. **Give each page a width suited to its job.** Let Overview use the same working width as lists. Cap short forms and keep their actions nearby. Test the expanded and collapsed shell at 2560.
5. **Use one KPI structure.** Align labels, values, periods and comparisons on common rows. Reserve a trend row only where useful. Explain a missing previous value and avoid drawing invented trends.
6. **Make the work queue visible.** Wrap urgent counters into a short grid on phones, with priority for new and failed orders. Expose the rest through a labelled control.
7. **Make list actions truthful.** Use a quiet open-order link with the next step as context. Keep a solid primary button for the action that actually changes the order.
8. **Give issues a clear review path.** Make the order reference a full-height target, show the issue in context and separate review from resolution.
9. **Make orders and customers scannable.** Align identity, amount, status and next step. Offer concise phone summaries with secondary details available on demand.
10. **Use a shared responsive record layout.** Carry the same identity block and numeric columns across Products, Inventory and Media. Align headers and rows at tablet widths.
11. **Protect product names in reports.** Give names a second line and keep the size or distinguishing variant visible. Right-align monetary amounts.
12. **Reduce the risk of accidental staff changes.** Separate account deactivation from the role selector and explain its effect before confirmation.
13. **Unify toolbar, field and action styles.** Pick a common height and corner radius. Keep the strongest colour for one main action per group.
14. **Finish language coverage.** Bind navigation, headings, statuses, empty states and actions to the same locale as the active page. Check longer Swahili labels at 390.
15. **Unify recovery and empty states.** Say what happened, what the user can do and where to return. Carry the same identity through sign-in, setup, password and missing-page screens.

## Patterns

### Sidebar and workspace

Chromium ran without its default hidden-scrollbars flag and with overlay and Fluent scrollbar features disabled. The page reserved 15 px on scrolling desktop pages. The sidebar used a 10 px thin native scrollbar with visible arrows. Measurements are CSS pixels, taken before JPEG compression.

|Viewport|Expanded nav overflow vertically|Rail overflow vertically / horizontally|Overview width open / rail|
|---|---:|---:|---:|
|1366×768|267|251 / 14|971 / 1195|
|1440×900|135|119 / 14|1042 / 1266|
|1920×1080|0|0 / 4|1360 / 1360|
|2560×1440|0|0 / 4|1360 / 1360|

At 1366 the [expanded menu](1366-open-sidebar.jpg) leaves 13 px after its count badge. In the [rail](1366-rail-sidebar.jpg) the badge ends 14 px beyond the usable right edge. The 51 px nav has 3 px padding on either side and a 52 px fixed-width link. Setting only vertical overflow still creates a horizontal scrollbar when the links do not fit.

At the bottom of the 1366 menu the last link ends at y=667 expanded and 615 collapsed, leaving 24 and 18 px inside the scrollable viewport. It is reachable. I reproduced a clipped last **visible** row and crowded arrow buttons, but did not see an arrow painted over the final icon after scrolling all the way down. At 2560×1440 there was no vertical rail scroll. A [1707×960 expanded](1707-open-sidebar.jpg) and [collapsed](1707-rail-sidebar.jpg) check approximates the available CSS space on a 2560×1440 monitor at 150% scaling. There only 5 of the final link's 46 px were visible initially. The owner's actual scaling and zoom are unknown.

The desktop sidebar is 312 px expanded or 88 px collapsed. The content container caps at 1760 px with 44 px side padding on the wide monitor. The dashboard adds its own 1360 px cap. That is 53% of the physical-width test viewport, close to the reported narrow-column effect. The roughly 1270 px figure occurred at 1440 collapsed, where I measured 1266 px.

### Type, spacing, surfaces and density

|Pattern|Measurement and effect|
|---|---|
|Spacing|Desktop content starts with 32 px top padding. Phone and tablet use 24 px top and 18 px sides. Overview uses 32 px between bands and 12 px between metrics. Order cards use 14 px padding, issue cards 16 px.|
|Type|Overview headings measure 30 px at 2560 and 21 px at 390. Phone sign-in uses 27 px. Expanded counts use 11 px type, collapsed counts 9 px and common status badges 12 px. Small counts are the hardest to see next to a scrollbar.|
|KPI structure|On [2560 expanded](2560-open-overview-metrics.jpg) and [collapsed](2560-rail-overview-metrics.jpg), the five equal columns measure about 262×263 px each. Revenue has a 73 px header, a 40 px figure and a 52 px sparkline. The other headers are 20 px tall and figures are 29.2 px. The figure tops differ by 55 px. Sessions leaves 142 px between the value and previous-period text. Completed orders and Average order value leave 109 px below their supporting labels.|
|Why the cards differ|AdminOverview renders Revenue through KpiCard with DeltaChip and Sparkline. TrafficCards supplies four JourneySummary tiles. The shared TotalsRow stretches all five to the tallest. The other tiles push the previous value down with an automatic top margin. Preserve their different measurement bases when aligning them.|
|Cards and borders|Shared cards use 12 px corners, 1 px lines and no depth shadow. Badges use 6 px corners. Dots on the page background remain visible through the gaps. Very wide lists rely on subtle hairlines to connect far-apart values.|
|Buttons and search|Shared Button has a 48 px minimum height and 11 px radius. Link buttons and order-open links use 44 px. AdminToolbar's search and filter controls use a 46 px minimum and 13 px corners. Sidebar sign-out is 44 px with 9 px corners.|
|Tables and lists|On wide screens an Orders row is 89 px tall while Overview table rows measure 48 px. On phones customer links are 151–152 px tall. At 768 the Orders list puts two cards across while Inventory still stacks values below each identity.|
|Empty and error states|Compare the [single line after filtering](390-empty.jpg), [centred error and return action](1440-open-missing.jpg), [disconnected sync warning](390-sync.jpg) and [expired link panel](390-password.jpg). Each uses different emphasis, spacing and recovery placement.|
|Colour contrast|Calculated from admin.css tokens on the flat #121417 surface. Main #edeef0 text is 15.9 to 1, muted #a1a7af is 7.6 to 1, and white on #2463c4 is 5.7 to 1. The surface against #0b0c0e is only 1.06 to 1. White at 9% and 18% gives about 1.27 and 1.73 to 1 against the surface. Input boundaries and dividers are much less distinct than the text. These are token comparisons, not a full accessibility certification.|

## ROBLOX finding

**No evidence that the admin renders this box.** A case-insensitive search of tracked source under `src` returned zero matches. The rendered document HTML, including attributes, had zero matches in 284 route and language captures. In a clean Playwright browser I moved across all seven points of [Daily trend](2560-chart-hover.jpg), verified the selected position changed from 1 through 7, then moved back to 6 with the keyboard. No matching text appeared.

`DailyRibbon.tsx` updates date and amount readings, a guide line and slider accessibility text. I found no game label or external overlay in that path. An extension, browser feature or desktop overlay is plausible. The source of the owner's box cannot be identified from this clean profile. Comparing the same chart in a fresh Windows Chrome profile on that monitor would distinguish a profile-specific overlay from a system-wide one.

## Route inventory, coverage and limits

I checked all 25 page files under `src/app/(admin)/admin` at integrated commit `10c343c2`. The issue list links to its order. There is no standalone issue-detail page. I opened a demo report and scrolled to the issue on its order, shown in an extra row. I also opened a separate demo order, product and customer. The catch-all used an intentionally unknown address.

I used a local production build on port 3011 and Supabase at 127.0.0.1:54321 with the existing disposable Owner. No password was changed and no messages, orders or management actions were submitted. The four public screens were signed out. Setup correctly reported that an Owner exists. Set-password showed the invalid-link state. No email was requested to obtain a valid link.

The 284 main captures include 244 English and 40 Swahili checks. The four public screens have no sidebar. Touch sizes use the mobile shell. All other desktop links pair the expanded sidebar with the collapsed rail. Captures show the viewport with reduced motion and 1× device scale. Additional images isolate details or scroll positions. All 295 JPEGs are linked and at most 79,964 bytes. This is an Owner visual review, not an audit of every permission or workflow.

### English

|Route|390×844|768×1024|1366×768|1440×900|1920×1080|2560×1440|
|---|---|---|---|---|---|---|
|`/admin`|[View](390-overview.jpg)|[View](768-overview.jpg)|[Open](1366-open-overview.jpg) · [Rail](1366-rail-overview.jpg)|[Open](1440-open-overview.jpg) · [Rail](1440-rail-overview.jpg)|[Open](1920-open-overview.jpg) · [Rail](1920-rail-overview.jpg)|[Open](2560-open-overview.jpg) · [Rail](2560-rail-overview.jpg)|
|`/admin/orders`|[View](390-orders.jpg)|[View](768-orders.jpg)|[Open](1366-open-orders.jpg) · [Rail](1366-rail-orders.jpg)|[Open](1440-open-orders.jpg) · [Rail](1440-rail-orders.jpg)|[Open](1920-open-orders.jpg) · [Rail](1920-rail-orders.jpg)|[Open](2560-open-orders.jpg) · [Rail](2560-rail-orders.jpg)|
|`/admin/orders/[id]`|[View](390-order.jpg)|[View](768-order.jpg)|[Open](1366-open-order.jpg) · [Rail](1366-rail-order.jpg)|[Open](1440-open-order.jpg) · [Rail](1440-rail-order.jpg)|[Open](1920-open-order.jpg) · [Rail](1920-rail-order.jpg)|[Open](2560-open-order.jpg) · [Rail](2560-rail-order.jpg)|
|`/admin/order-issues`|[View](390-issues.jpg)|[View](768-issues.jpg)|[Open](1366-open-issues.jpg) · [Rail](1366-rail-issues.jpg)|[Open](1440-open-issues.jpg) · [Rail](1440-rail-issues.jpg)|[Open](1920-open-issues.jpg) · [Rail](1920-rail-issues.jpg)|[Open](2560-open-issues.jpg) · [Rail](2560-rail-issues.jpg)|
|`/admin/orders/[id] (linked issue)`|[View](390-issue.jpg)|[View](768-issue.jpg)|[Open](1366-open-issue.jpg) · [Rail](1366-rail-issue.jpg)|[Open](1440-open-issue.jpg) · [Rail](1440-rail-issue.jpg)|[Open](1920-open-issue.jpg) · [Rail](1920-rail-issue.jpg)|[Open](2560-open-issue.jpg) · [Rail](2560-rail-issue.jpg)|
|`/admin/products`|[View](390-products.jpg)|[View](768-products.jpg)|[Open](1366-open-products.jpg) · [Rail](1366-rail-products.jpg)|[Open](1440-open-products.jpg) · [Rail](1440-rail-products.jpg)|[Open](1920-open-products.jpg) · [Rail](1920-rail-products.jpg)|[Open](2560-open-products.jpg) · [Rail](2560-rail-products.jpg)|
|`/admin/products/[sku]`|[View](390-product.jpg)|[View](768-product.jpg)|[Open](1366-open-product.jpg) · [Rail](1366-rail-product.jpg)|[Open](1440-open-product.jpg) · [Rail](1440-rail-product.jpg)|[Open](1920-open-product.jpg) · [Rail](1920-rail-product.jpg)|[Open](2560-open-product.jpg) · [Rail](2560-rail-product.jpg)|
|`/admin/products/cost-prices`|[View](390-costs.jpg)|[View](768-costs.jpg)|[Open](1366-open-costs.jpg) · [Rail](1366-rail-costs.jpg)|[Open](1440-open-costs.jpg) · [Rail](1440-rail-costs.jpg)|[Open](1920-open-costs.jpg) · [Rail](1920-rail-costs.jpg)|[Open](2560-open-costs.jpg) · [Rail](2560-rail-costs.jpg)|
|`/admin/inventory`|[View](390-inventory.jpg)|[View](768-inventory.jpg)|[Open](1366-open-inventory.jpg) · [Rail](1366-rail-inventory.jpg)|[Open](1440-open-inventory.jpg) · [Rail](1440-rail-inventory.jpg)|[Open](1920-open-inventory.jpg) · [Rail](1920-rail-inventory.jpg)|[Open](2560-open-inventory.jpg) · [Rail](2560-rail-inventory.jpg)|
|`/admin/customers`|[View](390-customers.jpg)|[View](768-customers.jpg)|[Open](1366-open-customers.jpg) · [Rail](1366-rail-customers.jpg)|[Open](1440-open-customers.jpg) · [Rail](1440-rail-customers.jpg)|[Open](1920-open-customers.jpg) · [Rail](1920-rail-customers.jpg)|[Open](2560-open-customers.jpg) · [Rail](2560-rail-customers.jpg)|
|`/admin/customers/[id]`|[View](390-customer.jpg)|[View](768-customer.jpg)|[Open](1366-open-customer.jpg) · [Rail](1366-rail-customer.jpg)|[Open](1440-open-customer.jpg) · [Rail](1440-rail-customer.jpg)|[Open](1920-open-customer.jpg) · [Rail](1920-rail-customer.jpg)|[Open](2560-open-customer.jpg) · [Rail](2560-rail-customer.jpg)|
|`/admin/more`|[View](390-more.jpg)|[View](768-more.jpg)|[Open](1366-open-more.jpg) · [Rail](1366-rail-more.jpg)|[Open](1440-open-more.jpg) · [Rail](1440-rail-more.jpg)|[Open](1920-open-more.jpg) · [Rail](1920-rail-more.jpg)|[Open](2560-open-more.jpg) · [Rail](2560-rail-more.jpg)|
|`/admin/more/activity`|[View](390-activity.jpg)|[View](768-activity.jpg)|[Open](1366-open-activity.jpg) · [Rail](1366-rail-activity.jpg)|[Open](1440-open-activity.jpg) · [Rail](1440-rail-activity.jpg)|[Open](1920-open-activity.jpg) · [Rail](1920-rail-activity.jpg)|[Open](2560-open-activity.jpg) · [Rail](2560-rail-activity.jpg)|
|`/admin/more/analytics`|[View](390-analytics.jpg)|[View](768-analytics.jpg)|[Open](1366-open-analytics.jpg) · [Rail](1366-rail-analytics.jpg)|[Open](1440-open-analytics.jpg) · [Rail](1440-rail-analytics.jpg)|[Open](1920-open-analytics.jpg) · [Rail](1920-rail-analytics.jpg)|[Open](2560-open-analytics.jpg) · [Rail](2560-rail-analytics.jpg)|
|`/admin/more/analytics/website-journey`|[View](390-journey.jpg)|[View](768-journey.jpg)|[Open](1366-open-journey.jpg) · [Rail](1366-rail-journey.jpg)|[Open](1440-open-journey.jpg) · [Rail](1440-rail-journey.jpg)|[Open](1920-open-journey.jpg) · [Rail](1920-rail-journey.jpg)|[Open](2560-open-journey.jpg) · [Rail](2560-rail-journey.jpg)|
|`/admin/more/catalogue-sync`|[View](390-sync.jpg)|[View](768-sync.jpg)|[Open](1366-open-sync.jpg) · [Rail](1366-rail-sync.jpg)|[Open](1440-open-sync.jpg) · [Rail](1440-rail-sync.jpg)|[Open](1920-open-sync.jpg) · [Rail](1920-rail-sync.jpg)|[Open](2560-open-sync.jpg) · [Rail](2560-rail-sync.jpg)|
|`/admin/more/delivery-zones`|[View](390-zones.jpg)|[View](768-zones.jpg)|[Open](1366-open-zones.jpg) · [Rail](1366-rail-zones.jpg)|[Open](1440-open-zones.jpg) · [Rail](1440-rail-zones.jpg)|[Open](1920-open-zones.jpg) · [Rail](1920-rail-zones.jpg)|[Open](2560-open-zones.jpg) · [Rail](2560-rail-zones.jpg)|
|`/admin/more/media`|[View](390-media.jpg)|[View](768-media.jpg)|[Open](1366-open-media.jpg) · [Rail](1366-rail-media.jpg)|[Open](1440-open-media.jpg) · [Rail](1440-rail-media.jpg)|[Open](1920-open-media.jpg) · [Rail](1920-rail-media.jpg)|[Open](2560-open-media.jpg) · [Rail](2560-rail-media.jpg)|
|`/admin/more/settings`|[View](390-settings.jpg)|[View](768-settings.jpg)|[Open](1366-open-settings.jpg) · [Rail](1366-rail-settings.jpg)|[Open](1440-open-settings.jpg) · [Rail](1440-rail-settings.jpg)|[Open](1920-open-settings.jpg) · [Rail](1920-rail-settings.jpg)|[Open](2560-open-settings.jpg) · [Rail](2560-rail-settings.jpg)|
|`/admin/more/staff`|[View](390-staff.jpg)|[View](768-staff.jpg)|[Open](1366-open-staff.jpg) · [Rail](1366-rail-staff.jpg)|[Open](1440-open-staff.jpg) · [Rail](1440-rail-staff.jpg)|[Open](1920-open-staff.jpg) · [Rail](1920-rail-staff.jpg)|[Open](2560-open-staff.jpg) · [Rail](2560-rail-staff.jpg)|
|`/admin/more/website`|[View](390-website.jpg)|[View](768-website.jpg)|[Open](1366-open-website.jpg) · [Rail](1366-rail-website.jpg)|[Open](1440-open-website.jpg) · [Rail](1440-rail-website.jpg)|[Open](1920-open-website.jpg) · [Rail](1920-rail-website.jpg)|[Open](2560-open-website.jpg) · [Rail](2560-rail-website.jpg)|
|`/admin/[...missing]`|[View](390-missing.jpg)|[View](768-missing.jpg)|[Open](1366-open-missing.jpg) · [Rail](1366-rail-missing.jpg)|[Open](1440-open-missing.jpg) · [Rail](1440-rail-missing.jpg)|[Open](1920-open-missing.jpg) · [Rail](1920-rail-missing.jpg)|[Open](2560-open-missing.jpg) · [Rail](2560-rail-missing.jpg)|
|`/admin/sign-in`|[View](390-signin.jpg)|[View](768-signin.jpg)|[View](1366-open-signin.jpg)|[View](1440-open-signin.jpg)|[View](1920-open-signin.jpg)|[View](2560-open-signin.jpg)|
|`/admin/forgot-password`|[View](390-forgot.jpg)|[View](768-forgot.jpg)|[View](1366-open-forgot.jpg)|[View](1440-open-forgot.jpg)|[View](1920-open-forgot.jpg)|[View](2560-open-forgot.jpg)|
|`/admin/set-password`|[View](390-password.jpg)|[View](768-password.jpg)|[View](1366-open-password.jpg)|[View](1440-open-password.jpg)|[View](1920-open-password.jpg)|[View](2560-open-password.jpg)|
|`/admin/setup`|[View](390-setup.jpg)|[View](768-setup.jpg)|[View](1366-open-setup.jpg)|[View](1440-open-setup.jpg)|[View](1920-open-setup.jpg)|[View](2560-open-setup.jpg)|

### Swahili spot checks

These use `?lang=sw`. The language request does not guarantee translated content. The document declared English even on the translated Overview.

|Route|390×844|768×1024|1366×768|1440×900|1920×1080|2560×1440|
|---|---|---|---|---|---|---|
|`/admin`|[View](390-overview-sw.jpg)|[View](768-overview-sw.jpg)|[Open](1366-open-overview-sw.jpg) · [Rail](1366-rail-overview-sw.jpg)|[Open](1440-open-overview-sw.jpg) · [Rail](1440-rail-overview-sw.jpg)|[Open](1920-open-overview-sw.jpg) · [Rail](1920-rail-overview-sw.jpg)|[Open](2560-open-overview-sw.jpg) · [Rail](2560-rail-overview-sw.jpg)|
|`/admin/orders`|[View](390-orders-sw.jpg)|[View](768-orders-sw.jpg)|[Open](1366-open-orders-sw.jpg) · [Rail](1366-rail-orders-sw.jpg)|[Open](1440-open-orders-sw.jpg) · [Rail](1440-rail-orders-sw.jpg)|[Open](1920-open-orders-sw.jpg) · [Rail](1920-rail-orders-sw.jpg)|[Open](2560-open-orders-sw.jpg) · [Rail](2560-rail-orders-sw.jpg)|
|`/admin/products`|[View](390-products-sw.jpg)|[View](768-products-sw.jpg)|[Open](1366-open-products-sw.jpg) · [Rail](1366-rail-products-sw.jpg)|[Open](1440-open-products-sw.jpg) · [Rail](1440-rail-products-sw.jpg)|[Open](1920-open-products-sw.jpg) · [Rail](1920-rail-products-sw.jpg)|[Open](2560-open-products-sw.jpg) · [Rail](2560-rail-products-sw.jpg)|
|`/admin/more/settings`|[View](390-settings-sw.jpg)|[View](768-settings-sw.jpg)|[Open](1366-open-settings-sw.jpg) · [Rail](1366-rail-settings-sw.jpg)|[Open](1440-open-settings-sw.jpg) · [Rail](1440-rail-settings-sw.jpg)|[Open](1920-open-settings-sw.jpg) · [Rail](1920-rail-settings-sw.jpg)|[Open](2560-open-settings-sw.jpg) · [Rail](2560-rail-settings-sw.jpg)|
