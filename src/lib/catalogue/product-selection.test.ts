import { describe, expect, it } from "vitest";
import raw from "./generated/catalogue.json";
import type { Catalogue } from "./types";
import { complements } from "./complements";
import { groupFamilies } from "./families";
import { productSelection } from "./product-selection";
import { cardPack } from "./shelf";

const catalogue = raw as Catalogue;
const visible = catalogue.products.filter(p => p.publishable);
const families = groupFamilies(visible);
const skuOrder = (sizes: { sku: string }[]) => sizes.map(size => size.sku);

describe("product page selection", () => {
  it("matches every published size and exactly the suggested families in laptop order", () => {
    expect(visible.length).toBeGreaterThan(0);
    for (const product of visible) {
      const { sizes, ordered, related } = productSelection(catalogue, product.slug)!;
      const own = families.find(f => f.sizes.some(s => s.sku === product.sku))!;
      expect(ordered).toEqual(own.sizes);
      expect(skuOrder(sizes).sort()).toEqual(skuOrder(ordered).sort());
      expect(related.map(f => f.defaultSku)).toEqual(skuOrder(complements(product, catalogue, 5)));
      for (const group of related) {
        const expected = families.find(f => f.id === group.id)!;
        expect(group.sizes).toMatchObject(expected.sizes.map(cardPack));
        expect(skuOrder(group.sizes)).toContain(group.defaultSku);
        expect(JSON.stringify(group)).not.toMatch(/"(supplierId|lowStockThreshold|publishable|source|flags|ean)":/);
      }
    }
  });

  it("never bundles a withdrawn sibling or another product without a family code", () => {
    const [first, second, third] = visible;
    const hidden = { ...third, familyId: first.familyId, publishable: false };
    const shelf = { ...catalogue, products: [first, hidden] };
    expect(productSelection(shelf, hidden.slug)).toBeUndefined();
    expect(productSelection(shelf, first.slug)?.sizes).toEqual([first]);
    const singletons = [first, second].map(p => ({ ...p, familyId: "" }));
    const selection = productSelection({ ...catalogue, products: singletons }, first.slug)!;
    expect(selection.sizes).toEqual([singletons[0]]);
    expect(selection.ordered).toEqual(selection.sizes);
  });
});
