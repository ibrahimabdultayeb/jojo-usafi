# AUDIT2-C | Contact and order reports

19 December 2026 · Local verification only · Application code through `f760fb5`

## Customer experience

- At `/contact` and `/sw/contact`, the report form leads when there is no published phone, WhatsApp or email. The page omits unset channels and addresses. The receipt links to the form.
- The existing returns policy still asks for a report within **24 hours of delivery**. The database accepts reports for orders placed within **14 days**. These clocks differ. A delivery more than 14 days after placement cannot use this form successfully. Publish a direct channel for those cases.
- The form asks for the order number, the phone used at checkout, the problem type and a message of up to 1,000 characters. A neutral response confirms submission only. A mismatch, expired order or exceeded limit creates no issue. Connection errors show a retry message.
- Footer links are 15px with explicit word spacing. Only configured profiles appear, in Instagram, Facebook, TikTok order. No official profile URLs were supplied or assumed.

## Staff access and limits

**Operations → Order issues** lists open reports oldest first. The sidebar badge counts open reports. Owners, Managers and Order staff can follow the order link and resolve reports. The order keeps the history. The database records who resolved an issue and when. Staff cannot edit the message or reopen a report. Customers have no direct table access.

**Store settings → Social links** lets an Owner or Manager save HTTPS links on the matching platform domain, with or without www. Clearing a field hides its icon. Managers use a dedicated function with a version check. The existing business and reservation settings remain Owner-only.

The reporting function normalizes Tanzanian mobile numbers and order numbers before matching. It accepts up to three reports per order per Dar es Salaam calendar day. A shared database counter limits all submissions, including invalid matches, to 300 per minute. This is a global cap. Heavy traffic can suppress genuine reports until the next minute. The original tracking function is unchanged. No email or WhatsApp notifications were added. Staff should monitor the queue.

## Applying the migration

1. Lead reviews the integrated branch and confirms the intended target and pending migration list. The local baseline ended at `20261218120000_dashboard.sql`.
2. Before deploying the application, use the project's normal migration process to apply **`supabase/migrations/20261219090000_contact_and_order_issues.sql`** once. It uses the existing private schema and staff helpers. Never reset a hosted database.
3. Check the new columns, staff resolution permissions, anonymous reporting grant and restricted social write function. Refresh generated types and the saved schema snapshot after application. The current types and offline contract describe the pending migration.
4. Deploy the matching application after review. An Owner can enter contact information and confirmed profile URLs. Confirm the public links in both languages. Verify issue handling with authorized test data in a development environment.
5. The product-page worker can call `getProductDetails(productId, locale)` from `src/lib/catalogue/product-details.ts`. Benefits, directions and safety are nullable per locale under the existing description policies. No product claims were populated. ProductView, ProductCard, ShopView and search were left to their owners.

## Local verification

| Check | Result |
| --- | --- |
| Docker reset and `npm run test:db:local` | 334 passed, 4 skipped, 0 failed. Includes invalid matches, expiry, concurrent cap, privacy, staff resolution, invalid hosts and stale settings. |
| Additional rolled-back SQL check | Attempt 301 suppressed, positive control accepted. Anonymous product detail columns readable under existing policies. No fixture social links remained. |
| Unit tests | 866 passed across 80 files |
| TypeScript, ESLint on src, schema check, EN/SW parity | Passed. 587 translation keys. |
| Local production build | Passed using loopback Supabase. |
| Chromium and targeted axe checks | EN at 390 and 1440px, SW at 390px. No contrast, label, link-name or button-name violations in the form and footer. |

Playwright submitted a matching local order in English and a non-matching order in Kiswahili. The Owner saw the report. Order staff opened the order and resolved the issue. Manager saved three temporary profile links. The footer showed the expected order, accessible names and new-tab protection. The temporary links were removed. This was local fixture testing, with no hosted database access or deployment.

**JPEG proofs** · [English](contact-en.jpg) · [Kiswahili](contact-sw.jpg) · [Staff queue](open-issues.jpg) · [Footer with test profiles](footer-fixture.jpg)
