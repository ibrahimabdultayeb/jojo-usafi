import "server-only";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { deliveryWeek, type DeliveryWeek } from "./delivery";
import { addDays, isShopDate, weekStart, type ShopDate } from "./progress/index";

/**
 * Delivery by zone and reason for every Monday week from `from`'s week to
 * `to`'s week, oldest first, read as the signed-in staff member (F10, S12).
 * A denied request, a missing week or a broken contract is unavailable (null),
 * never an empty "nothing failed".
 */
export async function getDeliveryWeeks(from: ShopDate, to: ShopDate): Promise<DeliveryWeek[] | null> {
  if (!isShopDate(from) || !isShopDate(to) || to < from) return null;
  const first = weekStart(from), last = weekStart(to);
  const size = Math.round((Date.parse(last) - Date.parse(first)) / (7 * 86_400_000)) + 1;
  if (size > 104) return null;
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_delivery_performance", { p_from: from, p_to: to });
    if (error) return null;
    const weeks = z.array(deliveryWeek).length(size).parse(data);
    return weeks.every((w, i) => w.start === addDays(first, 7 * i)) ? weeks : null;
  } catch {
    return null;
  }
}
