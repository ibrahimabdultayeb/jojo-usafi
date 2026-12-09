import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../../../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const cleanup = read("supabase/dev-only/01_qa_owned_cleanup.sql");
test("dev-only contract is absent from automatic migration discovery", () => {
  for (const f of readdirSync(new URL("supabase/migrations/",root))) {
    assert.doesNotMatch(read("supabase/migrations/"+f), /create (?:or replace )?function public\.qa_/i);
  }
});
test("cleanup refuses unconfirmed, partial, duplicate, changed and cross-run receipts", () => {
  for (const invariant of [
    "cleanup.incomplete-or-duplicate", "cleanup.unconfirmed", "cleanup.marker",
    "cleanup.row-changed", "run_id = r.run_id", "count(distinct",
    "current_row is distinct from rec.snapshot", "cleanup.creation-binding",
  ]) assert.ok(cleanup.includes(invariant), invariant);
  assert.match(cleanup,/when 'products' then t := 'public.products'::regclass; col := 'sku'/);
  assert.doesNotMatch(cleanup,/execute[^\n]*(?:p|j)->>/i);
});
test("cleanup never exempts append-only history or implicit dependencies", () => {
  assert.match(cleanup,/cleanup.order-ledger-treatment-required/);
  assert.match(cleanup,/cleanup.unsupported-dependency/);
  assert.match(cleanup,/cleanup.dependency-remains/);
  assert.match(cleanup,/for child in execute[\s\S]*for update/);
  assert.doesNotMatch(cleanup,/disable trigger|session_replication_role|truncate|delete from public\.(order_events|inventory_movements)/i);
  assert.ok(cleanup.indexOf("Validate the entire journal") > cleanup.indexOf("cleanup.dependency-remains"));
});
test("server lease binds immutable Storage identity and receipts are trigger-created", () => {
  for (const x of ["o.id <> r.object_id", "r.object_version", "r.lease_metadata",
    "create unique index qa_one_active_run", "after insert on jojo_private.checkout_attempts",
    "after insert on public.customers", "after insert on public.delivery_zones",
    "after insert on public.products", "qa.development-installation-required"]) {
    assert.ok(cleanup.includes(x), x);
  }
  assert.match(cleanup,/revoke all on all tables in schema jojo_qa/);
  assert.match(cleanup,/revoke all on all functions in schema jojo_qa/);
  assert.match(cleanup,/public.qa_owned_cleanup\(jsonb\)[\s\S]*from public, anon, authenticated/);
});
test("all dev-only definer functions pin an empty search path", () => {
  const definitions = cleanup.split(/create function /i).slice(1);
  for (const definition of definitions) {
    assert.match(definition.slice(0,definition.indexOf("as $$")), /set search_path = ''/);
  }
});
test("static checker adapter includes dev SQL without writing or contacting a DB", () => {
  const s = read("docs/qa/BE-09/sql-check.mjs");
  assert.match(s,/files\.map/);
  assert.match(s,/schema-lf-diagnostic/);
  assert.doesNotMatch(s,/writeFile|execSync|fetch\(|createClient/);
});
