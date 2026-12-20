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
    const q={range:()=>Promise.resolve(result),select:()=>q,gte:()=>q,like:()=>q,or:()=>q,eq:()=>q,in:()=>q,order:()=>q,limit:()=>q,maybeSingle:()=>q,then:(done:(v:unknown)=>unknown)=>Promise.resolve(result).then(done)};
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

it("keeps a failed check independent of the previous applied sync", async () => {
  const jobs = [
    { status: "applied", created_at: "2026-12-10", idempotency_key: "run:live" },
    { status: "failed", created_at: "2026-12-11", idempotency_key: "run:dry", error_message: "Google Sheets timed out." },
  ];
  vi.mocked(getServerSupabase).mockResolvedValue({ from(table: string) {
    let rows = jobs.slice().reverse();
    const q = {
      select: () => q, order: () => q, limit: () => q, count: 1, error: null,
      eq(column: string, value: string) {
        if (column === "status") rows = rows.filter(row => row.status === value);
        return q;
      },
      like(_: string, value: string) {
        rows = rows.filter(row => row.idempotency_key.endsWith(value.slice(1)));
        return q;
      },
      or(value: string) {
        expect(value).toContain("not.like");
        rows = rows.filter(row => !row.idempotency_key.endsWith(":dry"));
        return q;
      },
      maybeSingle: () => ({ data: table === "sync_jobs" ? rows[0] : null, error: null }),
    };
    return q;
  }} as never);
  const overview = await getSyncOverview();
  expect(overview.lastRun?.status).toBe("applied");
  expect(overview.lastSuccess).toBe("2026-12-10");
  expect(overview.lastCheck?.error).toContain("timed out");
});
