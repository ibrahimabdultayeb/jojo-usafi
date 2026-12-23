import { describe, expect, it } from "vitest";
import { groupFamilies } from "./families";
import type { Product } from "./types";

const size = (sku: string, familyId: string, sizeRank: number, over: Partial<Product> = {}) =>
  ({ sku, familyId, sizeRank, brandId: "b", categoryId: "c", inStock: true, bestSeller: false, ...over }) as Product;

describe("groupFamilies", () => {
  it("puts sizes in one family, smallest first, keeping the incoming family order", () => {
    const families = groupFamilies([size("A-5L", "A", 5000), size("B-1L", "B", 1000), size("A-750", "A", 750)]);
    expect(families.map(family => family.id)).toEqual(["A", "B"]);
    expect(families[0].sizes.map(item => item.sku)).toEqual(["A-750", "A-5L"]);
  });

  it("compares labelled packs only when the whole family lacks size ranks", () => {
    const large = size("L", "A", 0, { packSize: "5LT" });
    const small = size("S", "A", 0, { packSize: "750ML" });
    expect(groupFamilies([large, small])[0].defaultSku).toBe("S");
    expect(groupFamilies([large, { ...small, packSize: "Bag" }])[0].defaultSku).toBe("L");
    expect(groupFamilies([{ ...large, sizeRank: 1 }, { ...small, sizeRank: 2 }])[0].defaultSku).toBe("L");
  });

  it("opens on the best seller in stock, then any size in stock, then the smallest", () => {
    const open = (small: Partial<Product>, large: Partial<Product>) =>
      groupFamilies([size("S", "A", 1, small), size("L", "A", 2, large)])[0].defaultSku;
    expect(open({}, { bestSeller: true })).toBe("L");
    expect(open({}, { bestSeller: true, inStock: false })).toBe("S");
    expect(open({ inStock: false }, {})).toBe("L");
    expect(open({ inStock: false }, { inStock: false })).toBe("S");
  });

  it("keeps a product without a family code as its own card", () => {
    expect(groupFamilies([size("X", "", 1), size("Y", "", 1)])).toHaveLength(2);
  });
});
