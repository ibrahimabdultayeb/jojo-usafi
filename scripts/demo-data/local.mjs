// Disposable Docker only. Do not read project .env files or accept a target.
import { localStatusEnvironment, localFetch, assertLocalEnvironment } from "../lib/local-db-environment.mjs";
import { assertLocalContainers } from "../lib/local-db-containers.mjs";
import { localSql } from "../lib/local-db-sql.mjs";
import { seedLocalCatalogue } from "../lib/local-db-catalogue.mjs";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const env = localStatusEnvironment();
assertLocalContainers(env);
process.env = env;
assertLocalEnvironment();
globalThis.fetch = localFetch();

export const sql = query => localSql("\\pset pager off\n" + query);
export const client = key => createClient(env.NEXT_PUBLIC_SUPABASE_URL, key,
  { auth: { persistSession: false, autoRefreshToken: false } });
export const db = client(env.SUPABASE_SERVICE_ROLE_KEY);

switch (process.argv[2]) {
  case "prepare": {
    sql(`do $$ begin
      if exists(select from public.orders) or exists(select from public.products)
        or exists(select from public.delivery_zones) or exists(select from public.admin_profiles)
      then raise exception 'Fresh local reset required'; end if;
    end $$;`);
    await seedLocalCatalogue(db);
    // Local placeholders from supabase/seed.sql. Use the schema's delivery fee.
    console.log(sql(`
      insert into public.delivery_zones (slug,name,notes)
      select lower(z), z || ' (local)', 'LOCAL TEST ONLY' from
        unnest(array['Upanga','Mikocheni','Masaki','Kariakoo']) z;
      select public.jojo_place_order_attempt(gen_random_uuid(),jsonb_build_object(
        'items',jsonb_build_array(jsonb_build_object('sku',sku,'quantity',1)),
        'customerName','Rehema Mushi','phoneE164','+255712340098','zoneSlug','upanga',
        'address','Plot 17, Upanga','paymentPreference','cash_on_delivery','locale','en')) ->> 'order_number' as control_order
      from public.product_shelf where available>1 order by available desc, sku limit 1;
      select count(*) as public_products from public.product_shelf;
    `));
    break;
  }
  case "seed":
  case "remove":
    console.log(sql(readFileSync(process.argv[2] === "seed" ? "tmp/demo-seed.sql" : "scripts/demo-data/remove.sql", "utf8")));
    break;
  case "build": {
    const result = spawnSync(process.platform === "win32" ? "cmd.exe" : "npm",
      process.platform === "win32" ? ["/d","/s","/c","npm run build"] : ["run","build"],
      { env, stdio: "inherit" });
    process.exitCode = result.status ?? 1;
    break;
  }
}
