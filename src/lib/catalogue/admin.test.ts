import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), shelf: vi.fn(), count: vi.fn(), rows: vi.fn(), eq: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: async () => mocks }));
vi.mock("@/lib/supabase/public", () => ({
  getPublicSupabase: () => ({ from: mocks.shelf }),
  publicStorageUrl: () => "/fixture.jpg",
}));
import { getAdminCatalogue } from "./admin";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  mocks.rows.mockResolvedValue({ data: [], error: null });
  mocks.count.mockResolvedValue({ count: 0, error: null });
  mocks.shelf.mockReturnValue({ select: async () => ({ count: 0, error: null }) });
  mocks.from.mockReturnValue({ select: (_columns: string, options?: {head?: boolean}) => {
    if (options?.head) return mocks.count();
    const q = { eq: mocks.eq, order: () => q, range: async () => { const result = await mocks.rows(); return { ...result, count: result.data?.length }; } }; return q;
  } });
});
it.each([true, false, null])("rejects identity failure with data %s", async (data) => {
  mocks.rpc.mockResolvedValue({ data, error: { message: "fixture outage" } });
  await expect(getAdminCatalogue()).rejects.toThrow();
  expect(mocks.from).not.toHaveBeenCalled();
  expect(mocks.shelf).not.toHaveBeenCalled();
});
it("rejects genuine non-staff as forbidden", async () => {
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  await expect(getAdminCatalogue()).rejects.toMatchObject({ name: "CatalogueForbiddenError" });
  expect(mocks.from).not.toHaveBeenCalled();
});
it("rejects missing identity", async () => {
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  await expect(getAdminCatalogue()).rejects.toThrow();
});
it("allows a genuinely empty catalogue when both counts confirm zero", async () => {
  await expect(getAdminCatalogue()).resolves.toMatchObject({ complete: true, products: [], totals: { all: 0 } });
  expect(mocks.shelf).toHaveBeenCalledWith("product_shelf");
  expect(mocks.count).toHaveBeenCalledOnce();
});
it("rejects RLS-empty staff rows while the public shelf contains products", async () => {
  mocks.shelf.mockReturnValue({ select: async () => ({ count: 95, error: null }) });
  await expect(getAdminCatalogue()).rejects.toThrow("Could not verify an empty catalogue");
});
it("rejects empty rows when only the staff count sees withheld products", async () => {
  mocks.count.mockResolvedValue({ count: 201, error: null });
  await expect(getAdminCatalogue()).rejects.toThrow("Could not verify an empty catalogue");
});
for (const result of [{ count: null, error: null }, { count: 0, error: { message: "outage" } }]) {
  it("fails closed when the shelf count is unavailable " + JSON.stringify(result), async () => {
    mocks.shelf.mockReturnValue({ select: async () => result });
    await expect(getAdminCatalogue()).rejects.toThrow();
  });
  it("fails closed when the staff count is unavailable " + JSON.stringify(result), async () => {
    mocks.count.mockResolvedValue(result);
    await expect(getAdminCatalogue()).rejects.toThrow();
  });
}
it("rejects missing product data rather than treating it as empty", async () => {
  mocks.rows.mockResolvedValue({ data: null, error: null });
  await expect(getAdminCatalogue()).rejects.toThrow();
});
it("rejects failed product reads", async () => {
  mocks.rows.mockResolvedValue({ data: [], error: { message: "outage" } });
  await expect(getAdminCatalogue()).rejects.toThrow();
  expect(mocks.shelf).not.toHaveBeenCalled();
});
it("returns normal staff rows without extra counts or public substitution", async () => {
  mocks.rows.mockResolvedValue({ data: [{
    id: "fixture", sku: "FIXTURE", display_name: "Isolated product", price_tzs: 2000,
    storefront_visible: true, inventory: { on_hand: 4, reserved: 1, available: 3 },
  }], error: null });
  await expect(getAdminCatalogue()).resolves.toMatchObject({
    complete: true, products: [{ sku: "FIXTURE", name: "Isolated product", stock: 4, available: 3 }],
    totals: { all: 1, visible: 1 },
  });
  expect(mocks.shelf).not.toHaveBeenCalled();
  expect(mocks.count).not.toHaveBeenCalled();
});

it("requests only the opened SKU and distinguishes missing detail from an empty catalogue", async () => {
  await expect(getAdminCatalogue("LP-001")).resolves.toMatchObject({ products: [] });
  expect(mocks.eq).toHaveBeenCalledWith("sku", "LP-001");
  expect(mocks.shelf).not.toHaveBeenCalled();
});
