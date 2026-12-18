# AUDIT-1 · Jojo Usafi

Interim checkpoint · 1 P1 and 4 P2

## Storefront

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|S1|P2|Live stock|/shop|390|Scroll to sold-out label below first product|4.5:1 text|Axe measured 4.34:1 for 12px text (#62748e on #f1f5f9).|shop.jpg|src/components/product/ProductCard.tsx|

## Checkout

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|C1|P2|Main receipt|/checkout|390|Fill a valid cart and submit from the bottom of the form|See confirmation and order number|The receipt renders above the viewport. The screen lands in the footer with no visible confirmation.|receipt.jpg|src/views/CheckoutView.tsx|

## Admin shell

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|H1|P2|Main search|/admin/more/staff|390|Open as Owner and read top search prompt|4.5:1 text|Axe measured 4.34:1 for the 14px prompt on pale grey. Also present on Products and Customers.|staff.jpg|src/components/admin/AdminShell.tsx|

## Admin pages

| ID | Severity | Area | Route | Width | Steps to reproduce | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|---|---|
|A1|P1|Main orders and overview-in-progress|/admin/orders and /admin|All five|Open as Owner on current local Docker schema|Orders and KPIs load|Server exception, digest 3645498979 on Orders. Main selects orders.staff_note, absent locally. Local code/schema mismatch only.|orders.jpg|src/lib/admin/orders.ts:32|
|A2|P2|Main team|/admin/more/staff|390|Open as Owner with long fixture emails|Cards fit and controls stay in view|545px document, 155px of horizontal overflow. Emails and role controls extend past right edge in both motion modes.|staff.jpg|src/components/admin/staff/StaffManager.tsx|

## Coverage and limitations

Live GET-only and local main e575e1c. Setup comparison pending.
