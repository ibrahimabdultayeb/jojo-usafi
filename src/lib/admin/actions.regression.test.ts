import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveProductAction, saveZoneAction, advanceOrderAction, addStockAction, countStockAction } from "./actions";
import { nextOrderAction } from "./model";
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
  it("creates inactive even when a caller sends active", async () => {
    const q = session([{id:"zone"}]);
    expect((await saveZoneAction(null, zone)).ok).toBe(true);
    expect(q.insert).toHaveBeenCalledWith(expect.objectContaining({active:false}));
  });
  it("keeps activation separate from ordinary edits", async () => {
    const q = session([{id:"zone"}]);
    await saveZoneAction("zone", zone, "version");
    expect(q.update).toHaveBeenCalledWith(expect.not.objectContaining({active:true}));
    await saveZoneAction("zone", zone, "version", true);
    expect(q.update).toHaveBeenLastCalledWith({active:true});
  });
  it.each(["zone",null])("refuses empty zone write results (%s)", async id => {
    session([]);
    expect((await saveZoneAction(id, zone, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
  it("rejects the whole product save on a database audit failure", async () => {
    session(null, { message: "audit unavailable" });
    const result = await saveProductAction("product", patch, "2026-12-10T10:00:00Z");
    expect(result.ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });
  it("rejects an unauthorized call before either database client", async () => {
    vi.mocked(authorize).mockResolvedValue({ok:false,message:"Denied"} as never);
    expect((await saveProductAction("p",patch, "2026-12-10T10:00:00Z")).ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it("offers a retry only for a held reservation and sends the exact failure key", async () => {
    const next = nextOrderAction({ stage: "delivery_failed", stockReservationReleased: false });
    expect(next).toEqual({ label: "Send out again", becomes: "out_for_delivery" });
    expect(nextOrderAction({ stage: "delivery_failed", stockReservationReleased: true })).toBeUndefined();
    const rpc = vi.fn().mockResolvedValue({ data: { order_number: "FIXTURE", already: false }, error: null });
    vi.mocked(getServiceRoleSupabase).mockReturnValue({ rpc } as never);
    const key = "2026-12-18T08:02:03.456789+00:00";
    expect((await advanceOrderAction("order", next!.becomes, key)).ok).toBe(true);
    expect(authorize).toHaveBeenCalledWith("orders.advance");
    expect(rpc).toHaveBeenCalledWith("jojo_dispatch_order", {
      p_actor_admin_id: "staff", p_order_id: "order", p_failed_at: key,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/orders/order");
  });
  it("denies dispatch without authorization before calling the service role", async () => {
    vi.mocked(authorize).mockResolvedValue({ ok: false, reason: "not_staff", message: "Denied" });
    expect((await advanceOrderAction("order", "out_for_delivery")).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it("invalidates catalogue and all admin consumers after a lifecycle change", async () => {
    vi.mocked(getServiceRoleSupabase).mockReturnValue({rpc:vi.fn().mockResolvedValue({data:{order_number:"FIXTURE",already:false},error:null})} as never);
    expect((await advanceOrderAction("order","confirmed")).ok).toBe(true);
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
    expect(revalidatePath).toHaveBeenCalledWith("/admin","layout");
  });
  it("keeps the key and flags a receipt with no confirmation", async () => {
    const key = crypto.randomUUID();
    const rpc = vi.fn().mockResolvedValue({ data: null, status: 0, error: { message: "connection lost" } });
    vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
    const result = await addStockAction("p", 3, "  note ", key);
    expect(result).toMatchObject({ ok: false, uncertain: true });
    expect(rpc).toHaveBeenCalledWith("jojo_add_stock", {
      p_product_id: "p", p_quantity: 3, p_reference: "note", p_attempt_key: key,
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
  it("never falls back to an unkeyed receipt if the form sends no key", async () => {
    expect((await addStockAction("p", 3, "", "")).ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
  });
  it.each(["add","count"])("refreshes stock consumers after %s", async mode => {
    vi.mocked(getServerSupabase).mockResolvedValue({rpc:vi.fn().mockResolvedValue({data:{available:5,delta:1,changed:true},error:null})} as never);
    const result = mode === "add" ? await addStockAction("p",1,"fixture",crypto.randomUUID()) : await countStockAction("p",5,"fixture");
    expect(result.ok).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/admin","layout");
  });
});
