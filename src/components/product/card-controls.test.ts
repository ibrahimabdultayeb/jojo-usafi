import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("card controls always show their content", () => {
  it("never skips rendering of .instant-action controls with content-visibility", () => {
    const css = read("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/instant-action[^{]*\{[^}]*content-visibility/);
  });

  it("does not turn the brand slug into a filter segment", () => {
    const controls = read("src/components/shop/ShopControls.tsx");
    expect(controls).not.toContain("brand:${activeBrand}");
    expect(controls).toContain("t.shop.brandChip");
  });
});
