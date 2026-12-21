// LOCAL STACK ONLY. The S16 browser checks' shared test data (check.mjs, polish-check.mjs), for
// the THROWAWAY local stack jojo-s15. Adds today's synthetic visits to five catalogue products and
// one completed sale, empties one product's stock, changes one price and switches clean counting
// on; cleanup() deletes the visits and the sale and puts the stock, price and setting back.
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

if (!/^http:\/\/127\.0\.0\.1:63321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
  throw new Error("BLOCKED: run . ./tmp/s15run/Use-S15Supabase.ps1 first (throwaway jojo-s15 stack)");
}
const DB = "supabase_db_jojo-s15";
export const PASSWORD = "Local-Proof-2026-x!"; // throwaway, local database only
export const LOGINS = { owner: "proof.owner@example.test", staff: "proof.orderstaff@example.test" };
export const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();

/** A throwaway order-staff login, if there is none yet (the Owner comes from seed-local-staff.mjs). */
async function orderStaff() {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  if ((await admin.from("admin_profiles").select("id").eq("email", LOGINS.staff).maybeSingle()).data) return;
  const made = await admin.auth.admin.createUser({ email: LOGINS.staff, password: PASSWORD, email_confirm: true });
  if (made.error) throw made.error;
  const row = await admin.from("admin_profiles").insert({ auth_user_id: made.data.user.id, full_name: "Proof Order Staff", email: LOGINS.staff, role: "order_staff", active: true });
  if (row.error) throw row.error;
}

export async function setupFixture() {
  await orderStaff();
  if (Number(sql(`select extract(hour from now() at time zone 'Africa/Dar_es_Salaam');`)) < 2) throw new Error("BLOCKED: run after 02:00 in Tanzania");
  const pick = where => sql(`select p.id||'|'||p.sku||'|'||coalesce(p.category_slug,'')||'|'||concat_ws(' ',x.display_name,x.variant_label,x.pack_size_label)
    ||'|'||i.on_hand||'|'||i.reserved||'|'||x.price_tzs
    from public.product_shelf p join public.products x on x.id=p.id join public.inventory i on i.product_id=p.id and i.location_code='main'
    where i.available>5 ${where} order by length(concat_ws(' ',x.display_name,x.variant_label,x.pack_size_label)) desc, p.sku limit 1;`).split("|");
  const P = {};
  for (const key of ["rarely", "healthy", "empty", "removed", "small"]) {
    const taken = Object.values(P).map(p => `'${p.id}'`);
    const [id, sku, category, name, onHand, reserved, price] = pick(taken.length ? `and p.id not in (${taken.join(",")})` : "");
    P[key] = { id, sku, category, name, onHand: Number(onHand), reserved: Number(reserved), price: Number(price) };
  }
  // [viewing sessions, of them added, add-only sessions, removals]
  const PLAN = { rarely: [40, 1, 0, 0], healthy: [80, 36, 0, 0], empty: [12, 0, 0, 0], removed: [0, 0, 12, 6], small: [10, 0, 0, 0] };
  const sessions = [];
  const savedSettings = sql(`select coalesce(web_counts_from::text,'') from public.progress_settings;`);
  const markedTracking = sql(`insert into jojo_private.web_coverage(started) values (now()-interval '3 days') on conflict (singleton) do nothing returning 1;`) === "1";
  const SALE = randomUUID();
  const rows = [];
  let n = 0;
  const add = (key, session, event) => rows.push(`('${session}','${event}','/product','en','direct','mobile',now()-interval '50 minutes'+make_interval(secs=>${n++}),` +
    `'${P[key].id}','${P[key].sku}',${P[key].category ? `'${P[key].category}'` : "null"},${event === "product_view" ? "null" : 1})`);
  for (const [key, [viewed, added, addOnly, removals]] of Object.entries(PLAN)) {
    for (let i = 0; i < viewed; i++) { const s = randomUUID(); sessions.push(s); add(key, s, "product_view"); if (i < added) add(key, s, "cart_add"); }
    for (let i = 0; i < Math.max(addOnly, removals); i++) {
      const s = randomUUID(); sessions.push(s);
      if (i < addOnly) add(key, s, "cart_add");
      if (i < removals) add(key, s, "cart_remove");
    }
  }
  sql(`begin;
    insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,product_id,sku,category,quantity) values ${rows.join(",\n")};
    update public.inventory set on_hand=0,reserved=0 where product_id='${P.empty.id}' and location_code='main';
    update public.progress_settings set web_counts_from=((now() at time zone 'Africa/Dar_es_Salaam')::date-1);
    insert into public.orders(id,customer_name,customer_phone_e164,delivery_zone_name,delivery_address,delivery_fee_tzs,subtotal_tzs,discount_tzs,
      total_tzs,payment_preference,payment_method,payment_status,state,placed_at,confirmed_at,dispatched_at,completed_at,paid_at)
      values ('${SALE}','LOCAL S16 check','+255700980316','LOCAL','LOCAL',0,3000,0,3000,'cash_on_delivery','cash','paid','completed',
        now()-interval '40 minutes',now()-interval '35 minutes',now()-interval '30 minutes',now()-interval '20 minutes',now()-interval '20 minutes');
    insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position)
      values ('${SALE}','${P.healthy.id}','${P.healthy.sku}','LOCAL',3,1000,3000,1);
    update public.products set price_tzs=price_tzs+100 where id='${P.rarely.id}';
    commit;`);
  const ids = `array[${sessions.map(s => `'${s}'`).join(",")}]::text[]`;
  return {
    P, PLAN,
    // The shop's add rate: (1 + 36) of (40 + 80 + 12 + 10) viewing sessions = 37 of 142.
    EXPECT: [
      { key: "empty", flags: ["outOfStock"], figures: [12, 0, 0, 0, 0] },
      { key: "rarely", flags: ["rarelyAdded"], figures: [40, 1, 0, 0, P.rarely.onHand - P.rarely.reserved] },
      { key: "removed", flags: ["removed"], figures: [0, 12, 6, 0, P.removed.onHand - P.removed.reserved] },
    ],
    summary: { products: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, { sku: p.sku, name: p.name }])), plan: PLAN, events: rows.length },
    cleanup() {
      sql(`begin;
        delete from public.web_events where session_id = any(${ids});
        delete from public.orders where id='${SALE}';
        update public.inventory set on_hand=${P.empty.onHand},reserved=${P.empty.reserved} where product_id='${P.empty.id}' and location_code='main';
        update public.products set price_tzs=${P.rarely.price} where id='${P.rarely.id}';
        update public.progress_settings set web_counts_from=${savedSettings ? `'${savedSettings}'` : "null"};
        ${markedTracking ? "delete from jojo_private.web_coverage;" : ""}
        commit;`);
    },
    cleanedUp: () => sql(`select (select count(*) from public.web_events where session_id = any(${ids})) + (select count(*) from public.orders where id='${SALE}');`) === "0",
  };
}
