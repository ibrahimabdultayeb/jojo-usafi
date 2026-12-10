import { beforeEach, describe, expect, it, vi } from "vitest";
import { inviteStaffAction, saveWebsiteAction, changeStaffRoleAction } from "./owner-actions";
import type { WebsiteContent } from "./settings";
import { authorize } from "./authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("server-only",()=>({}));
vi.mock("./authorize",()=>({authorize:vi.fn()}));
vi.mock("@/lib/supabase/admin",()=>({getServiceRoleSupabase:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn(),revalidateTag:vi.fn()}));
beforeEach(()=>{vi.resetAllMocks();vi.mocked(authorize).mockResolvedValue({ok:true,staff:{adminId:"owner",name:"Fixture"}} as never);});
describe("ADM-01 owner safeguards",()=>{
  it("does not create an unlinked staff profile after both Auth operations fail",async()=>{
    const insert=vi.fn();
    const q={select:()=>q,eq:()=>q,maybeSingle:vi.fn().mockResolvedValue({data:null,error:null}),insert};
    vi.mocked(getServiceRoleSupabase).mockReturnValue({from:()=>q,auth:{admin:{
      inviteUserByEmail:vi.fn().mockResolvedValue({data:null,error:{message:"failed"}}),
      createUser:vi.fn().mockResolvedValue({data:null,error:{message:"failed"}}),
    }}} as never);
    expect((await inviteStaffAction("Fixture","fixture@example.com","manager")).ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });
  it("checks authorization before privileged client construction",async()=>{
    vi.mocked(authorize).mockResolvedValue({ok:false,message:"Denied"} as never);
    expect((await inviteStaffAction("Fixture","fixture@example.com","manager")).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it.each(["//outside.example","/\\outside.example","/path\tbad"])("rejects an unsafe homepage link %s",async heroCtaHref=>{
    expect((await saveWebsiteAction({heroCtaHref} as WebsiteContent, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
  });
});

it("rejects own-role changes on the server before querying",async()=>{
  expect((await changeStaffRoleAction("owner","manager")).message).toContain("own role");
  expect(getServerSupabase).not.toHaveBeenCalled();
});
it("explains that Auth creation may have succeeded if profile insertion fails",async()=>{
  const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null,error:null}),
    insert:async()=>({error:{message:"profile unavailable"}})};
  vi.mocked(getServiceRoleSupabase).mockReturnValue({from:()=>q,auth:{admin:{
    inviteUserByEmail:async()=>({data:{user:{id:"invited"}},error:null}),
  }}} as never);
  const result=await inviteStaffAction("Fixture","fixture@example.com","manager");
  expect(result.ok).toBe(false);
  expect(result.message).toContain("sign-in account was created");
  expect(result.message).toContain("may already have been sent");
});
