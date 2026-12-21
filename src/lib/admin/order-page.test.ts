import { beforeEach, expect, it, vi } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { orderRecords } from "./order-page";

const { auth, rpc } = vi.hoisted(() => ({auth:vi.fn(),rpc:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("./authorize",()=>({authorize:auth}));
vi.mock("./locale",()=>({adminCopy:async()=>getDictionary("sw")}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:async()=>({rpc})}));

const request = (query:string,issues=false) => orderRecords(new Request("http://localhost/records?"+query),issues);
const empty = {total:0,page:1,rows:[],columns:{},all:0,counts:{},zones:[],oldest:null,awaiting:false};
beforeEach(()=>{
  auth.mockReset().mockResolvedValue({ok:true,staff:{role:"owner"}});
  rpc.mockReset().mockResolvedValue({data:empty,error:null});
});

it("retains multi-stage links, literal zones, SKU and half-open EAT scope",async()=>{
  const response = await request("stage=exceptions&zone=A%2C+B&payment=unpaid&method=digital&sku=ABC&by=paid&from=2026-12-01&to=2026-12-02&per=50&page=4&sort=total&q=%25");
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(rpc).toHaveBeenCalledWith("jojo_order_page",{
    p_filters:{stage:["cancelled","delivery_failed"],zone:["A, B"],payment:["unpaid"],method:["digital"],
      q:"%",sku:"ABC",by:"paid",from:"2026-12-01T00:00:00+03:00",to:"2026-12-03T00:00:00+03:00"},
    p_sort:"total",p_issues:false,p_page:4,p_per:50,p_column:undefined,p_view:"list",
  });
});
it("uses the widest placement filter and rejects impossible ranges",async()=>{
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-22T22:00:00Z"));
    await request("placed=today&placed=week&placed=month&by=paid&from=2026-02-30&to=2026-03-01&per=300");
    expect(rpc.mock.calls[0][1]).toMatchObject({p_per:25,p_filters:{q:"",since:"2026-11-23T21:00:00.000Z"}});
    expect(rpc.mock.calls[0][1].p_filters).not.toHaveProperty("by");
  } finally {vi.useRealTimers();}
});
it("rejects unrecognised lanes and list requests with a column",async()=>{
  expect((await request("column=new")).status).toBe(400);
  expect((await request("column=preparing&view=board",true)).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});
it("denies missing and inactive staff before reading records",async()=>{
  for (const [reason,code] of [["signed_out",401],["not_staff",403]]) {
    auth.mockResolvedValue({ok:false,reason});
    expect((await request("")).status).toBe(code);
    expect((await request("",true)).status).toBe(code);
  }
  expect(rpc).not.toHaveBeenCalled();
});
it("does not turn missing rows, missing columns or failed reads into empty results",async()=>{
  rpc.mockResolvedValueOnce({data:{...empty,total:1,all:1,counts:{new:1}}});
  expect((await request("")).status).toBe(503);
  expect((await request("view=board",true)).status).toBe(503);
  rpc.mockResolvedValueOnce({data:null,error:Error("unavailable")});
  expect((await request("")).status).toBe(503);
});
it("passes translated kinds for search and removes monetary issue fields for order staff",async()=>{
  auth.mockResolvedValue({ok:true,staff:{role:"order_staff"}});
  const id = "8e580ef3-1055-4b93-a53f-4e729832ccc7";
  const row = {id,orderId:id,status:"resolved",message:"local",kind:"other",at:"2026-12-21T12:00:00+00:00",
    name:"Local",number:"JU-000001",zone:"Local",channel:"demo",total:10};
  rpc.mockResolvedValue({data:{total:1,page:1,rows:[],columns:{resolved:{total:1,rows:[row]}}}});
  const response=await request("view=board&column=resolved&filter=other&sort=newest",true);
  expect(response.status).toBe(200);
  expect((await response.json()).columns.resolved.rows[0]).not.toHaveProperty("total");
  expect(rpc.mock.calls[0][1]).toMatchObject({p_column:"resolved",p_issues:true,p_sort:"newest",
    p_filters:{filter:["other"],labels:{other:getDictionary("sw").adminToolbar.other}}});
});
