import { describe, expect, it } from "vitest";
import { attemptFormData, prepareAttempt, type CheckoutIntent } from "./attempt-client";
import { canRecover, rememberSubmission, submittedTotal } from "./checkout-recovery";

function setup() {
  const entries = new Map<string, string>();
  const store = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  };
  const intent: CheckoutIntent = {
    fullName: "Test", phone: "0712000000", address: "Test street", email: "", instructions: "",
    note: "", landmark: "", cart: [{ sku: "LOCAL", quantity: 1 }], zoneSlug: "local",
    locale: "en", paymentPreference: "cash_on_delivery",
  };
  const attempt = prepareAttempt(store, intent, () => "11111111-1111-4111-8111-111111111111");
  return { store, attempt };
}

describe("reconnecting after Place Order", () => {
  it("never automatically places from a draft, legacy record, missing or changed order", () => {
    const { store, attempt } = setup();
    expect(canRecover(store, null, null, true)).toBe(false);
    expect(canRecover(store, attempt, attempt, true)).toBe(false);
    expect(canRecover(store, attempt, attempt, false)).toBe(true);
    rememberSubmission(store, attempt.key, 3500);
    expect(canRecover(store, attempt, null, true)).toBe(false);
    expect(canRecover(store, attempt, { ...attempt, key: "different" }, true)).toBe(false);
    expect(canRecover(store, attempt, { ...attempt, intent: { ...attempt.intent, address: "Other" } }, true)).toBe(false);
    for (const status of ["conflict", "correctable"] as const) {
      const other = { ...attempt, status };
      expect(canRecover(store, other, other, true)).toBe(false);
    }
  });
  it("only recovers the original key and values and never sends the display total", () => {
    const { store, attempt } = setup();
    rememberSubmission(store, attempt.key, 2400);
    expect(submittedTotal(store, attempt)).toBe(2400);
    expect(canRecover(store, attempt, attempt, true)).toBe(true);
    const retry = prepareAttempt(store, { ...attempt.intent, phone: "changed" }, () => { throw Error("new key"); }, "recover");
    expect(retry.key).toBe(attempt.key);
    expect(retry.intent).toEqual(attempt.intent);
    expect(attemptFormData(retry).has("totalTzs")).toBe(false);
  });
});
