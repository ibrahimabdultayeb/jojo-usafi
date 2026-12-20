import { describe, expect, it } from "vitest";
import { searchProducts } from "./format";
import type { Brand, Category, Product } from "./types";

const brands = new Map([["q", { name: "Quack" } as Brand]]);
const categories = [{ id: "bath", slug: "washroom-and-surface-care", name: "Washroom" } as Category];
function item(family: string, fields: Partial<Product> = {}) {
  return { family, variant: "", packSize: "", sku: "", description: "", ...fields } as Product;
}
const toilet = item("Toilet Cleaner", { brandId: "q", categoryId: "bath", packSize: "750ML", sku: "EP-01" });
const laundry = item("Liquid Laundry Detergent");
const soap = item("Foam", { descriptions: { sw: "Sabuni ya maji yenye harufu", en: "Scented foam" } });
const other = item("Cleaner", { description: "Also try Quack detergent" });
const shelf = [other, soap, laundry, toilet];
const search = (term: string) => searchProducts(shelf, term, brands, categories);

describe("shared bilingual catalogue search", () => {
  it("matches translations, synonyms and partial words with accents or mixed case", () => {
    expect(search("SaBÚni")).toContain(soap);
    expect(search("sabuni")).toContain(laundry);
    expect(search("sabuni ya maji")).toEqual([laundry, soap]);
    expect(search("DAWA YA CHOO 750")).toEqual([toilet]);
    expect(search("haru sceN")).toEqual([soap]);
  });
  it("requires every word across labels, brand, SKU, pack size and name", () => {
    expect(search("bafuni QUÁck 750 ml toil EP-01")).toEqual([toilet]);
    expect(search("washroom 750")).toEqual([toilet]);
    expect(search("bafuni detergent")).toEqual([]);
    expect(search("sabuni missing")).toEqual([]);
    expect(search("   ")).toBe(shelf);
  });
  it("ranks name and brand above descriptions without mutating the shelf", () => {
    expect(search("detergent")).toEqual([laundry, other]);
    expect(search("quack")).toEqual([toilet, other]);
    expect(shelf[0]).toBe(other);
  });
});
