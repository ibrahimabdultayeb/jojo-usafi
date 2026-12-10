import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveProductAction, saveZoneAction, advanceOrderAction, addStockAction, countStockAction } from "./actions";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { revalidatePath, revalidateTag } from "next/cache";
vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
const patch = {priceTzs:10000,offerPriceTzs:null,storefrontVisible:true,featured:false,bestSeller:false,lifecycle:"active" as const};
const zone = {name:"Fixture zone",feeTzs:4000,freeDelivery:false,active:true,sortPriority:1};
function session(data: unknown, error: unknown = null) {
  const q = { update: vi.fn(() => q), insert: vi.fn(() => q), eq: vi.fn(() => q), select: vi.fn().mockResolvedValue({data,error}) };
  vi.mocked(getServerSupabase).mockResolvedValue({from:vi.fn(() => q)} as never);
  return q;
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authorize).mockResolvedValue({ok:true,staff:{adminId:"staff",name:"Fixture manager"}} as never);
});
describe("ADM-01 honest write results", () => {
  it("does not claim a product save or audit a zero-row update", async () => {
    session([]);
    expect((await saveProductAction("missing", patch, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });
  it.each(["zone",null])("refuses empty zone write results (%s)", async id => {
    session([]);
    expect((await saveZoneAction(id, zone, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
  it("reports a partially completed product save when audit insertion fails, but invalidates saved data", async () => {
    session([{id:"product"}]);
    vi.mocked(getServiceRoleSupabase).mockReturnValue({from:()=>({insert:vi.fn().mockResolvedValue({error:{message:"audit unavailable"}})})} as never);
    const result = await saveProductAction("product",patch, "2026-12-10T10:00:00Z");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("product was saved");
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
    expect(revalidatePath).toHaveBeenCalledWith("/admin","layout");
  });
  it("rejects an unauthorized call before either database client", async () => {
    vi.mocked(authorize).mockResolvedValue({ok:false,message:"Denied"} as never);
    expect((await saveProductAction("p",patch, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it("invalidates catalogue and all admin consumers after a lifecycle change", async () => {
    vi.mocked(getServiceRoleSupabase).mockReturnValue({rpc:vi.fn().mockResolvedValue({data:{order_number:"FIXTURE",already:false},error:null})} as never);
    expect((await advanceOrderAction("order","confirmed")).ok).toBe(true);
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
    expect(revalidatePath).toHaveBeenCalledWith("/admin","layout");
  });
  it.each(["add","count"])("refreshes stock consumers after %s", async mode => {
    vi.mocked(getServerSupabase).mockResolvedValue({rpc:vi.fn().mockResolvedValue({data:{available:5,delta:1,changed:true},error:null})} as never);
    const result = mode === "add" ? await addStockAction("p",1,"fixture") : await countStockAction("p",5,"fixture");
    expect(result.ok).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/admin","layout");
  });
});
