# AUDIT-1 · Jojo Usafi

**15 findings · 2 P1 broken · 11 P2 visible glitches · 2 P3 polish**

18 December 2026 · Audit only. Counts include the known owner report and local-only issues.

Both P1s were observed locally. Order staff can read hidden catalogue entries, and main cannot load orders on the current Docker schema. The newer setup build loads those orders.

## Storefront

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|S1|P2|Live stock|/shop|390|Scroll to sold-out label below first product|4.5:1 text|Axe measured 4.34:1 for 12px text (#62748e on #f1f5f9).|[stock.jpg](stock.jpg)|src/components/product/ProductCard.tsx|
|S2|P2|Live product sizes|/sw/product/multix-multipurpose-detergent-lemon-fresh-750ml|390|Scroll to Chagua ukubwa|Readable links for both sizes|The selected 750ML label measures 3.37:1. The sold-out size links remain interactive at half opacity.|[size.jpg](size.jpg)|src/views/ProductView.tsx:158|
|S3|P3|Live Kiswahili|/sw/shop and the S2 page|390|Compare the title and description|Localized generic product type where catalogue policy allows|Multipurpose Detergent stays in English above Kiswahili copy. Confirm whether the complete catalogue name is intentional.|[size.jpg](size.jpg)|src/views/ProductView.tsx and catalogue display name|

## Checkout

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|C1|P2|Main receipt|/checkout|390|Fill a valid cart and submit from the bottom of the form|See confirmation and order number|The receipt renders above the viewport. The screen lands in the footer with no visible confirmation.|[receipt.jpg](receipt.jpg)|src/views/CheckoutView.tsx|
|C2|P2|Setup delivery|/checkout and /sw/checkout|390|Load EP01-A02, choose BE-02 zone, scroll to delivery notes|Form fits phone|Document reaches 411px. Right edges of fields, payment options and submit button extend off screen in both motion modes.|[wheel-sw.jpg](wheel-sw.jpg)|src/views/CheckoutView.tsx|
|C3|P2|Setup time picker|/checkout and /sw/checkout|390, 1440|Focus time and press Home then Down|Neighboring time choices are legible|08:00 selects correctly but the adjacent labels fade to 1.96:1 against the background.|[wheel.jpg](wheel.jpg)|src/components/ui/TimeWheel.tsx|

## Admin shell

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|H1|P2|Main search|/admin/more/staff|390|Open as Owner and read top search prompt|4.5:1 text|Axe measured 4.34:1 for the 14px prompt on pale grey. Also present on Products and Customers.|[staff.jpg](staff.jpg)|src/components/admin/AdminShell.tsx|
|H2|P3|Setup navigation|/admin/more|390, 1440|Compare the visible profile initials and sidebar brand with their accessible names|Speech commands can use visible labels|Axe flags the avatar and desktop brand. The account label omits the initials and the brand name omits Staff Workspace.|[shell.jpg](shell.jpg)|src/components/admin/AdminShell.tsx|
|H3|P2|Owner evidence, overview-in-progress|/admin|Desktop, exact CSS width unknown|Observe the top edge while Opening page is displayed|Overlay covers outgoing content|A thin line of content remains visible above the loader. Already assigned separately. No live admin visit.|Owner attachment [1]|src/app/(admin)/admin/loading.tsx|

## Admin pages

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|A1|P1|Main orders and overview-in-progress|/admin/orders and /admin|All five|Open as Owner on current local Docker schema|Orders and KPIs load|HTTP 500 for all three roles, digest 3645498979 on Orders and 4156692674 on Overview. Main selects orders.staff_note, absent locally. Local code/schema mismatch only.|[orders.jpg](orders.jpg)|src/lib/admin/orders.ts:32|
|A2|P2|Main team|/admin/more/staff|390|Open as Owner with long fixture emails|Cards fit and controls stay in view|545px document, 155px of horizontal overflow. Emails and role controls extend past right edge in both motion modes.|[staff.jpg](staff.jpg)|src/components/admin/staff/StaffManager.tsx|
|A3|P1|Setup catalogue access|/admin/products and /admin/products/EP01-A01|All five|As Order staff open the URLs directly and compare Inventory|Consistent products.view restriction|Products lists 236 records, including hidden stock. Detail exposes EP01-A01 at TSh 128 with 100 available. Inventory and Media deny access. No edit attempted.|[restricted.jpg](restricted.jpg)|src/app/(admin)/admin/products/page.tsx and products/[sku]/page.tsx|
|A4|P2|Main layout shift|/admin/more/delivery-zones and /admin/more/settings|390|Load directly as Owner or Manager with a layout-shift observer|CLS at most 0.10|Zones reached 0.164–0.165 and Settings 0.143 during initial load. The JPEG shows the settled state only.|[settings.jpg](settings.jpg)|src/app/(admin)/admin/more/settings/page.tsx and delivery-zones/page.tsx|
|A5|P2|Setup local media|/admin/more/media and /admin/inventory|1440, 1920|As Owner scroll to BE-01 and BE-02 fixtures|Image or clear missing-image state|Approved photo appears beside broken icons. Chromium blocked local p1-primary-1 storage responses. Fixture-specific, no live equivalent verified.|[media.jpg](media.jpg)|src/components/admin/CatalogueWorkspace.tsx and local Storage fixtures|
|A6|P2|Setup zone status|/admin/more/delivery-zones|390|Scroll to Closed Zone|Inactive fee remains readable|Dimmed TSh 4,000 chip measures 4.42:1 at 12px.|[zones.jpg](zones.jpg)|src/components/admin/zones/ZonesManager.tsx|

## Coverage and limitations

### Targets and evidence

- **Live** — https://jojo-usafi.vercel.app. Chromium allowed GET only. No form submissions, production admin access, hosted database writes or deployments. The deployed revision was not assumed to match either local build.
- **Main** — GitHub main verified at `e575e1c92a893803eb354adb146f4f42a9485289`. **Setup** — requested merge at `83a6632b43ccb4243b3bbf4199ba8d99ab1137aa`. Both ran as production builds sequentially on port 3003 against loopback Docker. Setup supplied the newer admin, bulk cost tool and TimeWheel absent from main. The first nested setup build failed during prerendering. Rebuilding at the worktree root succeeded.
- **Method** — Playwright Chromium at 390, 768, 1024, 1440 and 1920 CSS pixels, normal and reduced motion. Route sweeps loaded at 390 then resized and changed motion preferences. Layout checks sampled all ten combinations. Axe critical/serious scans and route JPEGs sampled 390 and 1440 with ordinary motion. Some early contrast alerts varied during fades. Counts exclude unconfirmed transient alerts. Screenshots illustrate states. Ratios, HTTP results, keyboard checks and layout shifts came from browser measurements.
- **[1] Owner reference** — supplied `image-1797622524917-0.png` in attachment folder `1dfc9d5b9-2195-48ce-9419-76d6f09d87b6`. H3 is counted once and remains with the assigned worker. No copy of the original PNG is committed.

### Storefront and checkout exercised

- English and Kiswahili home, shop, six category or need filters, Multix brand, default and three alternate sorts, lemon and no-results queries, product detail, cart, empty checkout, tracking, contact, returns anchor and deliberate missing pages. The Kitchen and Housekeeping selections shared a Multix product. The other sampled products were Ozone, Quack, Bubbles and Simba. All 95 English shop cards said Out of stock. This records inventory state without assuming a stock error.
- 264 unique same-origin storefront GETs returned 200, including 190 localized product URLs. Only the two deliberate missing URLs returned 404. The crawl followed rendered links and anchor hrefs in returned HTML. Fragment targets were spot-checked separately. No live hydration exception, unexpected 5xx, document overflow or completed broken image surfaced in the recorded route samples. Some prefetch/image requests were canceled during navigation. Maximum sampled returning-visitor CLS was 0.061 rounded up.
- EN/SW price sequences matched for 95 entries, TSh 3,000–50,000. No inversion in either price sort. This checks displayed consistency only. No independent business price list was supplied.
- First-visit language chooser and menu/cart drawers were keyboard tested in both languages across the matrix. Focus stayed inside during sampled Tab and Shift+Tab sequences. One 1920 EN menu close had not restored focus at 420 ms. A persistent failure was not established. Search focus and typing were exercised without submission. [Mobile shop](shop.jpg) and [search](search.jpg).
- **One real local checkout** on main, 390 EN. Started with EP01-A02 in browser cart storage, entered synthetic customer details and selected a local test zone. Order JU-000247 showed TSh 34,000 plus TSh 4,000 delivery. Setup order detail showed TSh 38,000 and stock set aside. Docker already contained 236 products and 163 orders. No reset or seeding was needed. The new local order remains for tracing. No WhatsApp handoff. Setup EN/SW zone selection, quote and Home then ArrowDown to 08:00 were tested across the matrix without a second order.

### Local admin and transitions

- Local Supabase sessions for Owner, Manager and Order staff used existing fixture accounts via local email-token verification. Sign-in, forgot password, set password and setup pages were viewed separately. No password submission or email delivery test. Local main emitted CSP warnings on HTTPS localhost auth prefetch redirects. No production inference.
- Both versions covered overview-in-progress, orders, products, product detail, customers and detail, More, reports, delivery zones, catalogue sync, team, store settings and website. Main returned 500 on overview and orders for all three roles. Setup loaded both and also covered order detail, inventory, media, activity and the cost-price CSV bulk page. Order staff saw a missing-page response for cost prices and a role denial on Inventory. Setup Owner GET checks on 426 distinct internal admin URLs discovered from navigation and lists found no HTTP errors or matching missing-page markers. A successful response alone cannot establish correct content.
- Owner order filters returned New 46, Completed 84, Exceptions 15 and All 164. [Amend items](amend.jpg) and [Cancel order](cancel.jpg) opened on setup for the local order across all ten combinations. Ten keyboard steps per dialog stayed inside and Escape restored the trigger. No admin changes were confirmed. No direct status actions, CSV uploads, sync, recovery links or role changes were submitted.
- Four throttled runs sampled shop to product and local Orders to detail at 390 normal and 1440 reduced, CPU ×4, 220 ms latency, 190 KB/s download. Forty cropped JPEG frames per run targeted 100 ms spacing. Actual intervals varied under load. [Live product frame](product-frame.jpg) and [local order frame](order-frame.jpg). These samples do not establish the absence of flashes on other route pairs.

### Limits and handoff

Chromium only. No real phones or screen reader, exhaustive visual review of every SKU, every dialog and validation state, every locale string, all lazy images or every role-specific link. No live customer actions, signed-in production coverage or production database verification. Local fixtures include artificial prices, names and broken media. Main and setup results must be reproduced against matching schemas before making release decisions.

First verify the product read boundary for Order staff and match the main order query to its intended schema. Then retest the mobile receipt and populated checkout on the release candidate. This audit changed no application code.
