import { expect, it, vi } from "vitest";
import { getProductDetails } from "./product-details";

const from = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: () => ({from}) }));

it("requests only the selected product and locale, without filling missing instructions", async () => {
  const row = { benefits: "Test", directions: null, safety: null };
  const query = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValueOnce({ data: row }).mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ error: { message: "offline" } }),
  };
  from.mockReturnValue(query);
  expect(await getProductDetails("P", "sw")).toEqual(row);
  expect(from).toHaveBeenCalledWith("product_content");
  expect(query.eq.mock.calls).toEqual([["product_id", "P"], ["locale", "sw"]]);
  expect(await getProductDetails("P", "en")).toBeNull();
  await expect(getProductDetails("P", "sw")).rejects.toThrow("Product details unavailable");
});
