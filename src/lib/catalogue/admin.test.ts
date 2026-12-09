import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: async () => mocks }));
import { getAdminCatalogue } from "./admin";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({ select: () => ({ order: async () => ({ data: [], error: null }) }) });
});
it.each([true, false, null])("rejects identity failure with data %s", async (data) => {
  mocks.rpc.mockResolvedValue({ data, error: { message: "fixture outage" } });
  await expect(getAdminCatalogue()).rejects.toThrow();
  expect(mocks.from).not.toHaveBeenCalled();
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
it("allows verified staff empty catalogue", async () => {
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  await expect(getAdminCatalogue()).resolves.toMatchObject({ complete: true, products: [] });
});
