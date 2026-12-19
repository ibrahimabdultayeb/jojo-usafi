import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { EMAIL, ID, NAMES, SKU } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import type { Json } from "@/lib/supabase/types";

const reports = ["jojo_analytics_overview","jojo_analytics_sources_devices","jojo_analytics_top_pages",
  "jojo_analytics_searches","jojo_analytics_funnel","jojo_analytics_products","jojo_analytics_customers"] as const;
type Report = typeof reports[number];
const { from, to } = parseOverviewRange({ range:"today" }).query;
const range = { p_from:from, p_to:to };
const batch = (events: Json[], id=randomUUID(), source="search", device="mobile") => ({
  p_session_id:id, p_source:source, p_device:device, p_events:events,
});
const page = {event:"page_view",path:"/shop",locale:"en"};
const view = {event:"product_view",path:"/product",locale:"en",sku:SKU.public};
const add = {event:"cart_add",path:"/product",locale:"en",sku:SKU.public,quantity:3};
const start = {event:"checkout_start",path:"/checkout",locale:"en"};
const order = (order_id:string) => ({...start,event:"order_placed",order_id});

describe.runIf(process.env.QA_DB_LOCAL==="1")("first-party web events (disposable Docker only)", () => {
  let owner: ReturnType<typeof serviceClient>, manager: typeof owner, staff: typeof owner, stranger: typeof owner;
  const service = () => serviceClient();
  async function report(name:Report, filters:Record<string,string>={}, caller=owner) {
    return (await caller.rpc(name,{...range,...filters}).throwOnError()).data;
  }

  beforeAll(async () => {
    [owner,manager,staff,stranger] = await Promise.all([EMAIL.owner,EMAIL.manager,EMAIL.staff,EMAIL.nobody].map(signIn));
    expect(await report("jojo_analytics_overview")).toMatchObject({tracking_since:null,
      current:{sessions:0,conversion:null}});
    const db=service();
    const today = new Date().toISOString();
    const yesterday = new Date(Date.parse(from)-1000).toISOString();
    async function sale(phone:string, at=today, cancelled=false) {
      const {data} = await db.from("orders").insert({
        customer_name:"LOCAL analytics fixture",customer_phone_e164:phone,delivery_zone_id:ID.zone,
        delivery_zone_name:"LOCAL zone",delivery_address:"LOCAL fixture",delivery_fee_tzs:400,
        subtotal_tzs:2000,discount_tzs:200,total_tzs:2200,payment_preference:"cash_on_delivery",
        payment_status:"paid",payment_method:"cash",paid_at:at,placed_at:at,
        state:cancelled?"cancelled":"completed",completed_at:cancelled?null:at,
        cancelled_at:cancelled?at:null,cancellation_reason:cancelled?"LOCAL":null,
      }).select("id").single().throwOnError();
      await db.from("order_items").insert({order_id:data!.id,product_id:ID.productPublic,
        sku:SKU.public,product_name:"LOCAL",quantity:2,unit_price_tzs:1000,line_total_tzs:2000}).throwOnError();
      return data!.id;
    }
    const returning="+255700980101";
    await sale(returning,yesterday);
    const a=await sale(returning), b=await sale(returning), c=await sale("+255700980102");
    const cancelled=await sale("+255700980103",today,true);
    const one=randomUUID();
    const ingest = async (args:ReturnType<typeof batch>) => {
      await db.rpc("jojo_ingest_web_events",args).throwOnError();
    };
    await ingest(batch([{...page,event:"session_start"},page,{...page,path:"/cart"},
      {...page,event:"search",search_query:"Soap",search_results:4},view,add,start,order(a),order(b)],one));
    await ingest(batch([{...page,event:"session_start"},order(a)],one));
    await ingest(batch([page,add,view,start,order(c),order(cancelled)])); // wrong order for the funnel
    await ingest(batch([{...page,path:"/",locale:"sw"},{...page,event:"search",search_query:"mop",search_results:0},
      view,add,{...add,event:"cart_remove"},order(a),order(randomUUID())],randomUUID(),"social","tablet"));
    await ingest(batch([{...page,path:"/contact"}],randomUUID(),"direct","desktop"));
    localSql(`insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
      values(gen_random_uuid()::text,'page_view','/','sw','direct','mobile','${from}'::timestamptz-interval '1 second');`);
  });

  it("grants only aggregates to active staff and no raw or maintenance access",async()=>{
    for (const caller of [anonClient(),stranger,staff,manager,owner]) {
      expect((await caller.from("web_events").select()).error).toBeTruthy();
      expect((await caller.rpc("jojo_ingest_web_events",batch([page]))).error).toBeTruthy();
      expect((await caller.rpc("jojo_cleanup_web_events")).error).toBeTruthy();
    }
    for (const name of reports) {
      for (const caller of [anonClient(),stranger]) expect((await caller.rpc(name,range)).error).toBeTruthy();
      const data=await report(name,{},staff);
      expect(data).toMatchObject({tracking_since:expect.any(String),time_zone:"Africa/Dar_es_Salaam"});
      expect(JSON.stringify(data)).not.toMatch(/phone|_tzs|session_id|order_id|255700980/);
    }
    expect((await owner.rpc("jojo_analytics_overview",{p_from:to,p_to:from})).error).toBeTruthy();
  });

  it("counts converted sessions once, compares EAT days and omits cancelled sales, discounts and fees from AOV",async()=>{
    for (const role of [owner,manager]) {
      expect(await report("jojo_analytics_overview",{p_source:"search"},role)).toMatchObject({
        current:{sessions:2,sessions_with_order:2,completed_orders:3,conversion:1,aov_tzs:1800},
      });
    }
    expect(await report("jojo_analytics_overview")).toMatchObject({
      current:{sessions:4,sessions_with_order:2,conversion:0.5},previous:{sessions:1,sessions_with_order:0,conversion:0},
    });
    expect(await report("jojo_analytics_overview",{p_device:"tablet"})).toMatchObject({
      current:{sessions:1,sessions_with_order:0,completed_orders:0,aov_tzs:null},
    });
    expect(await report("jojo_analytics_overview",{p_source:"campaign"})).toMatchObject({
      tracking_since:expect.any(String),current:{sessions:0,conversion:null},
    });
    expect(await report("jojo_analytics_overview",{p_category:NAMES.slug("category")})).toMatchObject({current:{sessions:3}});
    expect(await report("jojo_analytics_overview",{p_zone:NAMES.slug("zone"),p_category:NAMES.slug("category")})).toMatchObject({current:{sessions:2}});
  });

  it("groups traffic, first landings, ordered drop-offs and zero-result searches",async()=>{
    expect(await report("jojo_analytics_sources_devices")).toMatchObject({
      sources:[{source:"search",sessions:2},{source:"direct",sessions:1},{source:"social",sessions:1}],
      devices:[{device:"mobile",sessions:2},{device:"desktop",sessions:1},{device:"tablet",sessions:1}],
    });
    expect(await report("jojo_analytics_top_pages",{p_source:"search"})).toMatchObject({pages:[{path:"/shop",locale:"en",sessions:2}]});
    expect(await report("jojo_analytics_searches")).toMatchObject({
      total:2,zero_total:1,top:[{query:"mop",searches:1},{query:"soap",searches:1}],zero_results:[{query:"mop",searches:1}],
    });
    expect(await report("jojo_analytics_funnel")).toMatchObject({product_view:3,cart_add:2,checkout_start:1,
      order_placed:1,drop_off:{product_view:1,cart_add:1,checkout_start:0}});
  });

  it("combines product activity with completed units and uses prior phone history across filters",async()=>{
    const totals={category:NAMES.slug("category"),views:2,adds:2,added_units:6,purchased_units:6};
    expect(await report("jojo_analytics_products",{p_source:"search"})).toMatchObject({
      products:[{...totals,sku:SKU.public}],categories:[totals],
    });
    expect(await report("jojo_analytics_customers",{p_source:"search"})).toMatchObject({
      purchasers:2,new_purchasers:1,returning_purchasers:1,repeat_purchasers:1,repeat_purchase_rate:0.5,
    });
  });

  it("caps sessions and global writes and removes only expired events",async()=>{
    localSql(`begin;
      do $$ declare s text:=gen_random_uuid()::text; t timestamptz:=date_trunc('minute',clock_timestamp());
      begin
        insert into jojo_private.web_limits values(t,s,120);
        perform public.jojo_ingest_web_events(s,'direct','mobile','[{"event":"page_view","path":"/","locale":"en"}]');
        if exists(select from public.web_events where session_id=s) then raise exception 'session cap'; end if;
        update jojo_private.web_limits set hits=6000 where token='global' and bucket=t;
        s:=gen_random_uuid()::text;
        perform public.jojo_ingest_web_events(s,'direct','mobile','[{"event":"page_view","path":"/","locale":"en"}]');
        if exists(select from public.web_events where session_id=s) then raise exception 'global cap'; end if;
      end $$;
      rollback;
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
        values(gen_random_uuid()::text,'page_view','/','en','direct','mobile',now()-interval '14 months');`);
    expect((await service().rpc("jojo_cleanup_web_events").throwOnError()).data).toBe(1);
    expect(await report("jojo_analytics_overview")).toMatchObject({current:{sessions:4}});
  });
});
