import { MemorySheet } from "./memory-gateway";
import { describe, expect, it, vi } from "vitest";
import { writeDescription } from "./descriptions";
import { createNewProducts } from "./create";
import { describe as describeReport, loadProducts, runCatalogueSync } from "./run";
import { planSync } from "./plan";
import { COLUMNS, checkHeaders, ruleFor } from "./columns";
import { parseRow, toSnapshot } from "./rows";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));
vi.mock("./google", () => ({
  googleStatus: () => ({ configured: false, missing: [] }),
  googleSheetGateway: vi.fn(),
  GoogleUnavailable: class extends Error {},
}));

// Isolated in-memory fixtures only: no client, environment, network or SQL.
type Row = Record<string, unknown>;
const now = "2026-12-09T12:00:00Z";
function memory() {
  const tables: Record<string, Row[]> = {
    products: [{
      id: "p1", sku: "TEST-01", slug: "fixture", display_name: "English fixture name",
      variant_label: null, pack_size_label: null, price_tzs: 2000, offer_price_tzs: null,
      storefront_visible: false, featured: false, best_seller: false, lifecycle: "draft",
      low_stock_threshold: 0, sort_priority: 0, ean: null, itf14: null,
      brands: { name: "Fixture brand" }, categories: { name: "Fixture category" },
    }],
    product_content: [
      { product_id: "p1", locale: "en", name: "English fixture name", description: "EN fixture", updated_at: now },
      { product_id: "p1", locale: "sw", name: "Old placeholder", description: "SW fixture", updated_at: "2026-12-08T12:00:00Z" },
      { product_id: "p2", locale: "sw", name: "Other fixture", description: "Do not change", updated_at: now },
    ],
    brands: [{ id: "b1", name: "Fixture brand" }],
    categories: [{ id: "c1", name: "Fixture category" }],
    product_families: [{ id: "f1", code: "TEST" }],
    suppliers: [], inventory: [], sync_state: [], sync_events: [], sync_jobs: [], sync_conflicts: [],
  };
  const writes: { table: string; operation: string; values: Row[] }[] = [];
  let failContent = false;
  class Query {
    private filters: ((row: Row) => boolean)[] = [];
    private operation = "read";
    private from = 0; private to = Infinity;
    private values: Row[] = [];
    constructor(private table: string) {}
    select() { return this; }
    order() { return this; }
    limit(n: number) { return this.range(0, n - 1); }
    or(filter: string) {
      this.filters.push(row => filter.split(",").some(term => {
        const [key, operator, pattern] = term.split(".");
        return operator === "ilike" && String(row[key]).toLowerCase().includes(pattern.replaceAll("*", "").toLowerCase());
      }));
      return this;
    }
    range(from: number, to: number) { this.from=from; this.to=to; return this; }
    eq(key: string, value: unknown) { this.filters.push(row => row[key] === value); return this; }
    lt(key: string, value: string) { this.filters.push(row => String(row[key]) < value); return this; }
    in(key: string, values: unknown[]) { this.filters.push(row => values.includes(row[key])); return this; }
    insert(values: Row | Row[]) { this.operation = "insert"; this.values = Array.isArray(values) ? values : [values]; return this; }
    upsert(values: Row | Row[]) { return this.insert(values); }
    update(values: Row) { this.operation = "update"; this.values = [values]; return this; }
    delete() { this.operation = "delete"; return this; }
    private execute(single = false) {
      const rows = tables[this.table] ??= [];
      let selected = rows.filter(row => this.filters.every(filter => filter(row)));
      if (this.operation !== "read") {
        writes.push({ table: this.table, operation: this.operation, values: this.values });
        if (this.table === "product_content" && failContent) return { data: null, error: { message: "fixture write failure" } };
        if (this.operation === "update") selected.forEach(row => Object.assign(row, this.values[0], { updated_at: now }));
        if (this.operation === "insert") {
          selected = this.values.map(row => ({ id: "new-" + rows.length, ...row, updated_at: now }));
          rows.push(...selected);
        }
        if (this.operation === "delete") tables[this.table] = rows.filter(row => !selected.includes(row));
      }
      if (this.table === "products") selected = selected.map(row => ({
        ...row, product_content: tables.product_content.filter(c => c.product_id === row.id),
        inventory: [], product_media: [],
      }));
      return { data: single ? selected[0] ?? null : selected.slice(this.from, this.to+1), count: selected.length, error: null };
    }
    single() { return Promise.resolve(this.execute(true)); }
    maybeSingle() { return this.single(); }
    then<T>(resolve: (value: ReturnType<Query["execute"]>) => T) { return Promise.resolve(this.execute()).then(resolve); }
  }
  const db = { from: (table: string) => new Query(table) } as unknown as ReturnType<typeof getServiceRoleSupabase>;
  return { db, tables, writes, fail: () => { failContent = true; } };
}
const headers = COLUMNS.map(column => column.header);
const cells: Row = {
  SKU: "TEST-01", "PRODUCT VARIANT": "English fixture name", "PRODUCT BRAND": "Fixture brand",
  CATEGORY: "Fixture category", "PRICE TZS": 2000, "PRODUCT STATUS": "Draft",
  "SEO SLUG": "fixture", DESCRIPTION: "EN fixture", "FAMILY CODE": "TEST",
};
function snapshot(sw?: string, include = true) {
  const selected = include ? headers : headers.filter(h => h !== "DESCRIPTION SW");
  return toSnapshot([selected, selected.map(h => h === "DESCRIPTION SW" ? sw ?? "" : cells[h] ?? "")]);
}
async function planned(store: ReturnType<typeof memory>, sw?: string, include = true) {
  const products = await loadProducts(store.db);
  return planSync({ snapshot: snapshot(sw, include), products,
    state: new Map(), base: new Map(products.map(p => [p.sku, p.fields])) });
}

