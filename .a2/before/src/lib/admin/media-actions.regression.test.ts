import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadProductImageAction } from "./media-actions";
import { authorize } from "./authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
vi.mock("server-only",()=>({}));
vi.mock("./authorize",()=>({authorize:vi.fn()}));
vi.mock("@/lib/supabase/admin",()=>({getServiceRoleSupabase:vi.fn()}));
vi.mock("./media",()=>({inspectImage:()=>({ok:true,facts:{format:"png",mime:"image/png",width:800,height:800,bytes:3}}),productMediaPath:()=>"fixture/new.png"}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn(),revalidateTag:vi.fn()}));
beforeEach(()=>{vi.resetAllMocks();vi.mocked(authorize).mockResolvedValue({ok:true,staff:{adminId:"m",name:"Fixture"}} as never);});
function form(){const f=new FormData();f.set("file",new File(["png"],"fixture.png",{type:"image/png"}));return f;}
function database(replacementError: boolean, deleteFails = false) {
  const mutations:string[]=[];
  const upload=vi.fn().mockResolvedValue({error:null});
  const remove=vi.fn().mockResolvedValue({error:null});
  const from=(table:string)=>{
    let op="select";
    const q={
      select:()=>q,eq:()=>q,in:()=>q,order:()=>q,range:()=>q,
      update:()=>{op="update";mutations.push(table+":update");return q;},
      insert:()=>{op="insert";mutations.push(table+":insert");return q;},
      delete:()=>{op="delete";mutations.push(table+":delete");return q;},
      maybeSingle:()=>q,single:()=>q,
      then:(done:(v:unknown)=>unknown)=>{
        const error=table==="media_assets"&&op==="delete"&&deleteFails?{message:"delete refused"}:table==="product_media"&&op==="update"&&replacementError?{message:"replacement refused"}:null;
        const data=table==="products"?{id:"p",sku:"FIXTURE",slug:"fixture",display_name:"Fixture"}:
          table==="product_media"&&op==="select"?[{id:"old-link",role:"primary",media_assets:{checksum:"old"}}]:
          table==="product_shelf"?[{sku:"FIXTURE"}]:{id:"new"};
        return Promise.resolve({data,error,count:Array.isArray(data)?data.length:null}).then(done);
      },
    };return q;
  };
  vi.mocked(getServiceRoleSupabase).mockReturnValue({from,storage:{from:()=>({upload,remove})}} as never);
  return {mutations,remove};
}
describe("ADM-01 safe photo replacement",()=>{
  it("repoints the primary link without deleting it first",async()=>{
    const {mutations}=database(false);
    expect((await uploadProductImageAction("FIXTURE",form())).ok).toBe(true);
    expect(mutations).toContain("product_media:update");
    expect(mutations).not.toContain("product_media:delete");
    expect(mutations).not.toContain("product_media:insert");
  });
  it("retains the old link on failed replacement and cleans the new asset",async()=>{
    const {mutations,remove}=database(true);
    expect((await uploadProductImageAction("FIXTURE",form())).ok).toBe(false);
    expect(mutations).not.toContain("product_media:delete");
    expect(mutations).toContain("media_assets:delete");
    expect(remove).toHaveBeenCalledWith(["fixture/new.png"]);
  });
});

it("reports failed file cleanup rather than claiming the upload was undone",async()=>{
  const {remove}=database(true);
  remove.mockResolvedValue({error:{message:"cleanup unavailable"}});
  const result=await uploadProductImageAction("FIXTURE",form());
  expect(result.ok).toBe(false);
  expect(result.message).toContain("uploaded file could not be removed");
});
it("does not delete bytes if asset-record cleanup was refused",async()=>{
  const {remove}=database(true,true);
  const result=await uploadProductImageAction("FIXTURE",form());
  expect(result.ok).toBe(false);
  expect(result.message).toContain("asset record could not be removed");
  expect(remove).not.toHaveBeenCalled();
});
