import { beforeEach, expect, it, vi } from "vitest";
import { saveProductAction, saveZoneAction } from "./actions";
import { saveWebsiteAction, saveBusinessAction } from "./owner-actions";
import type { WebsiteContent } from "./settings";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
const old = "2026-12-10T10:00:00.123456+00:00", next = "2026-12-10T10:01:00.654321+00:00";
const q = { update: vi.fn(), eq: vi.fn(), select: vi.fn() };
beforeEach(() => {
  vi.resetAllMocks();
  q.update.mockReturnValue(q); q.eq.mockReturnValue(q);
  q.select.mockResolvedValue({ data: [{ id: "id", updated_at: next }], error: null });
  vi.mocked(authorize).mockResolvedValue({ ok: true, staff: { adminId: "m", name: "Manager" } } as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ from: () => q } as never);
  vi.mocked(getServiceRoleSupabase).mockReturnValue({ from: () => ({ insert: async () => ({ error: null }) }) } as never);
});
const scenarios = [
  ["product", (version?: string) => saveProductAction("p", { priceTzs: 10000, offerPriceTzs: null, storefrontVisible: true, featured: false, bestSeller: false, lifecycle: "active" }, version)],
  ["zone", (version?: string) => saveZoneAction("z", { name: "Area", feeTzs: 0, freeDelivery: true, active: true, sortPriority: 0 }, version)],
  ["website", (version?: string) => saveWebsiteAction({ heroCtaHref: "/" } as WebsiteContent, version)],
  ["settings", (version?: string) => saveBusinessAction({ phoneE164: null, whatsappE164: null, contactEmail: null, addressLine: null, logoMediaId: null }, { warningMinutes: null, expiryMinutes: null }, version)],
] as const;
it.each(scenarios)("%s compares the exact loaded version", async (_name, save) => {
  expect((await save(old)).ok).toBe(true);
  expect(q.eq).toHaveBeenCalledWith("updated_at", old);
});
it.each(scenarios)("%s rejects stale/no-access rows without auditing", async (_name, save) => {
  q.select.mockResolvedValue({ data: [], error: null });
  const result = await save(old);
  expect(result.ok).toBe(false);
  expect(result.message).toContain("Someone else changed this");
  expect(getServiceRoleSupabase).not.toHaveBeenCalled();
});
it.each(scenarios)("%s refuses a missing version before querying", async (_name, save) => {
  expect((await save()).ok).toBe(false);
  expect(getServerSupabase).not.toHaveBeenCalled();
});
it("returns the exact committed version for the next autosave", async () => {
  expect((await scenarios[2][1](old)).updatedAt).toBe(next);
  expect((await scenarios[3][1](old)).updatedAt).toBe(next);
  expect((await scenarios[0][1](old)).updatedAt).toBe(next);
});
