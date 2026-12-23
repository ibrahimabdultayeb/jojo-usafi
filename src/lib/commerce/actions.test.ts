import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeOrderAction, trackOrderAction } from "./actions";
import { placeOrder, quoteCart } from "./checkout";
import { emptyCheckoutState, emptyTrackState, orderItemName } from "./state";

import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getPublicSupabase } from "@/lib/supabase/public";
import { getDictionary } from "@/lib/i18n";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));

function mockOrderLabels() {
  const query = {
    from: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(), abortSignal: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ error: null, data: { order_items: [
      { sku: "OTHER", brand_name: "Other", variant_label: null },
      { sku: "EP01-A02", brand_name: "Saved brand", variant_label: "Lemon" },
    ] } }),
  };
  vi.mocked(getServiceRoleSupabase).mockReturnValue(query as never);
  return query;
}
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: vi.fn() }));
vi.mock("./checkout", async (loadOriginal) => ({
  ...await loadOriginal<typeof import("./checkout")>(),
  placeOrder: vi.fn(),
  quoteCart: vi.fn(),
}));

function checkoutForm(cart: unknown) {
  const form = new FormData();
  form.set("cart", JSON.stringify(cart));
  form.set("attemptKey", "550e8400-e29b-41d4-a716-446655440000");
  form.set("fullName", "Checkout Test");
  form.set("phone", "0712345678");
  form.set("zoneSlug", "upanga");
  form.set("address", "Test delivery address");
  form.set("paymentPreference", "cash_on_delivery");
  return form;
}

