# ADM-FIXES · Owner review

19 December 2026 · Setup base `ab147d3` · Local Docker only

## What changed

| Item | Result | Code checkpoint |
|---|---|---|
| 8 · Catalogue sync | Last check, last actual sync attempt and last successful sync are independent. A failed check names the problem and says that nothing changed. | `9033d94` |
| 10 · Staff | Successful password sign-in and verified active staff sessions refresh the current account. Recent activity reads “Active now”. Older timestamps show minutes, hours or days. | `fe00706` |
| 12 · Activity | Expand a recorded update to compare old and new values and open a product by SKU. Old entries without paired values retain their original history and display the missing-details message. | `1e966eb` |
| 15 · Delivery zones | Save a new zone inactive. Review the fee and confirm Activate before customers can choose it. Cancel keeps it hidden. Existing zones retain their state. | `0e91a2d` |

Google token requests and reads have a 12-second deadline per attempt, including the response body. A transient connection error, timeout, rate limit or server failure permits one retry after 600 ms. Authorization and missing spreadsheet or tab errors have distinct messages. The client never automatically repeats a sheet write after an ambiguous result.

The activity timestamp uses the caller’s authenticated identity and database time. The app skips recent sessions and the database condition protects against concurrent writes within five minutes. This records verified requests. Leaving a tab idle does not send a heartbeat.

Product, zone and shop settings updates now append changed fields in the same database transaction. The trigger compares actual values, skips unchanged fields and captures prices, offers, visibility, low-stock thresholds, flags, zone fees and settings. Stock movements continue to use the inventory ledger. Product names are resolved from the current catalogue. Existing events are never rewritten.

## Migration for the Lead

1. Integrate the code and the single migration `supabase/migrations/20261220100000_admin_activity_and_zones.sql`. Check that its version is unique and that earlier migrations are already applied in order.
2. Review the pending migration list with the normal release process. Apply this migration once through the approved Supabase migration runner **before releasing the application code**. The new app relies on the database trigger for audit writes. Pause product edits during cutover to avoid duplicate events from the older writer. Do not reset any hosted database.
3. Verify authenticated execution of `jojo_touch_staff()`, the three update triggers and the inactive zone default and insert policy. Refresh the schema snapshot once the migration is applied. Verify one reviewed change in a safe test environment before sign-off.
4. If a rollback is needed, coordinate the app and database writers. Preserve the append-only ledger, including events created during the release.

## Verification

| Check | Outcome |
|---|---|
| Local Docker reset and `npm run test:db:local` | 337 passed, 4 skipped, 0 failed. Two real-sheet inspection cases, one real-sheet detail case and the deferred legacy checkout removal case were skipped. |
| New database cases | Verified caller-only activity writes, anonymous refusal, repeat throttling, compact attributed diffs and the separate activation requirement. Verified the inactive default alongside the existing fee check. |
| TypeScript and ESLint | `npm run typecheck` and `npx --no-install eslint src` passed. |
| Offline tests | 890 passed, including a fake Google transport, independent sync status, five-minute boundaries, old UUID resolution and changed-value formatting. |
| Translation and schema | `npm run i18n:check` passed for 600 keys. `npm run schema:check` passed. |
| Production build | `npm run build` passed with local Supabase settings. The SEO check omitted structured data for one intentionally invalid-price fixture in both languages. |

The first database run classified four new test-product audit events as real history because the existing fixture check recognized lowercase keys. The regression check now also recognizes the exact run-owned product UUID and uppercase SKU together. The fresh rerun passed the unchanged-history comparison. No event was deleted or edited.

## Browser evidence

Playwright Chromium used a local production server, real local password sign-in and synthetic records. Five JPEGs total 248,858 bytes.

- [Catalogue sync](sync.jpg) shows a seeded successful sync followed by a timed-out dry run. No Google account was connected. The browser verified the two outcomes independently.
- [Staff](staff.jpg) shows the current account marked “you” and “Active now”. The database timestamp advanced after sign-in, stayed unchanged during an immediate visit and refreshed after simulated inactivity.
- [Activity](activity.jpg) shows the changed price and Featured flag after a local authenticated product update. The expanded row linked to the expected SKU.
- [Create a zone](zone-new.jpg) and [review activation](zone-activate.jpg) show the mobile steps. Browser and database assertions verified inactive creation, cancellation without activation, then confirmed activation. The zone list fitted 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels.

## Limits and handoff

The shared Docker stack changed after the passing run. A later browser pass found zero profiles and a different latest migration, so it stopped before creating the legacy fixture. The old UUID lookup and missing diff are covered by offline tests. The older-entry message and wider cross-page motion sweep remain unverified in the browser. The original proofs reflect the passing local build. No hosted database, live Google Sheet, Vault or deployment was used.

The Lead should apply the migration with the corresponding release and confirm the legacy disclosure and Google connection in the intended environment.
