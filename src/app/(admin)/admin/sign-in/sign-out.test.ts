import { beforeEach, describe, expect, it, vi } from "vitest";
import { signOutAction } from "./actions";
import { getServerSupabase } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
vi.mock("server-only",()=>({}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
vi.mock("next/navigation",()=>({redirect:vi.fn()}));
beforeEach(()=>vi.resetAllMocks());
describe("ADM-01 sign-out outcome",()=>{
  it("does not redirect as signed out when Auth refuses logout",async()=>{
    vi.mocked(getServerSupabase).mockResolvedValue({auth:{signOut:async()=>({error:{message:"service unavailable"}})}} as never);
    await expect(signOutAction()).rejects.toThrow("Could not sign out");
    expect(redirect).not.toHaveBeenCalled();
  });
  it("redirects only after successful logout",async()=>{
    vi.mocked(getServerSupabase).mockResolvedValue({auth:{signOut:async()=>({error:null})}} as never);
    await signOutAction();
    expect(redirect).toHaveBeenCalledWith("/admin/sign-in");
  });
});

