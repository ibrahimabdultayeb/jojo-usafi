import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeOrder, type CheckoutInput } from "./checkout";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));
const rpc = vi.fn();
const key = "550e8400-e29b-41d4-a716-446655440000";
const input: CheckoutInput = {
  fullName: "Fixture Shopper", phone: "0712345678", zoneSlug: "fixture-zone",
  address: "Fixture address", paymentPreference: "cash_on_delivery", locale: "en",
};
const lines = [{ sku: "zz-a", quantity: 1 }];
const snapshot = {
  order_id: "550e8400-e29b-41d4-a716-446655440001", order_number: "JU-000123",
  state: "new", placed_at: "2026-12-09T00:00:00Z", subtotal_tzs: 10000,
  delivery_fee_tzs: 4000, total_tzs: 14000, zone_name: "Saved zone",
  address: "Fixture address", payment_preference: "cash_on_delivery", replayed: true,
  items: [{ sku: "ZZ-A", name: "Fixture", packSize: null, quantity: 1, lineTotal: 10000 }],
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getServiceRoleSupabase).mockReturnValue({ rpc } as never);
});
describe("keyed placement boundary", () => {
  it("only calls the keyed RPC with validated intent", async () => {
    rpc.mockResolvedValue({ data: snapshot, error: null });
    expect(await placeOrder(lines, input, key)).toEqual({ ok: true, order: snapshot });
    expect(rpc).toHaveBeenCalledWith("jojo_place_order_attempt", {
      p_attempt_key: key, p_intent: expect.objectContaining({
        phoneE164: "+255712345678", items: [{ sku: "ZZ-A", quantity: 1 }],
      }),
    });
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it.each(["", "invalid"])("refuses invalid key %s before getting a client", async invalid => {
    expect(await placeOrder(lines, input, invalid)).toMatchObject({ ok: false, code: "ATTEMPT_KEY_INVALID" });
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it("validates inputs even when called without the server action", async () => {
    expect(await placeOrder(lines, { ...input, address: "" }, key))
      .toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
  });
  it.each([
    ["JC001", "ATTEMPT_CONFLICT"], ["JC002", "ATTEMPT_KEY_INVALID"],
    ["23514", "CHECKOUT_REJECTED"], ["22023", "CHECKOUT_REJECTED"],
    ["PGRST000", "CHECKOUT_UNCERTAIN"], ["57014", "CHECKOUT_UNCERTAIN"],
  ])("maps %s to %s without leaking database text", async (databaseCode, code) => {
    rpc.mockResolvedValue({ data: null, error: { code: databaseCode, message: "private database detail" } });
    const result = await placeOrder(lines, input, key);
    expect(result).toMatchObject({ ok: false, code });
    expect(JSON.stringify(result)).not.toContain("private database detail");
  });
  it("recovers a lost response with the same key and payload", async () => {
    rpc.mockRejectedValueOnce(new Error("connection lost after commit"))
      .mockResolvedValueOnce({ data: snapshot, error: null });
    expect(await placeOrder(lines, input, key)).toMatchObject({ code: "CHECKOUT_UNCERTAIN" });
    expect(await placeOrder(lines, input, key)).toEqual({ ok: true, order: snapshot });
    expect(rpc.mock.calls[0]).toEqual(rpc.mock.calls[1]);
  });
  it.each([null, {}, { ...snapshot, items: [] }])("treats an incomplete response as ambiguous", async data => {
    rpc.mockResolvedValue({ data, error: null });
    expect(await placeOrder(lines, input, key)).toMatchObject({ code: "CHECKOUT_UNCERTAIN" });
  });
});
