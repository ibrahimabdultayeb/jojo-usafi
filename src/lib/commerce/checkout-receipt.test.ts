import { describe, expect, it } from "vitest";
import { LAST_ORDER_KEY, RECEIPT_KEY, readReceipt, saveReceipt, trackFromTab } from "./checkout-receipt";

function session() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  };
}
const receipt = {
  name: "Local test", phone: "0712884210",
  order: {
    orderNumber: "JU-000100", totalTzs: 5000, subtotalTzs: 4000, deliveryFeeTzs: 1000,
    zoneName: "Test", address: "Test street", paymentPreference: "cash_on_delivery",
    items: [{ sku: "TEST", name: "Test item", packSize: null, quantity: 1, lineTotal: 4000 }],
  },
};

describe("same-tab order receipt", () => {
  it("restores the summary without an action, a token or a second placement", () => {
    const tab = session();
    const order = { ...receipt.order, orderId: "internal" };
    saveReceipt(tab, { ...receipt, order });
    expect(readReceipt(tab)).toEqual(receipt);
    expect(readReceipt(session())).toBeNull();
    tab.setItem(RECEIPT_KEY, "{}");
    expect(readReceipt(tab)).toBeNull();
  });

  it("keeps the saved brand and variant on refresh while accepting older receipts", () => {
    const tab = session();
    const item = { ...receipt.order.items[0], brandName: "Saved brand", variant: "Lemon" };
    saveReceipt(tab, { ...receipt, order: { ...receipt.order, items: [item] } });
    expect(readReceipt(tab)?.order.items).toEqual([item]);
    saveReceipt(tab, receipt);
    expect(readReceipt(tab)).toEqual(receipt);
  });

  it("only auto-checks the order linked from this tab's receipt", () => {
    const tab = session();
    saveReceipt(tab, receipt);
    expect(trackFromTab(tab, "JU-000100")).toEqual({ order: "JU-000100", phone: receipt.phone, autoCheck: true });
    expect(trackFromTab(tab, "JU-000101")).toBeNull();
    expect(trackFromTab(tab, "")?.autoCheck).toBe(false);
    tab.removeItem(RECEIPT_KEY);
    expect(trackFromTab(tab, "JU-000100")?.autoCheck).toBe(false);
    tab.removeItem(LAST_ORDER_KEY);
    expect(trackFromTab(tab, "JU-000100")).toBeNull();
  });
});
