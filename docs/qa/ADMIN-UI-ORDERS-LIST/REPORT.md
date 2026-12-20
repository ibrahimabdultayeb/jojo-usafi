# Orders list

The list now uses a single responsive row, with a quiet Open link on every order. Only Start preparing and Send out for delivery can make changes here. Customer calls, payments, failed delivery retries and cancellation stay in the order. The detail page was untouched.

**One verification limit remains.** Local Supabase did not expose the existing `jojo_dispatch_order` function. Dispatch reached the authorised server action, which returned a failure and left the test order in Preparing. A read of the local REST schema confirmed that dispatch was absent and `jojo_advance_order` was present. The repository already defines dispatch in `20261221100000_admin_delivery_and_audit.sql`. I did not run a migration, reset the database or bypass the dispatch checks. A successful dispatch still needs verification on a local stack with that function.

## Screenshots

Signed-in Chromium using the production build on port 3016 and local Supabase at 127.0.0.1:54321. Search was set to DEMO to keep the captures limited to demonstration orders. The page count includes all orders. No horizontal overflow was measured in the document or cells in these ten views. The first phone card was 177 px in English and 193 px in Kiswahili, allowing the name, phone, zone and total to wrap. The wide list stops at 1,600 px.

| View | English | Kiswahili |
|---|---|---|
| 390 × 844 | [Phone](en-390.jpg) | [Phone](sw-390.jpg) |
| 1440 × 900 | [Expanded](en-1440-open.jpg) · [Collapsed](en-1440-rail.jpg) | [Expanded](sw-1440-open.jpg) · [Collapsed](sw-1440-rail.jpg) |
| 2560 × 1440 | [Expanded](en-2560-open.jpg) · [Collapsed](en-2560-rail.jpg) | [Expanded](sw-2560-open.jpg) · [Collapsed](sw-2560-rail.jpg) |

## Action checks

| Check | Observed result |
|---|---|
| [Before](undo-before.jpg) · [Undo available](undo-fuse.jpg) · [After Undo](undo-after.jpg) | Zero requests after waiting past five seconds. JU-998361 stayed Confirmed. |
| [Failure and Retry](failure.jpg) | The first request started after 5,057 ms. An intercepted 503 showed Try Again. Retry made a real local write and the same page updated to Preparing. |
| [Before](flush-before.jpg) · [During countdown](flush-fuse.jpg) · [Returned to list](flush-after.jpg) | Opening JU-998362 sent one request in 61 ms. HTTP 200 and a database read confirmed Preparing. |
| Page hidden | Simulated visibility change and pagehide together sent one request in 4 ms. The test intercepted the request to avoid another write. |
| Send out for delivery | The real navigation flush started in 59 ms. HTTP 409 from the missing local function. No dispatch was recorded. |
| Keyboard and filters | Enter and Escape started and undid a Kiswahili action with writes blocked. Search, [no matches](filtered-empty.jpg), clear, stage, amount sort and page 2 passed. |

Only JU-998361 and JU-998362 were created and advanced for this test. Both are local DEMO fixtures left in Preparing. No existing orders or staff passwords were changed. No messages or emails were sent.

## Implementation and checks

- The shared PageHeader, StatusChip, FuseButton and SwipeToast are used without kit edits. The stage arcs are 35%, 60% and 85%. The existing filter panel preserves multiple selections, and shortcuts cover common filters. All new colours use tokens. The list query has no issue title, so the mockup's late-delivery issue annotation is omitted.
- The kit pauses the five-second countdown on hover or focus. A list-owned deadline protects pending clicks when filtering or paging removes a row. Leaving or hiding flushes immediately. The same-origin JSON endpoint uses keepalive and delegates both targets to advanceOrderAction with its staff permission and database checks. Foreign origins were rejected. Browser shutdown or network loss cannot guarantee delivery or a visible toast once the document is gone.
- TypeScript, ESLint, translation checks, 1,098 tests in 115 files and the production build passed. Five focused tests cover permitted steps, Undo, expiry after unmount, navigation and failure with Retry. The existing first-order empty state and route error boundary were retained. They were not forced on the shared local database.