describe("BE-12 locale-isolated description writes", () => {
  it.each(["en", "sw"] as const)("%s updates leave the other locale and other products byte-unchanged", async locale => {
    const store = memory();
    const untouched = structuredClone(store.tables.product_content.filter(r => r.locale !== locale || r.product_id !== "p1"));
    await writeDescription(store.db, "p1", "TEST-01", "Updated fixture", locale);
    expect(store.tables.product_content.filter(r => r.locale !== locale || r.product_id !== "p1")).toEqual(untouched);
    expect(store.tables.product_content.find(r => r.product_id === "p1" && r.locale === locale)?.description).toBe("Updated fixture");
    if (locale === "sw") expect(store.tables.product_content[1].name).toBe("English fixture name");
  });
  it.each(["en", "sw"] as const)("inserts only the requested %s row with the English placeholder", async locale => {
    const store = memory();
    store.tables.product_content = store.tables.product_content.filter(r => r.locale !== locale);
    const before = structuredClone(store.tables.product_content);
    await writeDescription(store.db, "p1", "TEST-01", "New fixture", locale);
    expect(store.tables.product_content.slice(0, before.length)).toEqual(before);
    expect(store.tables.product_content.at(-1)).toMatchObject({ product_id: "p1", locale, name: "English fixture name", description: "New fixture" });
  });
  it.each([null, "", " \n\t "])("empty SW input %j never writes or blanks a row", async description => {
    const store = memory();
    const before = structuredClone(store.tables.product_content);
    await writeDescription(store.db, "p1", "TEST-01", description, "sw");
    expect(store.writes).toEqual([]);
    expect(store.tables.product_content).toEqual(before);
  });
  it("keeps the existing EN explicit-clear behavior", async () => {
    const store = memory();
    await writeDescription(store.db, "p1", "TEST-01", null, "en");
    expect(store.tables.product_content[0].description).toBeNull();
    expect(store.tables.product_content[1].description).toBe("SW fixture");
  });
  it("propagates writer failures", async () => {
    const store = memory(); store.fail();
    await expect(writeDescription(store.db, "p1", "TEST-01", "New fixture", "sw")).rejects.toThrow("fixture write failure");
  });
});

