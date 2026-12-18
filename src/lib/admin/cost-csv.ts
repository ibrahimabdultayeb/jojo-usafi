import { parse } from "csv-parse/browser/esm/sync";
import { duplicateSkus, parseCost, type CostProduct } from "./cost-prices";

export const maxFileBytes = 512 * 1024;
type PreviewRow = CostProduct & {
  line: number;
  input: string;
  note: string;
  cost: number | null;
  status: "ready" | "invalid" | "unknown" | "duplicate" | "unchanged";
};

export function previewCosts(csv: string, products: CostProduct[]): PreviewRow[] {
  const records: string[][] = parse(csv, {
    bom: true, skip_empty_lines: true, relax_column_count: true,
  });
  const header = records.shift()?.map(cell => cell.trim().toLowerCase());
  if (!header || !["sku,unit_cost_tzs", "sku,unit_cost_tzs,note"].includes(header.join(",")) ||
      header.some(cell => cell.includes(",")) || !records.length) throw new Error("Invalid cost CSV");

  const catalogue = new Map(products.map(product => [product.sku, product.current]));
  const rows = records.map(([sku, input = "", note = ""], index) => ({
    sku: sku.trim(), input: input.trim(), note: note.trim(), line: index + 2,
    shape: records[index].length === header.length || (header.length === 3 && records[index].length === 2),
  }));
  const duplicates = duplicateSkus(rows);
  return rows.map(({ sku, input, note, line, shape }) => {
    const current = catalogue.get(sku) ?? null;
    const cost = parseCost(input);
    const status = !shape || !sku || cost === null || note.includes("\0") ? "invalid"
      : duplicates.has(sku) ? "duplicate"
      : !catalogue.has(sku) ? "unknown"
      : cost === current ? "unchanged" : "ready";
    return { line, sku, current, cost, input, note, status };
  });
}

export function costTemplate(products: CostProduct[]) {
  const rows = products.map(({ sku, current }) => {
    const safe = /^[=+@\-\t\r]/.test(sku) ? "'" + sku : sku;
    return '"' + safe.replaceAll('"', '""') + '",' + (current ?? "") + ",";
  });
  return ["sku,unit_cost_tzs,note", ...rows, ""].join("\r\n");
}
