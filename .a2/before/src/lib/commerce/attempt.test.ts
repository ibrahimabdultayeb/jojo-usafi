import { describe, expect, it } from "vitest";
import { canonicalCheckoutIntent } from "./attempt";
import type { CheckoutInput } from "./checkout";

const input: CheckoutInput = {
  fullName: "Fixture Shopper", phone: "0712345678", zoneSlug: "fixture-zone",
  address: "Fixture address", paymentPreference: "cash_on_delivery", locale: "en",
};
const lines = [{ sku: "ZZ-B", quantity: 1 }, { sku: "ZZ-A", quantity: 2 }];
const canonical = () => canonicalCheckoutIntent(lines, input);

describe("versioned checkout fingerprint input", () => {
  it("canonicalizes SKU order, case, duplicates, whitespace, phone and absent optional text", () => {
    const result = canonicalCheckoutIntent([
      { sku: " zz-a ", quantity: 1 }, { sku: "ZZ-B", quantity: 1 }, { sku: "ZZ-A", quantity: 1 },
    ], { ...input, fullName: " Fixture Shopper ", phone: "+255712345678",
      address: " Fixture address ", email: "", landmark: " ", instructions: "", note: "" });
    expect(result).toEqual(canonical());
    expect(JSON.stringify(result)).toBe(JSON.stringify(canonical()));
    expect(result.items).toEqual([{ sku: "ZZ-A", quantity: 2 }, { sku: "ZZ-B", quantity: 1 }]);
    expect(result.version).toBe(1);
  });
  it.each([
    { fullName: "Other Shopper" }, { phone: "0712345679" }, { email: "fixture@example.test" },
    { zoneSlug: "other-zone" }, { address: "Different address" }, { landmark: "New landmark" },
    { instructions: "Call first" }, { note: "Other note" },
    { paymentPreference: "digital_on_delivery" as const }, { locale: "sw" as const },
  ])("distinguishes changed validated customer intent %j", patch => {
    expect(canonicalCheckoutIntent(lines, { ...input, ...patch })).not.toEqual(canonical());
  });
  it("distinguishes changed quantities and SKUs", () => {
    expect(canonicalCheckoutIntent([{ sku: "ZZ-A", quantity: 1 }], input)).not.toEqual(canonical());
    expect(canonicalCheckoutIntent([{ sku: "ZZ-C", quantity: 2 }], input)).not.toEqual(canonical());
  });
  it("does not admit browser prices, stock, channel or an injected fingerprint", () => {
    const result = canonicalCheckoutIntent(
      [{ sku: "ZZ-A", quantity: 2, price: 1, available: 999 }] as unknown as typeof lines,
      { ...input, fingerprint: "forged", channel: "admin", totalTzs: 1 } as CheckoutInput,
    );
    expect(result).toEqual(canonicalCheckoutIntent([{ sku: "ZZ-A", quantity: 2 }], input));
    expect(JSON.stringify(result)).not.toMatch(/price|available|channel|fingerprint|totalTzs/);
  });
  it.each([
    [], [{ sku: " ", quantity: 1 }], [{ sku: "ZZ-A", quantity: 0 }],
    [{ sku: "ZZ-A", quantity: 1.5 }], [{ sku: "ZZ-A", quantity: 1000 }],
    [{ sku: "ZZ-A", quantity: 600 }, { sku: "zz-a", quantity: 400 }],
  ])("rejects invalid or oversized combined quantities: %j", (...entries) => {
    // it.each passes array entries as arguments; rebuild the original row.
    expect(() => canonicalCheckoutIntent(entries, input)).toThrow();
  });
});
