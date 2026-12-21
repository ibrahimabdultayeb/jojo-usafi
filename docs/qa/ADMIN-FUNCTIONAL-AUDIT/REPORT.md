# Staff admin functional audit

20 December 2026 · Local test shop · Code checked at `8b04a401d538`

**Two problems deserve attention first.** A stock receipt can be counted twice after a lost confirmation. An invalid shop email can pass the opening checklist and reach customers. Until these are fixed, check Activity and the current stock before repeating a receipt, and verify the email on the shop's Contact page after changing it.

I confirmed **7 problems** across the local checks. None was rated Critical. Two were High, two Medium and three Low. I found no cost or profit figures exposed to Order Staff. The main checkout and delivery flow worked after I applied the missing database update to the local copy.

## Problems by severity

### Critical

No critical fault was confirmed in the local checks.

### High

#### H1. Retrying a stock receipt can count one delivery twice

**Reproduce** — In Products, open EP01-A06 and receive three units with delivery note AUDIT-DELIVERY-39. Allow the save to finish on the server, then simulate a lost reply by returning a temporary error to the browser. Follow the message to try again by pressing **Add to stock** with the same details. Reload.

**Expected** — One delivery takes stock from 152 to 155. If the result is uncertain, staff should be able to check it before repeating the addition.

**Actual** — The first save succeeded. The page still showed 152 and said it could not save. The quantity and delivery note remained ready to submit. A second click took stock to **158**. The database recorded two receipts of three units for the same reference, first 155 and then 158. This can leave the shop selling stock it does not have. The lost reply was simulated. Both inventory writes were real in the local copy.

[Message after the first save](stock-lost-reply.jpg) · [Stock after retry](stock-duplicate.jpg) · [Both receipts in Activity](search-more-activity.jpg)

**Suspected files** — `src/components/admin/products/ProductEditor.tsx` (receive stock), `src/lib/admin/actions.ts` (addStockAction) and `supabase/migrations/20260909140000_commerce.sql` (jojo_add_stock). The request carries a quantity and note but no identifier for the specific attempt.

#### H2. An invalid shop email passes the opening checklist and reaches customers

**Reproduce** — As Owner, clear the email in Store Settings and save. Type `wrong` into Email address, save again, reload and open the storefront Contact page.

**Expected** — Reject the invalid address, keep email on the opening checklist and prevent customers from seeing a broken email link.

**Actual** — The browser recognised the value as invalid, yet the admin saved it. The checklist went from five missing items to four. The local Contact page showed **wrong** as the shop email and both email links pointed to `mailto:wrong`. Customers trying to send invoices or enquiries would have no usable address.

[Before saving](empty-email.jpg) · [Saved value after reload](invalid-email.jpg) · [What customers see](email-storefront.jpg)

**Suspected files** — `src/components/admin/settings/store-settings-model.ts`, `src/lib/admin/owner-actions.ts`, `src/lib/admin/settings.ts` and `src/lib/contact.ts`. The checklist checks whether the field contains text.

### Medium

#### M1. Browser Back silently loses unsaved store settings

**Reproduce** — From More, open Store Settings, change Shop address and wait for **1 unsaved change**. Use the browser's Back button, then Forward.

**Expected** — A warning before leaving, or the unsaved address still present when returning.

**Actual** — Back returned to More without warning. Forward reopened Settings with the previous saved address. The draft was gone. I repeated this after waiting for the save bar to appear. A normal save and a retry after a failed save both persisted.

[Address before leaving](settings-draft.jpg) · [After Forward](settings-return.jpg)

**Suspected file** — `src/components/admin/settings/StoreSettings.tsx`. Its warning covers link clicks and closing or reloading the document. Browser history within the admin takes another path.

#### M2. Staff choosing Kiswahili must still sign in and recover access in English

**Reproduce** — Select Kiswahili, open `/admin/sign-in?lang=sw`, sign out and follow the forgotten password link. Also open the password setup page with the same language.

**Expected** — Staff can understand the prompts and buttons in Kiswahili throughout.

**Actual** — The welcome message, password instructions and recovery screens stayed in English. The signed-in account screen and the already configured setup screen also stayed in English.

[Sign in](sw-sign-in.jpg) · [Recovery](sw-recovery.jpg) · [Password setup](sw-password.jpg) · [Account](sw-account.jpg)

**Suspected files** — `src/app/(admin)/admin/AuthPanel.tsx`, `sign-in/page.tsx`, `sign-in/SignInForm.tsx`, `forgot-password/page.tsx`, `set-password/page.tsx` and `setup/page.tsx` under the same admin folder.

