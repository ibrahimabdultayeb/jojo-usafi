# BE-16 - zero opening stock through the official ledger

Status: implemented and tested OFFLINE; CLI has NOT been run against hosted or local Supabase.
Branch: granular/jojo-backend-a8abb4. Setup merged by fast-forward to df889bc.
Early checkpoint: aa0929b. Final implementation commit is supplied in the handoff.

## Outcome and files

- scripts/zero-opening-stock.mjs: Owner-authenticated stock count, count-only dry-run stdout,
  reservation skipping, complete scans and final stock/ledger verification.
- src/lib/admin/zero-opening-stock.test.ts: 18 offline tests with an in-memory fake client.
- docs/qa/BE-16/: report and final typecheck/tests/lint logs.
- brain/STATE.md: short handoff checkpoint.
- No migration, application UI, stock table, movement or hosted configuration was changed.

The reported 201 rows and 233 historical movements are Owner-provided context, not live
observations made by this worker. The script scans all rows instead of hardcoding 201.

## Official path and exact restrictions

The stock-count handler is src/lib/admin/actions.ts, countStockAction (not a separate
inventory*.ts module). ProductEditor calls it. It calls:

```text
jojo_count_stock(p_product_id, p_counted, p_reason)
```

Definition: supabase/migrations/20260909140000_commerce.sql.
The RPC checks catalogue permissions, locks the main inventory row, computes
delta = counted - on_hand, updates the balance and inserts a stock_count movement
in the same transaction. A matching count returns changed=false without a movement.
The ledger actor is jojo_admin_id(), resolved from auth.uid() to the active
admin_profiles row. actor_admin_id is that profile ID, not the Auth user ID.

The script signs in using the anon key plus OWNER_EMAIL/OWNER_PASSWORD and checks the
linked profile is active and role=owner. Managers are rejected by this script even
though the underlying RPC permits them. It never supplies a forged actor or uses
a service-role client. The same signed-in client calls every count.

Exact reason:
Launch opening stock reset to 0 (Owner approved 14 Dec 2026)

Zero is supported. The SQL rejects negative counts, empty reasons and counts below
reserved. Its reservation error is:
"Counted 0 but N are already promised to orders. Cancel or complete those first."
The script DOES NOT cancel, complete, un-reserve or alter orders. It skips/list rows
with reserved>0, including reservations arriving between its preflight and RPC lock.

The RPC hardcodes location_code='main' and takes no location parameter. Nonzero,
unreserved rows at another location are reported as unsupported and left alone;
they prevent final success. No alternative adjustment/direct-write fallback exists.

BE-01 migration 20261209120000_lifecycle_write_boundary.sql revokes direct inventory
mutations. The script has no table insert/update/upsert/delete methods, including
on inventory_movements; all movements come from the official transaction.

## Behaviour and verification

1. Validate arguments/configuration, authenticate and verify an active Owner profile.
2. Read ALL inventory and inventory_ledger_check rows using exact counts, stable
   product/location order and pagination. Reject errors, incomplete scans, duplicates,
   empty results, invalid quantities and drift. Cross-check ledger sums and row keys.
3. Report eligible row count and total units to remove. Reserved rows are excluded
   from these two numbers; separate counts describe reservations/unsupported locations.
4. Apply mode rechecks each eligible row and calls the official RPC with count=0.
   Rows already zero create no RPC call or movement. Reservations are skipped.
   A non-reservation RPC failure stops further counts; known permission/constraint/
   missing-RPC conditions are reported without leaking raw API errors.
5. Re-read all inventory and the reconciliation view. Success requires the same row
   identities, zero on_hand AND reserved on every row, no drift, and no RPC failure.
   An incomplete reset exits 1 and lists remaining rows; it cannot claim success.
6. Sign out only this script's session with scope=local. Session persistence and
   automatic refresh are disabled. No password/token is printed or written to disk.

Existing drift is a blocker, not something count-to-zero repairs. Algebraically the
same count delta changes both running balance and ledger, so an existing difference
remains. The preflight refuses it before any stock change.

Each count is atomic; the ENTIRE reset is not one transaction. A later error can leave
earlier counts committed. Rerunning against verified, unchanged stock is idempotent.
Coordinate a quiet stock/order window: concurrent writes can invalidate verification,
and the result only describes the completed scan, not future customer activity.
The script does not reset/decrease the movement history or invalidate the storefront
catalogue cache (normal cache expiry remains relevant).

## Exact commands for Lead

From this worktree/repository root, with the intended target already verified:

```powershell
node scripts/zero-opening-stock.mjs --dry-run
node scripts/zero-opening-stock.mjs
```

Required environment names:
- SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL).
- SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), legacy anon JWT.
- OWNER_EMAIL and OWNER_PASSWORD for the real active Owner.

Service-role/secret keys are explicitly refused; no service-key fallback.
Use the existing secure environment injection, with Granular's project-scoped Vault
if Lead needs credential setup. This worker did not read Vault credentials.
Do not put passwords in command text, logs, source, reports or shell history.
No .env file is loaded automatically. HTTP is permitted only for loopback targets
such as http://127.0.0.1:54321; remote targets require HTTPS.

Dry-run signs in and reads but does not count stock. stdout contains JSON counts ONLY.
The explicit requirement to list skipped rows is met on stderr using product_id,
location_code, reservation quantity and a fixed reason; no email/password/token appears.
Apply stdout adds changed count, remaining count, ledger_drift and verified.
Exit 0 in dry-run means a successful inspection, NOT that launch stock is already zero.
Apply exit 0 requires verified=true. Read/auth/ledger errors and incomplete apply exit 1.

## Fresh verification

| Command | Result |
| --- | --- |
| npx tsc --noEmit | PASS, exit 0 |
| npm test --silent | PASS, 792 tests / 69 files; includes 18 BE-16 cases |
| npm run lint | PASS, exit 0 |
| git diff --check | PASS |

An initial TypeScript inference issue around a throwing JavaScript helper was fixed
by declaring its never return type; these are final passes. Adjacent logs record them.

Tests cover count totals, exact reason, signed-in Owner path, idempotence, zero rows,
reserved skips, two reservation races, unsupported locations, denied/inactive accounts,
auth/read errors, drift before/after, empty-result refusal, pagination beyond one page,
final quantities independent of the RPC response, safe RPC errors and anon-key checks.
A source contract assertion confirms the SQL actor and movement fields. Fake-client
actor records demonstrate intended orchestration, NOT live database actor evidence.

No hosted Supabase, Sheets, Vault, deployment or local-stack mutation was performed.
docs/qa/LOCAL-DB/REPORT.md was read; its historical local passes were not rerun or
claimed as evidence here. No real opening stock has been changed by this task.

SDK reference checks: [password sign-in](https://supabase.com/docs/reference/javascript/auth-signinwithpassword),
[RPC](https://supabase.com/docs/reference/javascript/rpc), and
[changelog](https://supabase.com/changelog.md). Project SQL is authoritative for the
custom stock RPC and actor semantics.

Next: Lead reviews the commit, runs dry-run against the verified intended target, reviews
skipped/unsupported rows, then applies in a quiet inventory window and retains output.
