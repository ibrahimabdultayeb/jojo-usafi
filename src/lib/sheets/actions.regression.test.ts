import { beforeEach, describe, expect, it, vi } from "vitest";
import { stockPolicy } from "./stock-policy";
import { syncHistoryAction, runSyncAction, resolveConflictAction } from "./actions";
import { runCatalogueSync } from "./run";
import { authorize } from "@/lib/admin/authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { revalidateTag, revalidatePath } from "next/cache";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("./run", () => ({ ENTITY_TABLE: "products", runCatalogueSync: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
const rpc = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authorize).mockResolvedValue({ ok: true, staff: { adminId: "m", name: "Fixture" } } as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
  rpc.mockResolvedValue({ error: null });
});
describe("sync actions", () => {
  it("keeps ADM-01 partial-run failure messaging", async () => {
    vi.mocked(runCatalogueSync).mockRejectedValue(new Error("after writes"));
    expect((await runSyncAction(false)).detail.join(" ")).toContain("Some changes may already");
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
  });
  it("keeps a failed check distinct from a mutation", async () => {
    vi.mocked(runCatalogueSync).mockRejectedValue(new Error("read"));
    expect((await runSyncAction(true)).detail.join(" ")).toContain("No catalogue changes were requested");
    expect(revalidateTag).not.toHaveBeenCalled();
  });
  it.each(["sheet", "database"] as const)("settles %s with one session RPC and displayed expected value", async side => {
    expect((await resolveConflictAction("c", side, 11000)).ok).toBe(true);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("jojo_resolve_sheet_conflict", {
      p_conflict_id: "c", p_choice: side, p_expected_value: 11000,
    });
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
    expect(revalidatePath).toHaveBeenCalledWith("/admin", "layout");
  });
  it.each([
    ["SC001", "permission"], ["SC002", "already settled"], ["SC003", "shop value has changed"],
    ["SC004", "cannot be settled"], ["SC005", "not valid"], ["SC006", "agreement is missing"],
    ["SC007", "no longer there"], ["P0002", "unknown brand"], ["P0003", "more than one"],
    ["23514", "catalogue rules"], ["22P02", "wrong format"], ["XX000", "could not be confirmed"],
  ])("maps %s without claiming partial settlement", async (code, message) => {
    rpc.mockResolvedValue({ error: { code, message: "internal details must not leak" } });
    const result = await resolveConflictAction("c", "sheet", null);
    expect(result.ok).toBe(false);
    expect(result.headline).toContain(message);
    expect(result.headline).not.toContain("internal");
    expect(result.headline).not.toContain("decision was recorded");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("does not claim rollback or auto-retry after a lost response", async () => {
    rpc.mockRejectedValue(new Error("network"));
    expect((await resolveConflictAction("c", "sheet", 1)).headline).toContain("could not be confirmed");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("denies before constructing the session client", async () => {
    vi.mocked(authorize).mockResolvedValue({ ok: false, message: "Denied" } as never);
    expect((await resolveConflictAction("c", "sheet", null)).ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
  it("rejects invalid choices before RPC", async () => {
    expect((await resolveConflictAction("c", "bad" as "sheet", null)).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("saved sync results", () => {
  it("requires catalogue access before reading an entry", async () => {
    vi.mocked(authorize).mockResolvedValue({ ok: false } as never);
    await expect(syncHistoryAction(0)).rejects.toThrow();
    expect(authorize).toHaveBeenCalledWith("catalogue.sync");
    expect(getServerSupabase).not.toHaveBeenCalled();
  });

  it("selects just the requested snapshot and excludes diagnostics", async () => {
    const breakdown = { version: 1, dryRun: true, stock: "demo", incoming: [], outgoing: [], reports: [] };
    const row = { id: "j", created_at: "now", status: "failed", error_detail: { breakdown, diagnostics: "private" } };
    const query = {
      select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: [row], count: 3, error: null }),
    };
    vi.mocked(getServerSupabase).mockResolvedValue({ from: () => query } as never);
    expect(await syncHistoryAction(1)).toEqual({ entry: { id: "j", at: "now", failed: true, breakdown }, total: 3 });
    expect(query.range).toHaveBeenCalledWith(1, 1);
    expect(query.eq).toHaveBeenCalledWith("error_detail->breakdown->>version", "1");
  });

  it("blocks stock export when demo detection is unavailable", async () => {
    expect(await stockPolicy({ from() { throw Error("offline"); } } as never)).toBe("unknown");
  });
});
