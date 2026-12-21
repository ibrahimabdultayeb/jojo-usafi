import "server-only";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { can, type Role } from "./permissions";

const count = z.int().nonnegative();
const date = z.iso.date();
const row = z.object({
  product_id: z.uuid(), sku: z.string().min(1), name: z.string().min(1),
  lifecycle: z.enum(["active", "hidden", "archived", "draft"]),
  available: count.nullable(), leadDays: count, outDays: count.nullable(),
  windowDays: z.union([z.literal(28), z.literal(90)]), units: count,
  inStockDays: z.number().nonnegative().nullable(), pace: z.number().positive().nullable(),
  daysLeft: z.number().nonnegative().nullable(), runOut: date.nullable(), orderBy: date.nullable(),
  suggested: count.nullable(), views: count.nullable(),
});
const management = row.extend({
  slow: z.boolean(), lastSaleDays: count.nullable(), stockValueTzs: count.nullable(),
});
const supplier = z.object({ id: z.uuid(), name: z.string(), lead: count.nullable() });
const common = z.object({ today: date, defaultLead: count, cover: z.int().positive(), rows: z.array(row) });
const full = common.extend({ suppliers: z.array(supplier), rows: z.array(management) });

export type ForecastRow = z.infer<typeof row> & Partial<z.infer<typeof management>>;
export type Forecast = Omit<z.infer<typeof common>, "rows"> & {
  rows: ForecastRow[];
  suppliers?: z.infer<typeof supplier>[];
};

/** Strip private keys for staff even if a future RPC regresses. */
export function parseForecast(input: unknown, money: boolean): Forecast {
  const result = (money ? full : common).parse(input);
  for (const r of result.rows) {
    const projected = r.pace !== null;
    if ([r.daysLeft, r.runOut, r.orderBy, r.suggested].some(value => (value !== null) !== projected)
      || (projected && (r.available === null || r.units < 5 || (r.inStockDays ?? 0) < 7))
      || (r.inStockDays ?? 0) > r.windowDays) {
      throw new Error("Invalid stock forecast");
    }
  }
  return result;
}

export async function getStockForecast(role: Role): Promise<Forecast | null> {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_stock_forecast");
    return error ? null : parseForecast(data, can(role, "analytics.view"));
  } catch {
    return null;
  }
}
