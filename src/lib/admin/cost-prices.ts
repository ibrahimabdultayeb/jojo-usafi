export type CostProduct = { sku: string; current: number | null };
export type CostChange = CostProduct & { cost: number; note: string };
export type CostHistory = { at: string; cost: number; who: string | null; note: string | null };
export type CostResult = "saved" | "denied" | "invalid" | "unknown" | "duplicate" | "stale" | "unchanged" | "failed" | "uncertain";

// product_costs.unit_cost_tzs is a nonnegative PostgreSQL integer.
export const maxCost = 2147483647;
export function parseCost(input: string) {
  const digits = input.trim();
  return /^[0-9]+$/.test(digits) && Number(digits) <= maxCost ? Number(digits) : null;
}

export function marginPercent(selling: number, cost: number | null) {
  if (cost === null || selling <= 0) return null;
  return (selling - cost) / selling * 100;
}

export function duplicateSkus(rows: { sku: string }[]) {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { sku } of rows) {
    if (seen.has(sku)) duplicates.add(sku);
    seen.add(sku);
  }
  return duplicates;
}
