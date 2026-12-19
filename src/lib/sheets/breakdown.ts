import { COLUMNS, REPORT_COLUMNS, type CatalogueFields } from "./columns";
import { sheetCellsFor, STAMP, type SyncPlan } from "./plan";
import type { SheetSnapshot } from "./rows";

export type StockPolicy = "allow" | "demo" | "unknown";
export const STOCK = "SYSTEM AVAILABLE STOCK";
export type Example = { sku: string; before: string; after: string };
export type ColumnSummary = { header: string; count: number; examples: Example[] };
export type Breakdown = {
  version: 1;
  dryRun: boolean;
  stock: StockPolicy;
  incoming: ColumnSummary[];
  outgoing: ColumnSummary[];
  reports: ColumnSummary[];
};

// Drop a stamp that would otherwise make a stock-only change look like a write.
export function withoutStock(plan: SyncPlan, snapshot: SheetSnapshot): SyncPlan {
  const stamped = new Set(snapshot.rows.filter(r => String(r.cells[STAMP] ?? "").trim()).map(r => r.rowNumber));
  return {
    ...plan,
    headerCheck: { ...plan.headerCheck, toAppend: plan.headerCheck.toAppend.filter(h => h !== STOCK) },
    toSheet: plan.toSheet.flatMap(change => {
      if (!(STOCK in change.cells)) return [change];
      const cells = { ...change.cells };
      delete cells[STOCK];
      if (stamped.has(change.row) && Object.keys(cells).every(h => h === STAMP)) return [];
      return [{ ...change, cells }];
    }),
  };
}

function columns(headers: string[]) {
  return headers.map((header): ColumnSummary => ({ header, count: 0, examples: [] }));
}

function record(list: ColumnSummary[], header: string, sku: string, before: unknown, after: unknown) {
  const column = list.find(c => c.header === header);
  if (!column) return;
  column.count++;
  if (column.examples.length < 20) {
    column.examples.push({ sku, before: String(before ?? ""), after: String(after ?? "") });
  }
}

export function summarize(plan: SyncPlan, snapshot: SheetSnapshot, stock: StockPolicy, dryRun: boolean): Breakdown {
  const product = COLUMNS.filter(c => c.authority === "both").map(c => c.header);
  const incoming = columns([...product, "DESCRIPTION SW"]);
  const outgoing = columns(product);
  const reports = columns(REPORT_COLUMNS.map(c => c.header));
  const sheet = new Map(snapshot.rows.map(r => [r.rowNumber, r.cells]));

  for (const change of plan.toDatabase) {
    // Existing products cannot be reassigned to brands or categories by the cell applier.
    const keys = (Object.keys(change.changes) as (keyof CatalogueFields)[])
      .filter(k => k !== "brandName" && k !== "categoryName" && k !== "variantLabel");
    const before = sheetCellsFor(change.before, keys);
    const after = sheetCellsFor({ ...change.before, ...change.changes }, keys);
    for (const [header, value] of Object.entries(after)) {
      record(incoming, header, change.sku, before[header], value);
    }
  }
  for (const row of plan.swDescriptions) {
    record(incoming, "DESCRIPTION SW", row.sku, row.before, row.description);
  }
  for (const row of plan.toSheet) {
    for (const [header, value] of Object.entries(row.cells)) {
      record(reports.some(c => c.header === header) ? reports : outgoing,
        header, row.sku, sheet.get(row.row)?.[header], value);
    }
  }
  return { version: 1, dryRun, stock, incoming, outgoing, reports };
}

export function readBreakdown(value: unknown): Breakdown | null {
  if (!value || typeof value !== "object" || !("breakdown" in value)) return null;
  const b = value.breakdown as Partial<Breakdown> | null;
  if (b?.version !== 1 || typeof b.dryRun !== "boolean" ||
      !["allow", "demo", "unknown"].includes(b.stock ?? "")) return null;
  for (const group of [b.incoming, b.outgoing, b.reports]) {
    if (!Array.isArray(group) || !group.every(c => c && typeof c.header === "string" &&
        Number.isSafeInteger(c.count) && c.count >= 0 && Array.isArray(c.examples) &&
        c.examples.length === Math.min(c.count, 20) && c.examples.every((e: Example) =>
          e && [e.sku, e.before, e.after].every(v => typeof v === "string")))) return null;
  }
  return b as Breakdown;
}