describe("BE-12 optional Sheet path and reporting", () => {
  it("classifies SW as optional and sheet-only without appending it", () => {
    const oldHeaders = headers.filter(h => h !== "DESCRIPTION SW");
    expect(ruleFor("DESCRIPTION SW")).toMatchObject({ authority: "sheet", optional: true });
    expect(checkHeaders(oldHeaders)).toMatchObject({ ok: true, missing: [] });
    expect(checkHeaders(oldHeaders).toAppend).not.toContain("DESCRIPTION SW");
    expect(checkHeaders(oldHeaders.filter(h => h !== "DESCRIPTION")).ok).toBe(false);
  });
  it("missing and empty SW columns give the same plan and keep English fingerprints intact", async () => {
    const store = memory();
    const missing = await planned(store, undefined, false);
    const blank = await planned(store, "");
    expect(missing).toEqual(blank);
    expect(missing.swDescriptions).toEqual([]);
    expect(missing.toDatabase).toEqual([]);
    expect(missing.toSheet.flatMap(c => Object.keys(c.cells))).not.toContain("DESCRIPTION SW");
  });
  it("plans SW-only differences, including first contact, then becomes a no-op", async () => {
    const store = memory();
    const plan = await planned(store, "Changed SW fixture");
    expect(plan.toDatabase).toEqual([]);
    expect(plan.swDescriptions).toEqual([{
      productId: "p1", sku: "TEST-01", row: 2, description: "Changed SW fixture", before: "SW fixture",
    }]);
    const products = await loadProducts(store.db);
    expect(planSync({ snapshot: snapshot("Changed SW fixture"), products, state: new Map(), base: new Map() }).swDescriptions).toHaveLength(1);
    await writeDescription(store.db, "p1", "TEST-01", "Changed SW fixture", "sw");
    expect((await planned(store, "Changed SW fixture")).swDescriptions).toEqual([]);
  });
  it.each(["", "  \t "])("blank SW cells %j do not plan deletions", async cell => {
    expect((await planned(memory(), cell)).swDescriptions).toEqual([]);
  });
  it("holds SW on invalid, duplicate and conflicted rows", async () => {
    const store = memory();
    const products = await loadProducts(store.db);
    const input = { snapshot: snapshot("Changed"), products, state: new Map(), base: new Map() };
    expect(planSync({ ...input, blockedByConflict: new Set(["TEST-01"]) }).swDescriptions).toEqual([]);
    expect(planSync({ ...input, snapshot: { ...input.snapshot, rows: [...input.snapshot.rows, { ...input.snapshot.rows[0], rowNumber: 3 }] } }).swDescriptions).toEqual([]);
    expect(planSync({ ...input, snapshot: { ...input.snapshot, rows: [{ rowNumber: 2, cells: { ...cells, "PRICE TZS": "bad", "DESCRIPTION SW": "Changed" } }] } }).swDescriptions).toEqual([]);
  });
  it("loads both timestamps and renders the exact stale-description report line", async () => {
    const store = memory();
    const products = await loadProducts(store.db);
    expect(products[0].content).toEqual(store.tables.product_content.filter(r => r.product_id === "p1"));
    const plan = await planned(store);
    expect(describeReport(plan, true, null, null).detail).toContain("Kiswahili description older than English: TEST-01");
    store.tables.product_content[1].updated_at = now;
    expect((await planned(store)).descriptionWarnings).toEqual([]);
    store.tables.product_content[1].updated_at = "invalid";
    expect((await planned(store)).descriptionWarnings).toEqual([]);
    store.tables.product_content[1].description = "";
    expect((await planned(store)).descriptionWarnings).toEqual([]);
  });
  it("creates both locale rows for a new draft, using English names", async () => {
    const store = memory();
    const parsed = parseRow({ ...cells, SKU: "TEST-02", "DESCRIPTION SW": "New SW fixture" }, 2);
    if (!parsed.ok) throw Error("Bad test fixture");
    const outcome = await createNewProducts(store.db, [parsed]);
    expect(outcome[0].ok).toBe(true);
    if (!outcome[0].ok) throw Error(outcome[0].problem);
    const productId = outcome[0].productId;
    expect(store.tables.product_content.filter(r => r.product_id === productId)).toMatchObject([
      { locale: "en", name: "English fixture name", description: "EN fixture" },
      { locale: "sw", name: "English fixture name", description: "New SW fixture" },
    ]);
  });
  it("creates no SW row when the new product has no SW cell", async () => {
    const store = memory();
    const parsed = parseRow({ ...cells, SKU: "TEST-02" }, 2);
    if (!parsed.ok) throw Error("Bad test fixture");
    await createNewProducts(store.db, [parsed]);
    expect(store.writes.filter(w => w.table === "product_content").flatMap(w => w.values).map(r => r.locale)).toEqual(["en"]);
  });
});

