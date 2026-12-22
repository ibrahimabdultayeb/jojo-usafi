# Checkout bar fixes · T4 and T5

**T4** — At 768×1024 the centre of Place Order used to open All Products. Cart had the same fault at 844×390. Both use one bar, now mounted outside the main page layer, above the footer and below the header and overlays. The product Add bar and mobile dock already cleared the footer. They needed no change.

**T5** — Editing Details or Delivery from Payment now gives both buttons the same wording and action in English and Kiswahili. Only Payment offers Place Order. Edits and the selected area survived rotation at Payment.

## Before and after

| Screen | Before | After |
| --- | --- | --- |
| Payment · 768×1024 | [All Products takes the tap](before-payment.jpg) | [Place Order receives it](after-payment.jpg) |
| Cart · 844×390 | [Returns overlaps Checkout](before-cart.jpg) | [Checkout is clear](after-cart.jpg) |
| Edit Details · 768×1024 | [Conflicting actions](before-details.jpg) | [Both continue to Delivery](after-details.jpg) |
| Edit Delivery · 768×1024 | [Conflicting actions](before-delivery.jpg) | [Both continue to Payment](after-delivery.jpg) |

## Verification

**Two centre taps, two local orders.** At 390×844 in English, JU-000014 took the order count from 275 to 276. At 768×1024 in Kiswahili, JU-000015 took it to 277. Each receipt matched exactly one row on two reads. Both test orders remain in local Supabase at `127.0.0.1:54321`.

- Tested 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024 and 834×1194 with one and four products in each language. Repeated both edits and rotation in all 28 combinations.
- Scrolled the full footer in 16 px steps, including 16 extra Cart runs with the footer expanded. All 67,665 centre, edge and corner checks with `elementFromPoint` landed inside the visible bars. Cart hides its bar when the regular Checkout link is in view.
- Checked the form connection, tab order, 68 px reserve, one-bar rule and keyboard hiding. The menu, cart drawer, search, language dialog and area list opened above the bar.
- No mobile bars at 1024×768, 1024×1366, 1280×800 or 1440×960. The 1024×768 Checkout screenshots matched byte for byte.

The production build, typecheck, translation check, 1,689 unit tests and [three browser regressions](checkout.test.mjs) passed. ESLint found 12 warnings outside the changes and no errors.

Used Chromium touch emulation and simulated keyboard resizing. Physical devices were untested. The local server on port 3404 was stopped. No live visits, push or deployment.
