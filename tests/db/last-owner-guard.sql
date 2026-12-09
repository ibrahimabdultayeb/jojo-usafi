-- Retired shared-data probe: temporarily disabling real Owners is not a
-- run-owned fixture operation, even inside a rollback transaction.
-- Backend must move tests/db/02-auth.test.ts's caller to an isolated database.
do $qa_blocked$
begin
  raise exception 'BLOCKED: last-Owner probe requires an isolated database';
end
$qa_blocked$;