describe("BE-12 offline sync orchestration", () => {
  async function run(sw: string, options: { dryRun?: boolean; restrict?: boolean; fail?: boolean; missing?: boolean; en?: string } = {}) {
    const store = memory();
    if (options.fail) store.fail();
    vi.mocked(getServiceRoleSupabase).mockReturnValue(store.db);
    const snap = snapshot(sw, !options.missing);
    const initial = await loadProducts(store.db);
    store.tables.sync_events.push({ entity_table: "products", entity_key: "TEST-01",
      operation: "upsert", status: "applied", field_changes: { base: initial[0].fields } });
    if (options.en !== undefined) {
      snap.rows[0].cells.DESCRIPTION = options.en;
      store.tables.product_content[0].updated_at = "2026-12-07T12:00:00Z";
    }
    const gateway = {
      describe: "Offline BE-12 fixture",
      readGrid: vi.fn(async () => [[...snap.headers], ...snap.rows.map(r => snap.headers.map(h => String(r.cells[h] ?? "")))]),
      writeCells: vi.fn(async () => undefined),
      appendHeaders: vi.fn(async () => undefined),
    };
    const report = await runCatalogueSync({ dryRun: options.dryRun ?? false, requestedBy: null, gateway,
      ...(options.restrict ? { applyFields: ["description" as const] } : {}) });
    return { store, report, gateway };
  }
  it("dry-run reports the SW change and warning without content or Sheet mutations", async () => {
    const { store, report, gateway } = await run("Changed fixture", { dryRun: true });
    expect(report.toDatabase).toBe(1);
    expect(report.detail).toContain("Kiswahili description older than English: TEST-01");
    expect(store.writes.filter(w => w.table === "product_content")).toEqual([]);
    expect(gateway.writeCells).not.toHaveBeenCalled();
    expect(gateway.appendHeaders).not.toHaveBeenCalled();
  });
  it("applies SW, preserves EN, audits the old/new SW values and never writes SW to Sheets", async () => {
    const { store, report, gateway } = await run("Changed fixture");
    expect(report.ok).toBe(true);
    expect(report.toDatabase).toBe(1);
    expect(store.tables.product_content[0].description).toBe("EN fixture");
    expect(store.tables.product_content[1].description).toBe("Changed fixture");
    expect(report.detail.join(" ")).not.toContain("Kiswahili description older than English");
    expect(store.tables.sync_events).toContainEqual(expect.objectContaining({
      status: "applied", field_changes: { before: { descriptionSw: "SW fixture" }, after: { descriptionSw: "Changed fixture" } },
    }));
    expect(gateway.appendHeaders.mock.calls.flat()).not.toContain("DESCRIPTION SW");
  });
  it("EN-only edits leave SW intact and report its newly older persisted timestamp", async () => {
    const { store, report } = await run("SW fixture", { en: "Edited EN fixture" });
    expect(report.ok).toBe(true);
    expect(store.tables.product_content[0].description).toBe("Edited EN fixture");
    expect(store.tables.product_content[1].description).toBe("SW fixture");
    expect(store.tables.product_content[1].updated_at).toBe("2026-12-08T12:00:00Z");
    expect(report.detail).toContain("Kiswahili description older than English: TEST-01");
    expect(store.writes.filter(w => w.table === "products")).toEqual([]);
  });
  it("field restrictions do not accidentally grant SW permission", async () => {
    const { store, report } = await run("Changed fixture", { restrict: true });
    expect(report.toDatabase).toBe(0);
    expect(store.tables.product_content[1].description).toBe("SW fixture");
    expect(report.detail.join(" ")).toContain("held by the field restriction");
  });
  it("a failed content write is failed, audited and not recorded as an agreement", async () => {
    const { store, report } = await run("Changed fixture", { fail: true });
    expect(report.ok).toBe(false);
    expect(report.toDatabase).toBe(0);
    expect(store.tables.sync_events).toContainEqual(expect.objectContaining({ status: "failed", error_message: "fixture write failure" }));
    expect(store.tables.sync_state).toEqual([]);
  });
  it("missing or blank SW cells cause no content mutation", async () => {
    for (const options of [{ missing: true }, {}]) {
      const { store, report } = await run("", options);
      expect(report.ok).toBe(true);
      expect(store.writes.filter(w => w.table === "product_content")).toEqual([]);
      expect(store.tables.product_content[1].description).toBe("SW fixture");
    }
  });
});

