import { describe, expect, it } from "vitest";
import { costTemplate, previewCosts } from "./cost-csv";
import { marginPercent, parseCost } from "./cost-prices";

const products = [{ sku: "A", current: 0 }, { sku: "B", current: null }];
const header = "sku,unit_cost_tzs";

describe("cost prices", () => {
  it("uses sales as the denominator and distinguishes missing, zero and loss", () => {
    expect(marginPercent(100, 65)).toBeCloseTo(35);
    expect(marginPercent(100, 120)).toBeCloseTo(-20);
    expect(marginPercent(100, 0)).toBe(100);
    expect(marginPercent(0, 10)).toBeNull();
    expect(marginPercent(100, null)).toBeNull();
  });

  it("accepts only nonnegative whole shillings in database range", () => {
    for (const input of ["", " ", "-1", "+2", "2.5", "1e5", "2,000", "2147483648"]) expect(parseCost(input)).toBeNull();
    expect(parseCost(" 0 ")).toBe(0);
    expect(parseCost("2147483647")).toBe(2147483647);
  });

  it("supports BOM, CRLF, escaped quotes and multiline notes", () => {
    const rows = previewCosts('\uFEFFsku,unit_cost_tzs,note\r\n B ,20,"Box, ""new""\r\nstock"\r\n', products);
    expect(rows[0]).toMatchObject({ sku: "B", cost: 20, note: 'Box, "new"\r\nstock', status: "ready" });
  });

  it("keeps invalid rows visible, rejecting every copy of a repeated SKU", () => {
    const rows = previewCosts(header + "\nA,12\nB,0\nC,10\n A ,13\nD,12,extra\n,1", products);
    expect(rows.map(r => r.status)).toEqual(["duplicate", "ready", "unknown", "duplicate", "invalid", "invalid"]);
  });

  it("does not turn blank template costs into zero or write unchanged rows", () => {
    expect(previewCosts(costTemplate(products), products).map(r => r.status)).toEqual(["unchanged", "invalid"]);
    expect(costTemplate([{ sku: "=1+1", current: 20 }])).toContain("'=1+1");
  });

  it("rejects incomplete, mislabelled or broken CSV files", () => {
    for (const file of [header, "sku,price\nA,3", header + '\nA,"34']) expect(() => previewCosts(file, products)).toThrow();
  });
});
