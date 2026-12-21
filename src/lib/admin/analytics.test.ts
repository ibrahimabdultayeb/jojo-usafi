import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAnalyticsOverview, getAnalyticsFunnel, getAnalyticsProducts, getAnalyticsSearches,
  getAnalyticsSourcesDevices, getAnalyticsTopPages, getAnalyticsCustomers } from "./analytics";
vi.mock("server-only",()=>({}));
vi.mock("@/lib/supabase/server",()=>({ getServerSupabase:vi.fn() }));
const rpc=vi.fn();
const range={from:"2026-12-18T21:00:00Z",to:"2026-12-19T21:00:00Z"};
beforeEach(()=>{
  rpc.mockReset();
  vi.mocked(getServerSupabase).mockResolvedValue({rpc} as never);
});
it("preserves pre-tracking and true zeros with no money for order staff",async()=>{
  const period={sessions:0,sessions_with_order:0,conversion:null,completed_orders:0};
  const data={current:period,previous:period,...range,tracking_since:null,retained_from:range.from,
    refreshed_at:range.to,time_zone:"Africa/Dar_es_Salaam"};
  rpc.mockResolvedValue({data,error:null});
  expect(await getAnalyticsOverview({...range,source:"campaign",device:"tablet",zone:"local",category:"soap"})).toEqual(data);
  expect(rpc).toHaveBeenCalledWith("jojo_analytics_overview",{
    p_from:range.from,p_to:range.to,p_source:"campaign",p_device:"tablet",p_zone:"local",p_category:"soap",
  });
});
it("returns unavailable on session, transport, role and contract failures",async()=>{
  for (const read of [getAnalyticsOverview,getAnalyticsFunnel,getAnalyticsProducts,getAnalyticsSearches,
    getAnalyticsSourcesDevices,getAnalyticsTopPages,getAnalyticsCustomers]) {
    vi.mocked(getServerSupabase).mockRejectedValueOnce(new Error("signed out"));
    rpc.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({error:{code:"42501"}})
      .mockResolvedValueOnce({data:{}});
    for (let i=0;i<4;i++) expect(await read(range)).toBeNull();
  }
});

it("retains valid windows and fails closed on invalid exclusions", async () => {
  const data = { ...range, tracking_since: range.from, retained_from: range.from,
    refreshed_at: range.to, time_zone: "Africa/Dar_es_Salaam", pages: [] };
  const window = { starts_at: "2026-12-19T11:00:00+03:00", ends_at: "2026-12-19T12:00:00+03:00" };
  rpc.mockResolvedValueOnce({ data: { ...data, exclusions: [{ ...window, reason: "private" }] } });
  expect(await getAnalyticsTopPages(range)).toEqual({ ...data, exclusions: [window] });
  for (const exclusions of [null, [{}], [{ ...window, starts_at: "invalid" }], [{ ...window, ends_at: window.starts_at }]]) {
    rpc.mockResolvedValueOnce({ data: { ...data, exclusions } });
    expect(await getAnalyticsTopPages(range)).toBeNull();
  }
});
