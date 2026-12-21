// Drops (rollback.sql) and re-applies this step's migrations in the private AL2C stack.
import { readFileSync } from "node:fs";
import { sql } from "./local.mjs";
const files = ["20261222190000_paged_customers.sql", "20261222191000_paged_customer_rhythm.sql", "20261222192000_paged_activity.sql"];
sql(readFileSync(new URL("rollback.sql", import.meta.url), "utf8"));
for (const file of files) {
  sql(readFileSync(new URL("../../../supabase/migrations/" + file, import.meta.url), "utf8"));
  console.log("applied " + file);
}
console.log(sql("select string_agg(proname || ':' || (position('DEMO · ' in prosrc) > 0 or position(' — ' in prosrc) > 0 or proname = 'jojo_customer_rhythm_page'), ' ') from pg_proc where proname in ('jojo_customer_page','jojo_customer_rhythm_page','jojo_activity_page')"));
