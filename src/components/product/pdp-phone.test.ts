import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";

const root = join(__dirname, "../../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("product page on phones", () => {
  it("the sticky Add bar claims the shared bottom slot only while it is visible, on phones only", () => {
    const bar = read("src/components/product/PdpAddBar.tsx");
    expect(bar).toContain('useBottomBarSlot("pdp-add", show, BAR_HEIGHT)');
    expect(bar).toContain("const show = phone && !rowInView");
    expect(bar).toContain("sm:hidden");
    expect(bar).toContain("IntersectionObserver");
    expect(bar).toContain("env(safe-area-inset-bottom)");
  });

  it("sold-out products get a disabled bar and the bar follows quantity and size", () => {
    const control = read("src/components/product/AddToCartControl.tsx");
    expect(control).toContain("soldOut");
    expect(control).toContain("count={count}");
    expect(read("src/components/product/PdpAddBar.tsx")).toContain("price * (soldOut ? 1 : count)");
  });

  it("every phone-only rule is scoped below the desktop breakpoint", () => {
    const view = read("src/views/ProductView.tsx");
    expect(view).toContain("max-sm:hidden"); // thumbnails and the full breadcrumb trail are phone-hidden only
    const css = read("src/components/product/pdp-mobile.css").replace(/\/\*[\s\S]*?\*\//g, "");
    // Every selector lives inside a max-width media query (never a bare rule that could reach desktop).
    const outsideMedia = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").trim();
    expect(outsideMedia).toBe("");
    expect(read("src/components/product/PhotoZoom.tsx")).toContain("lg:hidden");
  });

  it("new labels exist in English and Kiswahili", () => {
    for (const locale of ["en", "sw"] as const) {
      const product = getDictionary(locale).product;
      for (const key of ["zoomPhoto", "closePhoto", "deliveryDetails", "deliveryHide", "backTo"] as const) expect(product[key].length).toBeGreaterThan(1);
    }
    expect(getDictionary("en").product.zoomPhoto).toBe("Zoom Photo");
  });
});
