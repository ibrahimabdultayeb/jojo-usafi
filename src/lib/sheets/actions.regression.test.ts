import { beforeEach, describe, expect, it, vi } from "vitest";
import { runSyncAction, resolveConflictAction } from "./actions";
import { runCatalogueSync, fieldsForSku, recordResolvedBase } from "./run";
import { authorize } from "@/lib/admin/authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { revalidateTag } from "next/cache";
vi.mock("server-only",()=>({}));
vi.mock("@/lib/admin/authorize",()=>({authorize:vi.fn()}));
vi.mock("@/lib/supabase/admin",()=>({getServiceRoleSupabase:vi.fn()}));
vi.mock("./run",()=>({runCatalogueSync:vi.fn(),fieldsForSku:vi.fn(),recordResolvedBase:vi.fn()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn(),revalidateTag:vi.fn()}));
beforeEach(()=>{
  vi.resetAllMocks();
  vi.mocked(authorize).mockResolvedValue({ok:true,staff:{adminId:"m",name:"Fixture"}} as never);
});
function db(resolveFails=false){
  vi.mocked(getServiceRoleSupabase).mockReturnValue({from:()=>{
    let write=false;
    const q={select:()=>q,eq:()=>q,update:()=>{write=true;return q;},maybeSingle:()=>q,
    then:(done:(v:unknown)=>unknown)=>Promise.resolve(write
      ? {data:resolveFails?null:[{id:"c"}],error:resolveFails?{message:"failed"}:null}
      : {data:{id:"c",entity_key:"FIXTURE",field:"priceTzs",sheet_value:10000,db_value:11000,resolution:"pending"},error:null}).then(done)};
    return q;
  }} as never);
}
describe("ADM-01 truthful sync failures",()=>{
  it("does not claim rollback after a partially applied sync throws",async()=>{
    vi.mocked(runCatalogueSync).mockRejectedValue(new Error("after writes"));
    const result=await runSyncAction(false);
    expect(result.ok).toBe(false);
    expect(result.detail.join(" ")).toContain("Some changes may already");
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
  });
  it("keeps a failed check distinct from a live mutation",async()=>{
    vi.mocked(runCatalogueSync).mockRejectedValue(new Error("read"));
    expect((await runSyncAction(true)).detail.join(" ")).toContain("No catalogue changes were requested");
    expect(revalidateTag).not.toHaveBeenCalled();
  });
  it("does not report settled when conflict update fails",async()=>{
    db(true);
    expect((await resolveConflictAction("c","database")).ok).toBe(false);
    expect(recordResolvedBase).not.toHaveBeenCalled();
  });
  it("reports partial settlement when agreement persistence fails",async()=>{
    db();
    vi.mocked(fieldsForSku).mockResolvedValue({priceTzs:11000} as never);
    vi.mocked(recordResolvedBase).mockRejectedValue(new Error("failed"));
    const result=await resolveConflictAction("c","database");
    expect(result.ok).toBe(false);
    expect(result.headline).toContain("decision was recorded");
  });
  it("rejects unauthorized requests before service calls",async()=>{
    vi.mocked(authorize).mockResolvedValue({ok:false,message:"Denied"} as never);
    expect((await runSyncAction(false)).ok).toBe(false);
    expect((await resolveConflictAction("c","sheet")).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(runCatalogueSync).not.toHaveBeenCalled();
  });
});

