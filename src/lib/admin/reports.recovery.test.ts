import { beforeEach, describe, expect, it, vi } from "vitest";
import { getReports, getMediaReport } from "./reports";
import { getSyncOverview, getOpenConflicts } from "@/lib/sheets/status";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/sheets/google", () => ({ googleStatus: () => ({configured:false,missing:[]}) }));
vi.mock("@/lib/sheets/run", () => ({ ENTITY_TABLE: "products" }));
function db(fail: string | null) {
  vi.mocked(getServerSupabase).mockResolvedValue({from:(table:string)=>{
    const result = {data:table==="sync_jobs"?null:[],count:0,error:table===fail?{message:"private error"}:null};
    const q={range:()=>Promise.resolve(result),select:()=>q,gte:()=>q,or:()=>q,eq:()=>q,in:()=>q,order:()=>q,limit:()=>q,maybeSingle:()=>q,then:(done:(v:unknown)=>unknown)=>Promise.resolve(result).then(done)};
    return q;
  }} as never);
}
beforeEach(()=>vi.resetAllMocks());
describe("ADM-01 read failures never become fake empty data",()=>{
  it.each(["orders","order_items","product_shelf"])("reports fail closed for %s",async table=>{
    db(table);await expect(getReports()).rejects.toThrow("Could not load reports");
  });
  it.each(["products","media_assets"])("photography fails closed for %s",async table=>{
    db(table);await expect(getMediaReport()).rejects.toThrow("Could not load the photography report");
  });
  it.each(["products","sync_jobs","sync_conflicts","sync_events"])("sync summary fails closed for %s",async table=>{
    db(table);await expect(getSyncOverview()).rejects.toThrow("Could not load sync status");
  });
  it("conflict errors do not become an empty queue",async()=>{
    db("sync_conflicts");await expect(getOpenConflicts()).rejects.toThrow("Could not load catalogue disagreements");
  });
  it("allows genuinely empty reports and conflict lists",async()=>{
    db(null);
    expect((await getReports()).neverSoldAnything).toBe(true);
    expect((await getMediaReport()).missingPhotoCount).toBe(0);
    expect((await getSyncOverview()).productCount).toBe(0);
    await expect(getOpenConflicts()).resolves.toEqual([]);
  });
});
