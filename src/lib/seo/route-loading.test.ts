import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("storefront loading boundaries", () => {
  for (const [locale, root] of [["en", "src/app/(en)"], ["sw", "src/app/(sw)/sw"]] as const) {
    it(`${locale}: product resolution is outside every loading boundary`, () => {
      const app = path.resolve("src/app");
      let segment = path.resolve(root, "product/[slug]");
      while (segment.startsWith(app)) {
        expect(existsSync(path.join(segment, "loading.tsx"))).toBe(false);
        if (segment === app) break;
        segment = path.dirname(segment);
      }
      expect(existsSync(path.join(root, "product/[slug]/page.tsx"))).toBe(true);
      expect(existsSync(path.join(root, "[...missing]/loading.tsx"))).toBe(false);
      expect(readFileSync(path.join(root, "[...missing]/page.tsx"), "utf8")).toContain("notFound()");
    });
    it(`${locale}: Shop links render without a script to reveal a suspended page`, () => {
      expect(existsSync(path.join(root, "shop/page.tsx"))).toBe(true);
      expect(existsSync(path.join(root, "shop/loading.tsx"))).toBe(false);
    });
    it(`${locale}: browse pages retain the localized loader`, () => {
      const group = path.join(root, "(browse)");
      expect(readFileSync(path.join(group, "loading.tsx"), "utf8")).toContain(`<PageLoading locale="${locale}" />`);
      for (const route of ["", "cart", "checkout", "contact", "track-order"]) {
        expect(existsSync(path.join(group, route, "page.tsx"))).toBe(true);
      }
      expect(readdirSync(root).filter(name => !name.endsWith(".tsx")).sort()).toEqual(["(browse)", "[...missing]", "product", "shop"]);
    });
  }
});
