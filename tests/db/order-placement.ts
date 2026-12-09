import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { CartLine } from "@/lib/commerce/checkout";
import { canonicalCheckoutIntent } from "@/lib/commerce/attempt";
import { placeAttemptRpc } from "@/lib/commerce/attempt-rpc";

/** Existing scenario inputs; map to the canonical intent without changing fixtures. */
export type ScenarioOrderInput = {
  p_items: CartLine[];
  p_customer_name: string;
  p_customer_phone_e164: string;
  p_zone_slug: string;
  p_delivery_address: string;
  p_payment_preference: "cash_on_delivery" | "digital_on_delivery";
  p_customer_email?: string;
  p_delivery_landmark?: string;
  p_delivery_instructions?: string;
  p_customer_note?: string;
  p_locale?: "en" | "sw";
};

export function scenarioOrderIntent(values: ScenarioOrderInput) {
  return canonicalCheckoutIntent(values.p_items, {
    fullName: values.p_customer_name,
    phone: values.p_customer_phone_e164,
    zoneSlug: values.p_zone_slug,
    address: values.p_delivery_address,
    paymentPreference: values.p_payment_preference,
    email: values.p_customer_email,
    landmark: values.p_delivery_landmark,
    instructions: values.p_delivery_instructions,
    note: values.p_customer_note,
    locale: values.p_locale ?? "en",
  });
}

/** One invocation = one intended order, including independent concurrent calls.
 * No retries/fallbacks, credentials or client creation here. Replay tests use
 * placeAttemptRpc with their explicit saved key instead.
 */
export function placeScenarioOrder(client: SupabaseClient<Database>, values: ScenarioOrderInput) {
  return placeAttemptRpc(client, randomUUID(), scenarioOrderIntent(values));
}
