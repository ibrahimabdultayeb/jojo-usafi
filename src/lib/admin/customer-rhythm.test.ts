import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { getCustomerRhythm } from "./customer-rhythm";
import { parseRhythm, reminderHref, reorderTiming, weeklyShare } from "./customer-rhythm-model";

vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const rpc = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(authorize).mockResolvedValue({ ok: true } as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

const empty = {
  today: "2026-12-21", orders: 0, returningOrders: 0, returningShare: null,
  weeks: [], categories: [], customers: [],
};
const contact = { id: "e131ce46-9ac0-43ad-b351-411db0f8fe22", phone: "+255700988011", marketingOptIn: true };

it.each([
  ["2026-12-15", "later"], ["2026-12-16", "due"], ["2026-12-17", "overdue"],
])("uses the first whole shop day after 1.25 times an 11.5-day median on %s", (today, status) => {
  expect(reorderTiming("2026-12-01", 11.5, today)).toEqual({ status, dueDate: "2026-12-16" });
});

it("includes equality and crosses the year boundary", () => {
  expect(reorderTiming("2026-12-22", 8, "2027-01-01")).toEqual({ status: "due", dueDate: "2027-01-01" });
});

it.each([0, null])("never treats a missing or zero interval as overdue (%s)", gap => {
  expect(reorderTiming("2026-01-01", gap, empty.today)).toEqual({ status: "unknown", dueDate: null });
});

it("does not accept unsupported two-order estimates or a contradictory deadline", () => {
  const row = {
    ...contact, name: "Local example", orders: 2, displayPhone: null, category: "Soap", spendTzs: 1000,
    firstOrder: "2026-11-15", lastOrder: "2026-12-11", daysSince: 10, intervalDays: 8,
    dueDate: "2026-12-21", status: "due", products: [],
  };
  const report = { ...empty, orders: 21, returningOrders: 20, returningShare: 20 / 21,
    customers: [row], categories: [{ name: "Soap", days: 8, samples: 20 }] };
  expect(parseRhythm(report)).toEqual(report);
  expect(() => parseRhythm({ ...report, categories: [] })).toThrow();
  expect(() => parseRhythm({ ...report, customers: [{ ...row, status: "later" }] })).toThrow();
});

it("only creates a WhatsApp URL for an opted-in, linked phone", () => {
  expect(reminderHref(contact)).toBe("https://wa.me/255700988011");
  expect(reminderHref({ ...contact, id: null })).toBeNull();
  expect(reminderHref({ ...contact, phone: "0700" })).toBeNull();
  expect(reminderHref({ ...contact, marketingOptIn: false })).toBeNull();
});

it("uses only earlier weeks in typical and never substitutes an older week", () => {
  const weeks = ["2026-12-14", "2026-12-07", "2026-11-30"].map((start, index) => ({
    start, orders: 10, returning: [9, 2, 4][index],
  }));
  const result = weeklyShare({ ...empty, weeks });
  expect(result?.share).toBe(0.9);
  expect(result?.typical?.value).toBeCloseTo(0.3);
  expect(weeklyShare({ ...empty, weeks: weeks.slice(1) })).toBeNull();
});

it("denies the role before making a query and honors database refusal", async () => {
  vi.mocked(authorize).mockResolvedValueOnce({ ok: false } as never);
  expect((await getCustomerRhythm()).state).toBe("forbidden");
  expect(authorize).toHaveBeenCalledWith("analytics.view");
  expect(getServerSupabase).not.toHaveBeenCalled();
  rpc.mockResolvedValueOnce({ error: { code: "42501" } });
  expect((await getCustomerRhythm()).state).toBe("forbidden");
});

it("keeps empty, malformed and offline responses distinct", async () => {
  rpc.mockResolvedValueOnce({ data: empty }).mockResolvedValueOnce({ data: {} })
    .mockRejectedValueOnce(new Error("offline"));
  expect(await getCustomerRhythm()).toEqual({ state: "ready", report: empty });
  expect((await getCustomerRhythm()).state).toBe("unavailable");
  expect((await getCustomerRhythm()).state).toBe("unavailable");
});