### Low

#### L1. Some stock and category labels remain in English

**Reproduce** — In Kiswahili search Inventory and Media Library for EP01-A06. Receive stock, then check Activity Log.

**Expected** — Category names and stock actions follow the selected language.

**Actual** — The category says “Housekeeping” and the stock action says “receipt” in the middle of a Kiswahili entry. This excludes brand names, free text and customer notes.

[Inventory](search-inventory.jpg) · [Media](search-more-media.jpg) · [Activity](search-more-activity.jpg)

**Suspected files** — `src/lib/catalogue/admin.ts`, `src/components/admin/CatalogueWorkspace.tsx` and `src/lib/admin/orders.ts`. The last uses the raw movement type when no reason is present.

#### L2. Some important links are hard to tap on a phone

**Reproduce** — At 390 pixels wide, scroll to Deliveries today on Overview. Open an order and look at the customer name and phone links.

**Expected** — The links give a finger enough space to open the intended record or call the right customer.

**Actual** — I measured order numbers at about 82 × 18 pixels, a customer link at 182 × 21 and the phone number at 99 × 21. The surrounding card is larger than the clickable link. The separate Call customer button is 48 pixels high and is easier to use. I saw no page-wide sideways scrolling.

[Overview](phone-overview.jpg) · [Order details](phone-order.jpg)

**Suspected files** — `src/components/admin/overview/Operations.tsx`, `src/components/admin/overview/operations.module.css` and `src/components/admin/orders/OrderDetail.tsx`.

#### L3. Zone and invitation errors ask staff to retry without showing a Retry button

**Reproduce** — Edit a delivery zone or add a staff member. Interrupt the save request before the server receives it.

**Expected** — Keep the draft and show a clear Retry action as Store Settings does.

**Actual** — Both forms kept the entries and said to try again. The buttons still read **Save changes** or **Add them**. Reusing the original button worked in a separate test with a new inactive zone and a test invite. The issue is clarity during recovery.

[Delivery zone](failure-zones.jpg) · [Invitation](failure-invite.jpg) · [Store Settings comparison](failure-settings.jpg)

**Suspected files** — `src/components/admin/zones/ZonesManager.tsx` and `src/components/admin/staff/StaffManager.tsx`.

## Orders and delivery dispatch

- The original local database had no `jojo_dispatch_order`. The repository defines it in [the delivery migration](../../../supabase/migrations/20261221100000_admin_delivery_and_audit.sql). I applied that file to an isolated copy of local Supabase and confirmed the local API exposed the function. I left the original database alone. This establishes a local version gap. Production was never queried.
- In Chromium I added one EP01-A06 to the storefront basket, selected Kariakoo and checked out. I found JU-000008 in Orders, opened it, confirmed it, started preparation, sent it for delivery, chose cash and completed it. The order survived reloads. SQL confirmed completed, paid, cash and both timestamps. [Completed order](order-completed.jpg)
- As Order Staff I marked demo order JU-900243 as postponed, with the items returned. After reload I chose **Send out again**. The database and the reopened page both showed it out for delivery again. [Failed delivery](delivery-failed.jpg) · [Rebooked](rebooked.jpg)

## Overview compared with the local database

I checked the seven days from 14 through 20 December 2026 in Tanzania time before the test checkout. I used direct counts and sums from the underlying tables, independent of the dashboard calculation.

| Measure | Overview | Local records |
|---|---:|---:|
| Revenue collected by payment date | TZS 6,026,130 in Daily trend, 6.0M on the card | TZS 6,026,130 |
| Delivery fees in those payments | TZS 88,000 | TZS 88,000 |
| Orders completed by completion date | 20 | 20 |
| Orders placed, excluding cancellations | 47 | 47 |
| Distinct website sessions | 4,055 | 4,055 |
| Sessions with an order | 6 | 6 |
| Conversion | 0.1% | 6 ÷ 4,055 = 0.14797%, which rounds to 0.1% |

For sessions I counted distinct session IDs in web events, with and without an order-placed event, before this audit's storefront visits. Tracking started on 19 December. The session totals cover only the recorded part of the week. These are local test figures.

## What I tested

I opened 26 destinations as Owner, Manager and Order Staff in English and Kiswahili at 390 × 844 and 1440 × 960. That made **312 browser visits** in Chromium with reduced motion. They included permission and missing-page screens. I recorded page headings, controls, browser errors and document width. I saw no unexpected browser or server errors during normal loads and no page-wide horizontal overflow. A page can load cleanly and still have the problems listed above.

