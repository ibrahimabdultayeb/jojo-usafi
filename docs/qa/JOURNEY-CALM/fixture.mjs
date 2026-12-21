// LOCAL STACK ONLY. Test data for the JOURNEY-CALM screenshots, on the THROWAWAY local stack
// jojo-s15 (API 127.0.0.1:63321). Every Website Journey section gets something to show:
//   - S16's product visits, one completed sale, an emptied shelf and a price change
//     (docs/qa/ANALYTICS-S16/fixture.mjs, reused as is), and
//   - S15's visit list: buying steps in four languages/devices/sources, two tagged links,
//     exits from every page and checkouts that were not sent (as docs/qa/ANALYTICS-S15/check.mjs).
// cleanup() removes all of it and puts stock, price and settings back.
import { randomUUID } from "node:crypto";
import { LOGINS, PASSWORD, setupFixture as productFixture, sql } from "../ANALYTICS-S16/fixture.mjs";

export { LOGINS, PASSWORD, sql };

// [sessions, locale, device, source, campaign, landing, views, adds, checkouts, orders]
const COHORTS = [
  [220, "en", "mobile", "direct", null, "/", 150, 50, 40, 30],
  [80, "en", "desktop", "direct", null, "/shop", 60, 22, 18, 13],
  [60, "en", "mobile", "social", null, "/", 40, 12, 9, 6],
  [12, "en", "tablet", "search", null, "/shop", 8, 2, 1, 0],
  [120, "sw", "mobile", "social", null, "/", 85, 27, 12, 8],
  [70, "sw", "mobile", "campaign", "wa-status", "/shop", 50, 16, 9, 6],
  [6, "sw", "desktop", "referral", null, "/contact", 3, 1, 1, 0],
  [4, "sw", "tablet", "campaign", "tiktok", "/shop", 2, 0, 0, 0],
];

function visitList() {
  const visits = [];
  for (const [n, locale, device, source, campaign, landing, views, adds, checkouts, orders] of COHORTS) {
    for (let i = 0; i < n; i++) {
      const steps = [["page_view", landing]];
      if (i < views) steps.push(["product_view", "/product"]);
      if (i < adds) steps.push(["cart_add", "/product"]);
      if (i < checkouts) steps.push(["checkout_start", "/checkout"]);
      if (i < orders) steps.push(["order_placed", "/checkout"]);
      visits.push({ locale, device, source, campaign, steps });
    }
  }
  const plain = { locale: "en", device: "mobile", source: "direct", campaign: null };
  for (let i = 0; i < 9; i++) visits.push({ ...plain, steps: [["page_view", "/shop"], ["cart_add", "/shop"], ["checkout_start", "/checkout"],
    ...(i < 4 ? [["order_placed", "/checkout"]] : [])] });
  for (let i = 0; i < 7; i++) visits.push({ ...plain, steps: [["page_view", "/"], ["product_view", "/product"], ["cart_add", "/product"], ["page_view", "/cart"]] });
  for (let i = 0; i < 3; i++) visits.push({ ...plain, steps: [["page_view", "/"], ["page_view", "/track-order"]] });
  return visits;
}

export async function setupFixture() {
  const products = await productFixture();
  const visits = visitList();
  const sessions = visits.map(() => randomUUID());
  const orders = visits.filter(v => v.steps.some(([e]) => e === "order_placed")).length;
  const product = sql(`select id||'|'||sku||'|'||slug||'|'||coalesce(category_slug,'') from public.product_shelf order by sku limit 1;`).split("|");
  const zone = "local-calm-check";
  const ids = sql(`
    insert into public.delivery_zones(slug,name,fee_tzs,active) values ('${zone}','LOCAL calm check zone',3000,true);
    insert into public.orders(customer_name,customer_phone_e164,delivery_zone_id,delivery_zone_name,delivery_address,
      subtotal_tzs,discount_tzs,delivery_fee_tzs,total_tzs,payment_preference,state,placed_at)
    select 'LOCAL calm check','+2557009804'||lpad(g::text,2,'0'),z.id,z.name,'LOCAL fixture',2000,0,3000,5000,'cash_on_delivery','new',now()-interval '30 minutes'
    from generate_series(0,${orders - 1}) g cross join (select id,name from public.delivery_zones where slug='${zone}') z returning id;`)
    .split(/\r?\n/).filter(line => /^[0-9a-f-]{36}$/.test(line));
  if (ids.length !== orders) { products.cleanup(); throw new Error("could not create the synthetic orders"); }
  const rows = [];
  visits.forEach((visit, n) => visit.steps.forEach(([event, path], i) => {
    const productEvent = event === "product_view" || event === "cart_add";
    const where = path === "/product" ? "/product/" + product[2] : path;
    rows.push(`('${sessions[n]}','${event}','${where}','${visit.locale}','${visit.source}','${visit.device}',` +
      `${visit.campaign ? `'${visit.campaign}'` : "null"},now()-interval '50 minutes'+make_interval(secs=>${n * 4 + i}),` +
      `${productEvent ? `'${product[0]}','${product[1]}',${product[3] ? `'${product[3]}'` : "null"}` : "null,null,null"},` +
      `${event === "cart_add" ? 1 : "null"},${event === "order_placed" ? `'${ids.pop()}'` : "null"})`);
  }));
  sql(`insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,product_id,sku,category,quantity,order_id)
    values ${rows.join(",\n")};`);
  const list = `array[${sessions.map(id => `'${id}'`).join(",")}]::text[]`;
  return {
    summary: { visits: visits.length, events: rows.length, orders, products: products.summary },
    cleanup() {
      sql(`begin;
        delete from public.web_events where session_id = any(${list});
        delete from public.orders where customer_name='LOCAL calm check' and customer_phone_e164 like '+2557009804%';
        delete from public.delivery_zones where slug='${zone}';
        commit;`);
      products.cleanup();
    },
    cleanedUp: () => products.cleanedUp() && sql(`select (select count(*) from public.web_events where session_id = any(${list}))
      + (select count(*) from public.orders where customer_name='LOCAL calm check');`) === "0",
  };
}
