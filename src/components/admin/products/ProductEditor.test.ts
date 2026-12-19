import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";

/**
 * Vitest here does not compile TSX, so the grouping is checked on the source:
 * the four primary cards come first, in order, and the folded details after them.
 */
const editor = readFileSync(join(__dirname, "ProductEditor.tsx"), "utf8");
const photo = readFileSync(join(__dirname, "ProductPhoto.tsx"), "utf8");

describe("ProductEditor grouping", () => {
  it("lays out photo, price, stock and website visibility before the folded details", () => {
    const marks = ["{photo}", 'id="price"', 'id="receive-stock"', 'id="visibility"', 'id="more-details-title"'].map((m) => editor.indexOf(m));
    expect(marks.every((i) => i >= 0)).toBe(true);
    expect([...marks].sort((a, b) => a - b)).toEqual(marks);
    expect(photo).toContain('id="photo"');
  });

  it("keeps the less-used details in folded sections", () => {
    const folds = editor.match(/<Fold /g) ?? [];
    expect(folds.length).toBeGreaterThanOrEqual(5);
  });

  it("only draws the cost section for roles that may edit pricing, and the server still decides", () => {
    expect(editor).toContain("{editPricing && costSection}");
    expect(editor).toContain('can(role, "products.editPricing")');
  });

  it("has the same product-editor copy in English and Kiswahili", () => {
    const en = getDictionary("en").adminProduct;
    const sw = getDictionary("sw").adminProduct;
    expect(Object.keys(sw).sort()).toEqual(Object.keys(en).sort());
    expect(sw.visibilityTitle).not.toBe(en.visibilityTitle);
  });
});
