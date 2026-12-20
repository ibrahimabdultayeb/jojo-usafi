import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database, Json } from "@/lib/supabase/types";
import type { CheckoutIntent } from "./attempt";

// Local forward-migration contract. Replace this overlay with regenerated
// public Functions after the authorized migration/types workflow; do not
// hand-edit the generated database.types.ts or call a keyless fallback.
type AttemptDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      jojo_place_order_attempt: {
        Args: { p_attempt_key: string; p_intent: Json };
        Returns: Json;
      };
    };
  };
};

export function placeAttemptRpc(client: SupabaseClient<Database>, attemptKey: string, intent: CheckoutIntent) {
  return (client as unknown as SupabaseClient<AttemptDatabase>).rpc("jojo_place_order_attempt", {
    p_attempt_key: attemptKey,
    p_intent: intent,
  });
}

export const placedOrderSchema = z.object({
  order_id: z.string().uuid(),
  order_number: z.string().min(1),
  state: z.string(),
  subtotal_tzs: z.number().int().nonnegative(),
  delivery_fee_tzs: z.number().int().nonnegative(),
  total_tzs: z.number().int().nonnegative(),
  placed_at: z.string(),
  zone_name: z.string(),
  address: z.string(),
  payment_preference: z.enum(["cash_on_delivery", "digital_on_delivery"]),
  replayed: z.boolean(),
  items: z.array(z.object({
    sku: z.string(), name: z.string(), packSize: z.string().nullable(),
    quantity: z.number().int().positive(), lineTotal: z.number().int().nonnegative(),
  })).min(1),
});
export type PlacedOrder = z.infer<typeof placedOrderSchema>;