describe("Sheet clarity with a memory gateway", () => {
  async function fixture() {
    const store = memory();
    vi.mocked(getServiceRoleSupabase).mockReturnValue(store.db);
    const [product] = await loadProducts(store.db);
    store.tables.sync_events.push({ entity_table: "products", entity_key: "TEST-01",
      operation: "upsert", status: "applied", field_changes: { base: product.fields } });
    store.tables.product_content[0].description = "Website description";
    const columns = [...headers, "SYSTEM AVAILABLE STOCK"];
    const values = { ...cells, "PRICE TZS": 2001, "SHORT NAME": ".", "SYSTEM AVAILABLE STOCK": 99 } as Row;
    const gateway = new MemorySheet([columns, columns.map(h => String(values[h] ?? ""))]);
    return { store, gateway, run: (dryRun: boolean) => runCatalogueSync({ dryRun, requestedBy: null, gateway }) };
  }

  it("separates both directions and report cells, saves the check and confirms writes", async () => {
    const { store, gateway, run } = await fixture();
    const check = (await run(true)).breakdown!;
    expect(gateway.writes).toEqual([]);
    expect(store.tables.sync_jobs[0].error_detail).toEqual({ breakdown: check });
    expect(check.incoming.filter(c => c.count)).toEqual([{ header: "PRICE TZS", count: 1,
      examples: [{ sku: "TEST-01", before: "2000", after: "2001" }] }]);
    expect(check.outgoing.filter(c => c.count)).toEqual([{ header: "DESCRIPTION", count: 1,
      examples: [{ sku: "TEST-01", before: "EN fixture", after: "Website description" }] }]);
    expect(check.outgoing.find(c => c.header === "PRICE TZS")?.count).toBe(0);
    expect(check.reports[0].count).toBe(1);
    const live = (await run(false)).breakdown!;
    expect(live.incoming).toEqual(check.incoming);
    expect(live.outgoing).toEqual(check.outgoing);
    expect(live.stock).toBe("allow");
    expect(store.tables.products[0].price_tzs).toBe(2001);
    expect(store.tables.sync_jobs[1].error_detail).toEqual({ breakdown: live });
    const [names, row] = await gateway.readGrid();
    expect(row[names.indexOf("SYSTEM AVAILABLE STOCK")]).toBe(0);
  });

  it.each([
    ["orders", { channel: "demo" }],
    ["inventory_movements", { reason: "before [DEMO] after" }],
    ["inventory_movements", { reference: "[DEMO] created" }],
  ] as const)("skips only stock for %s markers", async (table, marker) => {
    const { store, gateway, run } = await fixture();
    store.tables[table] = [marker];
    for (const dry of [true, false]) {
      const report = (await run(dry)).breakdown!;
      expect(report.stock).toBe("demo");
      expect(report.reports[0]).toEqual({ header: "SYSTEM AVAILABLE STOCK", count: 0, examples: [] });
      expect(report.reports.some(c => c.count > 0)).toBe(true);
    }
    const [names, row] = await gateway.readGrid();
    expect(row[names.indexOf("SYSTEM AVAILABLE STOCK")]).toBe("99");
    expect(row[names.indexOf("DESCRIPTION")]).toBe("Website description");
    expect(gateway.writes.flat().some(w => w.column === names.indexOf("SYSTEM AVAILABLE STOCK"))).toBe(false);
  });

  it("does not claim unconfirmed exports on a failed batch", async () => {
    const { gateway, run } = await fixture();
    vi.spyOn(gateway, "writeCells").mockRejectedValue(new Error("offline"));
    const report = await run(false);
    expect(report.ok).toBe(false);
    expect(report.breakdown?.outgoing.every(c => !c.count)).toBe(true);
    expect(report.breakdown?.incoming.some(c => c.count)).toBe(true);
  });
});