describe("guest checkout validation", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ["phone", "12345", "phone"], ["phone", "abc", "phoneDigits"], ["phone", "", "phoneRequired"],
    ["email", "invalid", "email"], ["fullName", " ", "fullName"],
    ["zoneSlug", "", "zoneSlug"], ["address", " a ", "address"],
  ])("returns a field reason for %s before calling the database", async (field, value, reason) => {
    const form = checkoutForm([{ sku: "EP01-A02", quantity: 1 }]);
    form.set(field, value);
    const result = await placeOrderAction(emptyCheckoutState, form);
    expect(result).toMatchObject({ code: "VALIDATION_ERROR", fieldErrors: { [field]: reason } });
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it("refuses a mixed basket instead of silently leaving out an invalid item", async () => {
    const form = checkoutForm([
      { sku: "EP01-A02", quantity: 1 },
      { sku: "EP04-A06", quantity: 0 },
    ]);

    const result = await placeOrderAction(emptyCheckoutState, form);

    expect(result.error).toMatch(/items and quantities/);
    expect(quoteCart).not.toHaveBeenCalled();
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it("returns an uncertain result without consulting a new quote", async () => {
    vi.mocked(placeOrder).mockResolvedValue({
      ok: false, code: "CHECKOUT_UNCERTAIN", message: "Retry this same attempt.",
    });
    const result = await placeOrderAction(emptyCheckoutState, checkoutForm([{ sku: "EP01-A02", quantity: 1 }]));
    expect(result.code).toBe("CHECKOUT_UNCERTAIN");
    expect(result.attemptKey).toBe("550e8400-e29b-41d4-a716-446655440000");
    expect(result.placed).toBeNull();
    expect(quoteCart).not.toHaveBeenCalled();
  });

  it.each([null, "", "not-a-uuid", "550e8400-e29b-41d4-a716-446655440000-extra"])(
    "rejects invalid attempt key %s before any RPC", async key => {
      const form = checkoutForm([{ sku: "EP01-A02", quantity: 1 }]);
      if (key === null) form.delete("attemptKey");
      else form.set("attemptKey", key);
      const result = await placeOrderAction(emptyCheckoutState, form);
      expect(result.code).toBe("ATTEMPT_KEY_INVALID");
      expect(result.placed).toBeNull();
      expect(placeOrder).not.toHaveBeenCalled();
      expect(quoteCart).not.toHaveBeenCalled();
    },
  );

  it.each([false, true])("returns the saved confirmation with replayed=%s", async replayed => {
    const labels = mockOrderLabels();
    vi.mocked(quoteCart).mockRejectedValue(new Error("current stock cannot be quoted"));
    vi.mocked(placeOrder).mockResolvedValue({ ok: true, order: {
      order_id: "550e8400-e29b-41d4-a716-446655440001", order_number: "JU-000123",
      state: "new", placed_at: "2026-12-09T00:00:00Z", subtotal_tzs: 10000,
      delivery_fee_tzs: 4000, total_tzs: 14000, zone_name: "Saved fixture zone",
      address: "Saved fixture address", payment_preference: "cash_on_delivery", replayed,
      items: [{ sku: "EP01-A02", name: "Saved fixture name", packSize: "5L", quantity: 1, lineTotal: 10000 }],
    } });
    const form = checkoutForm([{ sku: "EP01-A02", quantity: 1 }]);
    form.set("attemptKey", "550E8400-E29B-41D4-A716-446655440000");
    const result = await placeOrderAction(emptyCheckoutState, form);
    expect(result).toMatchObject({ error: null, code: null, replayed,
      attemptKey: "550e8400-e29b-41d4-a716-446655440000",
      placed: { orderId: "550e8400-e29b-41d4-a716-446655440001", orderNumber: "JU-000123", zoneName: "Saved fixture zone",
        address: "Saved fixture address", totalTzs: 14000,
        items: [{ name: "Saved fixture name", brandName: "Saved brand", variant: "Lemon", lineTotal: 10000 }] },
    });
    expect(labels.eq).toHaveBeenCalledWith("order_number", "JU-000123");
    expect(placeOrder).toHaveBeenCalledWith([{ sku: "EP01-A02", quantity: 1 }],
      expect.objectContaining({ fullName: "Checkout Test" }), "550e8400-e29b-41d4-a716-446655440000");
    expect(quoteCart).not.toHaveBeenCalled();
  });

  it("keeps a conflict distinct and preserves the key without an automatic new attempt", async () => {
    vi.mocked(placeOrder).mockResolvedValue({ ok: false, code: "ATTEMPT_CONFLICT", message: "Different details." });
    const result = await placeOrderAction(emptyCheckoutState, checkoutForm([{ sku: "EP01-A02", quantity: 1 }]));
    expect(result).toMatchObject({ code: "ATTEMPT_CONFLICT", placed: null,
      attemptKey: "550e8400-e29b-41d4-a716-446655440000" });
    expect(placeOrder).toHaveBeenCalledTimes(1);
  });

});


describe("checkout contact validation", () => {
  beforeEach(() => vi.resetAllMocks());
  it("rejects malformed email before any quote or order RPC", async () => {
    const form = checkoutForm([{ sku: "EP01-A02", quantity: 1 }]);
    form.set("email", "not-an-email");
    const result = await placeOrderAction(emptyCheckoutState, form);
    expect(result.error).toMatch(/email address/);
    expect(quoteCart).not.toHaveBeenCalled();
    expect(placeOrder).not.toHaveBeenCalled();
  });
});

describe("tracking recovery", () => {
  beforeEach(() => vi.resetAllMocks());
  function trackingForm(locale = "en") {
    const form = new FormData();
    form.set("locale", locale);
    form.set("orderNumber", " ju-test ");
    form.set("phone", "0712345678");
    return form;
  }
  it("contains transport failures without exposing server details", async () => {
    const rpc = vi.fn().mockRejectedValue(new Error("private connection information"));
    vi.mocked(getPublicSupabase).mockReturnValue({ rpc } as never);
    expect(await trackOrderAction(emptyTrackState, trackingForm())).toEqual({ error: getDictionary("en").track.unavailable, order: null });
  });
  it("uses the same localized answer for an unknown order or phone mismatch", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
    vi.mocked(getPublicSupabase).mockReturnValue({ rpc } as never);
    const result = await trackOrderAction(emptyTrackState, trackingForm("sw"));
    expect(result).toEqual({ error: getDictionary("sw").track.notFound, order: null });
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("jojo_track_order", { p_order_number: "JU-TEST", p_phone_e164: "+255712345678" });
  });
  it("matches the verified order's saved labels by SKU, independent of row order", async () => {
    const labels = mockOrderLabels();
    const data = { order_number: "JU-TEST", items: [{ sku: "EP01-A02", product_name: "Detergent" }] };
    const rpc = vi.fn().mockResolvedValue({ data, error: null });
    vi.mocked(getPublicSupabase).mockReturnValue({ rpc } as never);
    const { order } = await trackOrderAction(emptyTrackState, trackingForm());
    expect(labels.eq).toHaveBeenCalledWith("order_number", data.order_number);
    expect(order?.items).toHaveLength(1);
    const item = order!.items[0];
    expect(orderItemName(item.product_name, item)).toBe("Saved brand Detergent Lemon");

    // An unavailable supplemental read cannot erase a verified order.
    labels.single.mockRejectedValueOnce(new Error("Unavailable"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(await trackOrderAction(emptyTrackState, trackingForm())).toEqual({ order: data, error: null });
      expect(warn).toHaveBeenCalledOnce();
    } finally { warn.mockRestore(); }
  });
  it("validates the phone in the selected language before a lookup", async () => {
    const form = trackingForm("sw");
    form.set("phone", "123");
    expect(await trackOrderAction(emptyTrackState, form)).toEqual({ error: getDictionary("sw").track.invalidPhone, order: null });
    expect(getPublicSupabase).not.toHaveBeenCalled();
  });
});
