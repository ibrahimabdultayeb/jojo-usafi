// Loads the synthetic fixture into the private AL2C stack once, then prints a summary.
import { readFileSync } from "node:fs";
import { sql } from "./local.mjs";
if (sql("select count(*) from customers") === "0") sql(readFileSync(new URL("fixture.sql", import.meta.url), "utf8"));
console.log(sql(`select json_build_object('customers',(select count(*) from customers),'orders',(select count(*) from orders),
  'events',(select count(*) from order_events),'stock',(select count(*) from inventory_movements),
  'audit',(select count(*) from audit_events))`));
