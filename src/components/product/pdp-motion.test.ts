import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("product page motion", () => {
  it("the add-to-cart row is one persistent row whose two widths glide together", () => {
    const source = read("src/components/product/AddToCartControl.tsx");
    expect(source).toContain('data-in-cart={inCart}');
    // The storefront's global button rule sets its own transition; the width glide must win over it.
    expect(source).toMatch(/transition-\[width,background-color,scale\]!/);
    // Widths come from CSS variables (compact on very narrow phones); the fallbacks are the desktop values.
    expect(source).toContain("calc(100% - var(--pdp-btn, 8rem) - 0.75rem)");
    expect(source).toContain("calc(100% - var(--pdp-stp, 9rem) - 0.75rem)");
  });

  it("size links stay on the page until the sibling is ready and never use the instant scroll-to-top", () => {
    const view = read("src/views/ProductView.tsx");
    expect(view).toContain("VariantLink");
    expect(view).not.toContain("size.slug}`)}\n                      aria-current");
    const variants = read("src/components/product/ProductVariants.tsx");
    expect(variants).toContain("scroll: false");
    expect(variants).toContain("useOptimistic");
  });

  it("the hero photo cross-fades and shows a centred loader instead of a blank box", () => {
    const hero = read("src/components/product/ProductHeroPhoto.tsx");
    expect(hero).toContain("hero-loader");
    expect(hero).toContain("items-center justify-center");
    expect(hero).toContain("transition-opacity");
  });
});