| Area | What happened |
|---|---|
| Overview and Website Journey | Tested date presets, comparison, a custom range, reversed dates, chart controls, keyboard movement and journey filters. The date picker rejected reversed dates. The main figures matched the local records above. |
| Orders and order details | Tested search, status shortcuts, filters, paging, Undo, a private note and the delivery flow. I checked newest, oldest and highest value against the database for 25 rows each. Cancelling JU-998362 recorded the reason and released the reservation. |
| Order Issues | Submitted a report on the storefront for JU-000008. Order Staff opened it at 390 pixels, resolved it and reloaded to an empty list. [Received](issue-received.jpg) · [Resolved](issue-empty.jpg) |
| Products, product details and Inventory | Tested search, filter and sort controls, paging, details, show and hide, receiving stock, a stock count, archive and bring back. Visibility changes persisted after reload. H1 covers the dangerous retry case. |
| Cost Prices and Media Library | The owner downloaded the cost template. Media search, filters, paging and links to products worked. Order Staff saw no costs. |
| Customers and customer details | Searched names, tried filters and sorting, moved between pages, opened customer records and followed order links. |
| More, Activity Log and Reports | Opened navigation, filtered and paged through activity, reviewed stock entries and report links. The financial report was restricted for Order Staff. |
| Delivery Zones and Store Settings | Saved a zone name, added an inactive zone and checked the saved values. Saved an address, retried a failed save, discarded an edit and saw invalid phone input rejected. See H2, M1 and L3. |
| Team and account access | Signed in with all three roles, signed out and back in. Two invites reached the local test inbox. Changed the test role, deactivated it and reactivated it. One invited user set a password and reached the admin. The captured link pointed to the usual local service, so I changed only its port to use the isolated copy. |
| Website and Catalogue Sync | A website draft survived reload. I checked both local preview destinations, discarded the draft and tested publishing to the disposable shop. Sync history showed an empty state. No Google Sheets connection was used. |
| Other routes | Checked setup with an existing owner, sign-in, password recovery and setup, the staff-only component showcase and an unknown admin address. The showcase is a development reference and was excluded from the translation findings. |

### Navigation and permissions

- I followed selected links in the browser, then used Back and Forward. Searches survived returning to Orders, Products, Inventory, Media and Customers, including a Kiswahili phone order check. M1 is the exception for unsaved settings.
- I also checked the responses for internal admin addresses collected from visible links. All 199 owner destinations loaded. Of 122 Order Staff addresses, 121 loaded normally. The remaining one was the skip link on the deliberately opened, restricted Cost Prices page. That page correctly withheld the catalogue.
- Order Staff saw permitted customer order totals. I found no purchase costs or profit in the screens or checked page data, including a request for the profit view. A separate database check as Order Staff returned no product cost rows and denied access to the unit cost column on order items. Managers have financial access under the current permissions.

### Failures and limits

I interrupted local data requests for Overview, Reports, Website Journey, Orders, Order Issues, Products, Cost Prices, Inventory, Customers, Activity, Zones, Settings, Media, Website, Catalogue Sync and individual order, customer and product views. They showed recovery controls. I restored the connection and used Retry. I also interrupted saves for dispatch, product visibility, stock, website drafts, zones, invites and settings. These deliberate errors were separate from the normal page checks. Signing out during one shared test session interrupted other tabs. I repeated the affected saves with a fresh sign-in.

I exercised the main controls and list options. I did not test every button in every state or as every role. The link checks tested destinations. I did not verify every filter combination, import costs, replace media or logos, run a Google Sheets preview or sync, call customers, send WhatsApp messages or send external email. I did not test a new installation with no owner or every password expiry path. The phone checks used a simulated touch screen. These results cover the tested local version only.

## Cleanup and handoff

The original local database was read for the snapshot and verification. I used the repository's local setup script, built Next.js and served the app only on this computer at port 3039. Tests used a disposable copy of the local data with separate local sign-in, data access and test mail services. Only existing images were read from local storage.

I stopped the app and temporary services, deleted the database copy, test inbox and browser sessions, and verified that no audit server port was listening. The original database contained none of the audit's test order, receipt reference or invited accounts. It still needs the delivery migration before dispatch can be tested on that original stack.

Only this report and its screenshots changed in Git. No app code changed. No push, deployment, hosted database check or production change took place. After the stock fix, repeat H1 and confirm there is only one receipt even when the first reply is lost.
