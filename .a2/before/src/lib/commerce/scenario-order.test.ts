import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { placeScenarioOrder, scenarioOrderIntent, type ScenarioOrderInput } from "../../../tests/db/order-placement";
const input: ScenarioOrderInput = {
  p_items: [{ sku: " zz-unit ", quantity: 1 }, { sku: "ZZ-UNIT", quantity: 2 }],
  p_customer_name: " Fixture Shopper ",
  p_customer_phone_e164: "+255700000001",
  p_zone_slug: " fixture-zone ",
  p_delivery_address: " Fixture address ",
  p_payment_preference: "cash_on_delivery",
};
describe("DB scenario keyed placement adapter (offline)", () => {
  it("maps all customer intent fields and canonicalizes through the shared implementation", () => {
    expect(scenarioOrderIntent({ ...input, p_customer_email: " fixture@example.test ",
      p_delivery_landmark: " Gate ", p_delivery_instructions: " Ring ",
      p_customer_note: " QA-RUN:fixture ", p_locale: "sw",
      p_payment_preference: "digital_on_delivery" })).toEqual({
      version: 1, items: [{ sku: "ZZ-UNIT", quantity: 3 }],
      customerName: "Fixture Shopper", phoneE164: "+255700000001",
      zoneSlug: "fixture-zone", address: "Fixture address",
      email: "fixture@example.test", landmark: "Gate", instructions: "Ring",
      note: "QA-RUN:fixture", locale: "sw", paymentPreference: "digital_on_delivery",
    });
  });
  it("preserves omitted optionals without inventing run markers", () => {
    expect(scenarioOrderIntent(input)).toMatchObject({
      email: "", landmark: "", instructions: "", note: "", locale: "en",
    });
  });
  it("gives distinct intended orders distinct UUIDs and preserves raw RPC responses", async () => {
    const response = { data: null, error: { code: "42501", message: "denied" } };
    const rpc = vi.fn().mockResolvedValue(response);
    const client = { rpc } as unknown as SupabaseClient<Database>;
    const results = await Promise.all(Array.from({ length: 5 }, () => placeScenarioOrder(client,input)));
    expect(results.every(result => result === response)).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(5);
    const keys = rpc.mock.calls.map(([name, args]) => {
      expect(name).toBe("jojo_place_order_attempt");
      expect(args.p_intent).toEqual(scenarioOrderIntent(input));
      expect(args.p_attempt_key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      return args.p_attempt_key;
    });
    expect(new Set(keys).size).toBe(5);
  });
  it("does not retry an uncertain request or turn rejection into success", async () => {
    const error = new Error("transport lost");
    const rpc = vi.fn().mockRejectedValue(error);
    await expect(placeScenarioOrder({ rpc } as unknown as SupabaseClient<Database>,input)).rejects.toBe(error);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
