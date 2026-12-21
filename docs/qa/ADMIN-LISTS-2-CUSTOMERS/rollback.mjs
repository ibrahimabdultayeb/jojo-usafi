// Rollback rehearsal in the private AL2C stack: drop the three readers with rollback.sql,
// prove S8 and the tables still answer, re-apply the migrations, prove the readers answer again.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { login, sql } from "./local.mjs";

const names = ["jojo_customer_page", "jojo_customer_rhythm_page", "jojo_activity_page"];
const files = ["20261222190000_paged_customers.sql", "20261222191000_paged_customer_rhythm.sql", "20261222192000_paged_activity.sql"];
const present = () => Number(sql(`select count(*) from pg_proc where proname in (${names.map(n => `'${n}'`).join(",")})`));
const { client: owner } = await login("owner");
const counts = () => sql("select count(*) || '/' || (select count(*) from orders) || '/' || (select count(*) from order_events) from customers");
const before = counts();
const rhythm = async () => (await owner.rpc("jojo_customer_rhythm").throwOnError()).data.customers.length;
const regulars = await rhythm();
assert.equal(present(), 3);

sql(readFileSync(new URL("rollback.sql", import.meta.url), "utf8"));
assert.equal(present(), 0);
assert.equal(await rhythm(), regulars, "S8 changed");
assert.equal(counts(), before, "data changed");
const gone = await owner.rpc("jojo_customer_page", {});
assert.equal(gone.error?.code, "PGRST202", "the dropped reader still answers");
const grants = sql("select has_function_privilege('authenticated','public.jojo_customer_rhythm()','execute')::text || '/' || has_function_privilege('anon','public.jojo_customer_rhythm()','execute')::text");

for (const file of files) sql(readFileSync(new URL("../../../supabase/migrations/" + file, import.meta.url), "utf8"));
assert.equal(present(), 3);
await new Promise(resolve => setTimeout(resolve, 1500));
const back = (await owner.rpc("jojo_customer_page", { p_per: 10 }).throwOnError()).data;
assert.equal(back.rows.length, 10);
const privileges = sql(`select string_agg(p.proname || ':' || has_function_privilege('authenticated', p.oid, 'execute') || '/' ||
  has_function_privilege('anon', p.oid, 'execute') || '/' || has_function_privilege('service_role', p.oid, 'execute') || '/' || p.prosecdef, ' ' order by p.proname)
  from pg_proc p where p.proname in (${names.map(n => `'${n}'`).join(",")})`);
for (const entry of privileges.split(" ")) assert.match(entry, /:true\/false\/false\/false$/, entry);
const result = {
  dropped: names, s8AfterDrop: regulars + " regular customers, unchanged", dataAfterDrop: "customers/orders/events " + before + ", unchanged",
  droppedReaderAnswer: "PGRST202 (function not found)", s8Grants: "authenticated/anon " + grants,
  reapplied: "all three; jojo_customer_page answered 10 rows", privileges: "authenticated only, invoker rights: " + privileges,
};
console.log(result);
writeFileSync(new URL("rollback.json", import.meta.url), JSON.stringify(result, null, 2) + "\n");
