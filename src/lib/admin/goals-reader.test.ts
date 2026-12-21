import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { getProgressDays, type ProgressRow } from "./progress";
import { getGoals } from "./goals";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("./progress", () => ({ getProgressDays: vi.fn() }));
const rpc = vi.fn();
const weeks = [{ start: "2027-02-01", settings: { now: "2027-02-01T12:00:00+03:00" } }] as ProgressRow[];
const report = { today: "2027-02-01", goals: [], months: [] };
const scheduled = { period: "month", metric: "completedOrders", startsOn: "2027-03-01", target: 60 };
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

it("removes unexpected money rows in a staff response and leaves future targets unscored", async () => {
  rpc.mockResolvedValueOnce({ data: { ...report, goals: [scheduled, { ...scheduled, metric: "productSales" }] } });
  const result = await getGoals(weeks, "order_staff");
  expect(result?.rows).toEqual([{ goal: scheduled, start: scheduled.startsOn, scheduled: true, pace: null }]);
  expect(result?.suggestions).toBeNull();
  expect(getProgressDays).not.toHaveBeenCalled();
});

it("keeps missing history, permission errors and invalid data distinct from an empty list", async () => {
  rpc.mockResolvedValueOnce({ data: report }).mockResolvedValueOnce({ data: {} })
    .mockResolvedValueOnce({ error: { code: "42501" } }).mockResolvedValueOnce({ data: report });
  vi.mocked(getProgressDays).mockResolvedValueOnce(null);
  expect((await getGoals(weeks, "manager"))?.rows).toEqual([]);
  expect(await getGoals(weeks, "manager")).toBeNull();
  expect(await getGoals(weeks, "manager")).toBeNull();
  expect(await getGoals(weeks, "owner")).toBeNull();
});

it("uses the monthly median, never an average of daily medians, and withholds it for a gap", async () => {
  const monthly = {
    ...report, goals: [{ ...scheduled, metric: "timeToConfirm", startsOn: report.today }],
    months: [{ start: report.today, confirmed: 21, confirm: 17, visits: 0, converted: 0 }],
  };
  rpc.mockResolvedValue({ data: monthly });
  const days = (state: string) => [{ ...weeks[0],
    timeToConfirm: { cell: { state, why: "inProgress" }, sample: { kind: "medianTime", minutes: 50, n: 21 } },
  }] as ProgressRow[];
  vi.mocked(getProgressDays).mockResolvedValueOnce(days("partial")).mockResolvedValueOnce(days("notTrading"));
  expect((await getGoals(weeks, "manager"))?.rows[0].pace?.actual).toBe(17);
  expect((await getGoals(weeks, "manager"))?.rows[0].pace).toBeNull();
});
