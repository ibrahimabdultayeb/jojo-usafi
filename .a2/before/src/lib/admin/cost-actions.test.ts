import { beforeEach, expect, it, vi } from "vitest";
import { appendCosts } from "./cost-actions";

const { catalogue, insert } = vi.hoisted(() => ({ catalogue: vi.fn(), insert: vi.fn() }));
vi.mock("./cost-data", () => ({ costCatalogue: catalogue }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  getServerSupabase: async () => ({ from(table: string) {
    expect(table).toBe("product_costs");
    return { insert };
  } }),
}));

const entry = { sku: "A", current: null, cost: 0, note: " Batch " };
beforeEach(() => {
  vi.resetAllMocks();
  catalogue.mockResolvedValue(["A", "B", "C"].map(sku => ({ sku, current: null, id: "fixture-" + sku })));
});

it("does not write anything if the staff check denied access", async () => {
  catalogue.mockResolvedValue(null);
  expect(await appendCosts([entry])).toEqual(["denied"]);
  expect(insert).not.toHaveBeenCalled();
});

it("rechecks amounts, duplicate SKUs and stale previews before writing", async () => {
  expect(await appendCosts([entry, entry, { ...entry, sku: "B", cost: -1 },
    { ...entry, sku: "C", current: 5 }, { ...entry, sku: "Z" }]))
    .toEqual(["duplicate", "duplicate", "invalid", "stale", "unknown"]);
  expect(insert).not.toHaveBeenCalled();
});

it("uses database IDs and defaults and returns each outcome in input order", async () => {
  insert.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: {}, status: 400 })
    .mockRejectedValueOnce(new Error("Connection dropped"));
  const forged = { ...entry, set_by: "other", product_id: "untrusted" };
  expect(await appendCosts([forged, { ...entry, sku: "B" }, { ...entry, sku: "C" }]))
    .toEqual(["saved", "failed", "uncertain"]);
  expect(insert).toHaveBeenNthCalledWith(1, { product_id: "fixture-A", unit_cost_tzs: 0, note: "Batch" });
});
