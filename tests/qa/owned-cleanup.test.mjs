import test from "node:test";
import assert from "node:assert/strict";
import { newFixtureRun } from "../../scripts/lib/run-fixtures.mjs";
import { renderOwnedCleanup } from "../../scripts/lib/owned-cleanup-sql.mjs";

const id = "12345678-1234-4123-8123-123456789012";
test("cleanup SQL is exact ID plus run marker, transactional, with no implicit cascades or restore", () => {
  const run = newFixtureRun();
  const sql = renderOwnedCleanup(run, [{ table: "customers", id, column: "notes", marker: run.marker }]);
  assert.match(sql, /^begin;/);
  assert.match(sql, /commit;\s*$/);
  assert.match(sql, /where id = \$1 and %I = \$2 for update/);
  assert.match(sql, /pg_constraint/);
  assert.match(sql, /no cascade permitted/);
  assert.match(sql, /row_count/);
  assert.doesNotMatch(sql, /phone|like |disable trigger|set on_hand|set reserved/i);
});
test("cleanup refuses forged receipts, cross-run markers, duplicate IDs and SQL injection", () => {
  const run = newFixtureRun();
  const good = { table: "customers", id, column: "notes", marker: run.marker };
  for (const change of [
    { table: "shop_settings" }, { column: "phone_e164" }, { id: "x';drop table orders;--" },
    { marker: newFixtureRun().marker }, { table: "__proto__" },
  ]) assert.throws(() => renderOwnedCleanup(run, [{ ...good, ...change }]), /cleanup.receipt/);
  assert.throws(() => renderOwnedCleanup(run, [good, good]), /cleanup.receipt/);
  assert.throws(() => renderOwnedCleanup(run, []), /cleanup.empty/);
  assert.throws(() => renderOwnedCleanup({ ...run, runId: "../other" }, [good]), /cleanup.run/);
});
