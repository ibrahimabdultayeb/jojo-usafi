import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { parseDescriptions, loadDescriptions } from "../../../scripts/load-descriptions.mjs";

function mockDb(missing = false, fail = false) {
  const writes: { table: string; values: Record<string, unknown>; filters: Record<string, unknown> }[] = [];
  return { writes, from(table: string) {
    let values: Record<string, unknown> | undefined;
    const filters: Record<string, unknown> = {};
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { filters[key] = value; return query; },
      in: () => query,
      maybeSingle: async () => ({ data: missing && filters.sku === "MISSING" ? null : { id: filters.sku, display_name: "Original name" }, error: null }),
      update: (v: Record<string, unknown>) => { values = v; return query; },
      insert: (v: Record<string, unknown>) => { values = v; return query; },
      then: (resolve: (v: unknown) => void) => {
        if (values) writes.push({ table, values, filters });
        resolve({ data: values ? [{ product_id: "P" }] : [{ locale: "en", description: "Old" }],
          error: fail ? { message: "private error" } : null });
      },
    };
    return query;
  } };
}
const records = [{ sku: "P", en: "Approved English", sw: "Approved Kiswahili" }];

describe("BE-15 offline loader", () => {
  it("parses all 95 approved CSV rows including quoted commas", async () => {
    const csv = await readFile("docs/content/descriptions-final.csv", "utf8");
    const parsed = parseDescriptions(csv);
    expect(parsed).toHaveLength(95);
    expect(new Set(parsed.map((p: { sku: string }) => p.sku)).size).toBe(95);
    expect(parsed.find((p: { sku: string }) => p.sku === "EP10-A02")?.en).not.toMatch(/bacteria|viruses|germs/i);
    expect(() => parseDescriptions(csv.replace("EP01-A06", "EP01-A02"))).toThrow();
    expect(() => parseDescriptions(csv.replace("description_sw", "wrong"))).toThrow();
    expect(() => parseDescriptions('sku,description_en,description_sw,source\nP,"unclosed')).toThrow();
  });
  it("dry run returns counts and writes nothing", async () => {
    const db = mockDb();
    expect(await loadDescriptions(db, records, true)).toEqual({ products: 1, updates: 1, inserts: 1, unchanged: 0, written: 0 });
    expect(db.writes).toEqual([]);
  });
  it("refuses an unknown SKU before writing any earlier valid SKU", async () => {
    const db = mockDb(true);
    await expect(loadDescriptions(db, [...records, { ...records[0], sku: "MISSING" }])).rejects.toThrow("SKU lookup");
    expect(db.writes).toEqual([]);
  });
  it("updates only description, scoped by product and locale; inserts mandatory name only", async () => {
    const db = mockDb();
    await loadDescriptions(db, records);
    expect(db.writes).toEqual([
      { table: "product_content", values: { description: "Approved English" }, filters: { product_id: "P", locale: "en" } },
      { table: "product_content", values: { product_id: "P", locale: "sw", name: "Original name", description: "Approved Kiswahili" }, filters: {} },
    ]);
  });
  it("fails closed on content reads without leaking raw errors", async () => {
    const db = mockDb(false, true);
    await expect(loadDescriptions(db, records)).rejects.toThrow("Content lookup failed");
    expect(db.writes).toEqual([]);
  });
});
