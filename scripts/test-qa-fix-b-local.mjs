// Disposable Docker only. Exercise the migration and fixtures without committing
// DDL, changing the order sequence or resetting the shared catalogue/demo.
import { readFileSync } from "node:fs";
import { localStatusEnvironment } from "./lib/local-db-environment.mjs";
import { assertLocalContainers } from "./lib/local-db-containers.mjs";
import { localSql } from "./lib/local-db-sql.mjs";

const env = localStatusEnvironment();
assertLocalContainers(env);
process.env = env;
const read = path => readFileSync(new URL(path, import.meta.url), "utf8").trim();
const migration = read("../supabase/migrations/20261221100000_admin_delivery_and_audit.sql");
const test = read("../tests/db/qa-fix-b.sql");
const body = migration.match(/^begin;([\s\S]+)commit;$/i)?.[1];
if (!body || /^(begin|commit|rollback|end transaction);/im.test(body + "\n" + test)) {
  throw new Error("Expected a single migration transaction and a rollback-only test.");
}
const summary = `select count(*) as orders, count(*) filter (where channel = 'demo') as demo,
 (select count(*) from public.inventory_ledger_check where matches) as balanced,
 (select count(*) from public.inventory_ledger_check where not matches) as mismatches,
 to_regprocedure('public.jojo_dispatch_order(uuid,uuid,timestamptz)') is not null as installed
 from public.orders;`;
try {
  console.log(localSql(`\\set ON_ERROR_STOP on
${summary}
begin;
set local lock_timeout = '2s';
set local statement_timeout = '12s';
set local plpgsql.check_asserts = on;
select to_regprocedure('public.jojo_dispatch_order(uuid,uuid,timestamptz)') is null as pending \\gset
\\if :pending
${body}
\\endif
${test}
rollback;
${summary}`));
} catch (error) {
  console.error(error.stderr?.toString() ?? error.message);
  process.exitCode = 1;
}
