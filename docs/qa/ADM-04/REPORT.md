# ADM-04 — private order staff notes
Migration: `20261210142147_order_staff_notes_private.sql`.
Merged `setup/granular-workspace-2026-12-09` cleanly; implementation checkpoint: `c89799b`.
Moved exact non-empty legacy notes into staff-only RLS rows; dropped `orders.staff_note`; retained WhatsApp column grant.
Session-only app add/edit/cancel/clear retains the 2,000-character limit; timestamp comparisons and insert-only adds refuse conflicting writes.
Updated types by hand (existing generator is cloud-only), local schema snapshot, schema checker and regression tests; added Last edited time.
Local migration rehearsal PASS: reproduced customer leak, verified exact backfill and customer denial, then rolled back; fresh local migration reset PASS.
`npm run test:db:local`: 326 passed, 0 failed, 4 existing skips; includes own-order customer denial, staff CRUD/conflicts/limit and anon denial.
Final typecheck, full unit suite (755 passed), build and schema:check PASS; lint PASS on retry after deleting two temporary editing scripts.
Evidence: `schema.json` and `results.json`; no browser E2E or screenshot assertions were run. Local preview: http://127.0.0.1:3014/admin/orders.
Before shared-dev apply: check `select count(*) from public.orders where char_length(staff_note) > 2000;` — must be zero; overlength notes abort without truncation.
Coordinate migration and app deployment: old app queries fail after column removal. Migrated edit times use orders.updated_at; historical authors remain null.
No shared/cloud database was contacted or changed. Next: review and apply to shared development when ready.
