"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getServerSupabase } from "@/lib/supabase/server";
import { costCatalogue } from "./cost-data";
import { duplicateSkus, maxCost, type CostChange, type CostResult } from "./cost-prices";

const amount = z.number().int().min(0).max(maxCost);
const change = z.object({
  sku: z.string().trim().min(1),
  current: amount.nullable(),
  cost: amount,
  note: z.string().trim().refine(value => !value.includes("\0")),
});

// Both forms use this boundary. Never trust client product IDs, authors or timestamps.
export async function appendCosts(input: CostChange[]): Promise<CostResult[]> {
  if (!Array.isArray(input) || !input.length) return [];
  const catalogue = await costCatalogue();
  if (!catalogue) return input.map(() => "denied");
  const products = new Map(catalogue.map(product => [product.sku, product]));
  const rows = input.map(row => change.safeParse(row).data);
  const duplicates = duplicateSkus(rows.flatMap(row => row ? [row] : []));
  const db = await getServerSupabase();
  const results: CostResult[] = [];

  // Independent inserts isolate row failures. Bound concurrent requests even on a full template.
  for (let i = 0; i < rows.length; i += 8) {
    const batch = await Promise.all(rows.slice(i, i + 8).map(async (row): Promise<CostResult> => {
      if (!row) return "invalid";
      if (duplicates.has(row.sku)) return "duplicate";
      const product = products.get(row.sku);
      if (!product) return "unknown";
      if (product.current === row.cost) return "unchanged";
      if (product.current !== row.current) return "stale";
      try {
        const { error, status } = await db.from("product_costs").insert({
          product_id: product.id, unit_cost_tzs: row.cost, note: row.note || null,
        });
        if (!error) return "saved";
        if (status === 401 || status === 403) return "denied";
        return status >= 400 && status < 500 ? "failed" : "uncertain";
      } catch {
        return "uncertain";
      }
    }));
    results.push(...batch);
  }
  if (results.some(result => result === "saved" || result === "uncertain")) {
    revalidatePath("/admin/products", "layout");
    revalidatePath("/admin");
  }
  return results;
}
