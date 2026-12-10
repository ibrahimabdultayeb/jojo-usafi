import { afterEach, expect, it, vi } from "vitest";
import { getReports } from "./reports";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("server-only",()=>({}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
afterEach(()=>vi.useRealTimers());
it("counts collections by Tanzania payment day independently of placement day",async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date("2026-12-10T00:30:00+03:00"));
  const or=vi.fn();
  vi.mocked(getServerSupabase).mockResolvedValue({from:(table:string)=>{
    let detailed=false; let offset=0;
    const q={range:(from:number)=>{offset=from;return q;},select:(cols:string)=>{detailed=cols.includes("paid_at");return q;},or:(filter:string)=>{or(filter);return q;},eq:()=>q,order:()=>q,
      then:(done:(v:unknown)=>unknown)=>Promise.resolve({error:null,data:offset===0&&table==="orders"&&detailed?[
        {total_tzs:10000,state:"completed",placed_at:"2026-10-01T10:00:00Z",paid_at:"2026-12-09T21:15:00Z",payment_status:"paid"},
        {total_tzs:20000,state:"completed",placed_at:"2026-12-09T20:00:00Z",paid_at:"2026-12-09T20:30:00Z",payment_status:"paid"},
        {total_tzs:30000,state:"new",placed_at:"2026-12-09T21:20:00Z",paid_at:null,payment_status:"unpaid"},
      ]:[]}).then(done)};
    return q;
  }} as never);
  const report=await getReports();
  expect(report.today).toEqual({orders:1,salesTzs:10000,averageTzs:10000});
  expect(or).toHaveBeenCalledWith(expect.stringContaining("paid_at.gte."));
});
