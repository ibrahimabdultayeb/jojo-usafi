import { describe, expect, it } from "vitest";
import raw from "./generated/catalogue.json";
import type { Catalogue } from "./types";
import { complements } from "./complements";

const catalogue = raw as Catalogue;
const find = (prefix: string) => catalogue.products.find(p => p.publishable && p.slug.startsWith(prefix))!;

describe("complementary products on the approved shelf", () => {
  it.each([
    ["quack-toilet-cleaner-lemon", ["zero-stain", "softi-handwash-lemon"]],
    ["ozone-liquid-laundry-detergent-ocean", ["tashu-fabric-softener-ocean"]],
    ["bubbles-shower-gel", ["lumira-body-lotion"]],
    ["chap-chap", ["greez-off"]],
    ["multix", ["flax", "softi-handwash-lemon"]],
  ] as const)("pairs %s with different jobs", (prefix, expected) => {
    const source = find(prefix);
    const picks = complements(source, catalogue);
    for (const slug of expected) expect(picks.some(p => p.slug.startsWith(slug))).toBe(true);
    expect(picks.every(p => p.publishable && p.brandId !== source.brandId && p.familyId !== source.familyId)).toBe(true);
    expect(new Set(picks.map(p => p.familyId)).size).toBe(picks.length);
    expect(complements(source, { ...catalogue, products: [...catalogue.products].reverse() })).toEqual(picks);
  });

  it("prefers available stock, then matching scent, then best sellers", () => {
    const source = find("quack");
    const ocean = { ...find("softi"), family: "Handwash Ocean", inStock: false };
    const other = { ...find("softi-handwash-apple"), inStock: true, bestSeller: true };
    const products = [ocean, other, { ...find("softi-handwash-lemon"), inStock: true, bestSeller: false }];
    expect(complements(source, { ...catalogue, products })).toEqual([other]);
    ocean.inStock = true;
    expect(complements(source, { ...catalogue, products })).toEqual([ocean]);
  });

  it("uses a complementary best seller if the direct range is unavailable", () => {
    const source = find("chap-chap");
    const handCare = { ...find("satixa"), bestSeller: true };
    const products = [source, handCare, { ...find("chap-chap-dishwashing-liquid-lime"), bestSeller: true }];
    expect(complements(source, { ...catalogue, products })).toEqual([handCare]);
  });

  it("rejects even a matching type with the source family and never pads with alternatives", () => {
    const source = find("quack");
    const products = [source, find("quack-toilet-cleaner-pine"), { ...find("softi"), familyId: source.familyId }];
    expect(complements(source, { ...catalogue, products })).toEqual([]);
  });
});
