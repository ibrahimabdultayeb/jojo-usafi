import { beforeAll, describe, expect, it } from "vitest";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { EMAIL, ID, NAMES } from "./fixtures";
import { anonClient, signIn } from "./support";
import { parseRhythm, reminderHref } from "@/lib/admin/customer-rhythm-model";

// Local reset only. Two isolated categories sit exactly on either side of
// the 20-gap rule. Each basket contains two SKUs from the same category.
describe.runIf(process.env.QA_DB_LOCAL === "1")("S8 regular customers", () => {
  let owner: ReturnType<typeof anonClient>, manager: typeof owner, staff: typeof owner;
  const phone = (n: number) => "+2557009880" + String(n).padStart(2, "0");
  const label = (n: number) => "LOCAL S8 · " + n;
  const purchases = [
    [40, 30, 16], // median 12, due after 15 days
    [39, 29, 15], // due today
    [38, 28, 14], // one day early
    [25, 10],     // use category A, not the personal 15-day interval
    [90, 45],     // category B only has 19 gaps
    [13],         // a demo must not turn this into a repeat
    Array.from({ length: 20 }, (_, i) => 158 - i * 8),
    Array.from({ length: 19 }, (_, i) => 184 - i * 10),
    [8, 8, 8],    // no positive median
    [70, 45, 20], // retained snapshots, no customer profile
  ];
  const read = async (client: typeof owner) =>
    parseRhythm((await client.rpc("jojo_customer_rhythm").throwOnError()).data);

  beforeAll(async () => {
    [owner, manager, staff] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff].map(signIn));
    const rows: (readonly [number, number, string])[] = purchases.flatMap((days, n) => days.map(d => [n, d, "storefront"] as const));
    rows.push([0, 1, "demo"], [5, 1, "demo"]);
    localSql(`
      begin;
      insert into public.categories(id,code,slug,name)
      values ${[1,2,3].map(k => `('${NAMES.uuid(8100+k)}','${NAMES.code("S8C"+k)}',
        '${NAMES.slug("s8c"+k)}','LOCAL S8 category ${k}')`).join(",")};
      insert into public.products(id,sku,slug,display_name,lifecycle,price_tzs,
        family_id,brand_id,category_id) values
      ${[1,2,3,4,5,6].map(k => `('${NAMES.uuid(8200+k)}','${NAMES.sku("S8P"+k)}',
        '${NAMES.slug("s8p"+k)}','LOCAL S8 product ${k}','active',1000,
        '${ID.family}','${ID.brand}','${NAMES.uuid(8100+Math.ceil(k/2))}')`).join(",")};
      insert into public.customers(id,phone_e164,full_name,marketing_opt_in) values
      ${purchases.slice(0,-1).map((_,n) => `('${NAMES.uuid(8300+n)}','${phone(n)}','${label(n)}',${n===1})`).join(",")};
      insert into public.orders(id,customer_id,channel,customer_name,customer_phone_e164,delivery_zone_name,
        delivery_address,delivery_zone_id,delivery_fee_tzs,subtotal_tzs,discount_tzs,total_tzs,
        payment_preference,payment_method,payment_status,state,placed_at,confirmed_at,dispatched_at,
        completed_at,paid_at)
      select x.id,c.id,source,'LOCAL snapshot',phone,'LOCAL','LOCAL','${ID.zone}',400,2000,0,2400,
        'cash_on_delivery','cash','paid','completed',stamp-interval '2 hours',
        stamp-interval '1 hour',stamp-interval '30 minutes',stamp,stamp
      from (values ${rows.map(([n,d,source],i) => `('${NAMES.uuid(8400+i)}'::uuid,'${phone(n)}',
        '${source}',now()-interval '${d} days')`).join(",")}) x(id,phone,source,stamp)
      left join public.customers c on c.phone_e164=x.phone;
      insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position)
      values ${rows.flatMap(([n,,source],i) => [1,2].map(pos => {
        const k = (n === 3 || n === 6 ? 0 : n === 4 || n === 7 ? 2 : 4) + pos;
        return `('${NAMES.uuid(8400+i)}','${NAMES.uuid(8200+k)}','${NAMES.sku("S8P"+k)}',
          '${source === "demo" ? "DEMO" : "LOCAL S8 product "+k}',1,1000,1000,${pos})`;
      })).join(",")};
      commit;
    `);
  });

  it("counts paid completions once by phone and excludes demos from totals, dates and products", async () => {
    const { customers } = await read(owner);
    expect(customers.find(c => c.phone === phone(0))).toMatchObject({
      name: label(0), orders: 3, daysSince: 16, intervalDays: 12, status: "overdue",
      products: ["LOCAL S8 product 5", "LOCAL S8 product 6"], spendTzs: 7200,
    });
    expect(customers.some(c => c.phone === phone(5))).toBe(false);
    expect(customers.find(c => c.phone === phone(1))?.status).toBe("due");
    expect(customers.find(c => c.phone === phone(2))?.status).toBe("later");
    expect(customers.find(c => c.phone === phone(8))?.status).toBe("unknown");
  });

  it("uses category intervals at 20 gaps, withholds at 19, and counts a basket only once", async () => {
    const data = await read(manager);
    expect(data.categories).toContainEqual({ name: "LOCAL S8 category 1", days: 8, samples: 20 });
    expect(data.categories.some(x => x.name === "LOCAL S8 category 2")).toBe(false);
    expect(data.customers.find(c => c.phone === phone(3))).toMatchObject({ intervalDays: 8, status: "due" });
    expect(data.customers.find(c => c.phone === phone(4))).toMatchObject({ intervalDays: null, status: "unknown" });
    expect(data.returningShare).toBeCloseTo(data.returningOrders / data.orders);
  });

  it("refuses the whole report including spend for staff, nonstaff and signed-out callers", async () => {
    for (const client of [staff, await signIn(EMAIL.nobody), anonClient()]) {
      const { data, error } = await client.rpc("jojo_customer_rhythm");
      expect(error?.code).toBe("42501");
      expect(data).toBeNull();
    }
  });

  it("only offers WhatsApp with current affirmative consent and removes it on withdrawal", async () => {
    const row = async (n: number) => (await read(manager)).customers.find(c => c.phone === phone(n))!;
    expect(reminderHref(await row(0))).toBeNull();
    expect(await row(9)).toMatchObject({ id: null, marketingOptIn: false });
    expect(reminderHref(await row(9))).toBeNull();
    expect(reminderHref(await row(1))).toBe("https://wa.me/" + phone(1).slice(1));
    localSql(`update public.customers set marketing_opt_in=false where id='${NAMES.uuid(8301)}';`);
    expect(reminderHref(await row(1))).toBeNull();
  });
});
