import { beforeEach, expect, it, vi } from "vitest";
import { getShopSettings } from "./settings";
import { getAdminSession } from "./session";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("server-only",()=>({}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
beforeEach(()=>vi.resetAllMocks());
function db(error:unknown){
  const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null,error})};
  vi.mocked(getServerSupabase).mockResolvedValue({from:()=>q,auth:{getUser:async()=>({data:{user:{id:"fixture",email:"fixture@example.com"}}})}} as never);
}
it("never populates a writable empty settings form after a failed or missing singleton read",async()=>{
  db({message:"unavailable"});await expect(getShopSettings()).rejects.toThrow("Could not load shop settings");
  db(null);await expect(getShopSettings()).rejects.toThrow("Could not load shop settings");
});
it("distinguishes an unavailable staff profile from a valid nonstaff identity",async()=>{
  db({message:"unavailable"});await expect(getAdminSession()).rejects.toThrow("Could not verify staff access");
  db(null);expect((await getAdminSession())?.profile).toBeNull();
});

