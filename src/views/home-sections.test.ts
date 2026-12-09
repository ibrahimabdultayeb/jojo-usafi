import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveContent, type RawContent, type SiteContent } from "@/lib/site-content";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { productName } from "@/lib/catalogue/format";
import { formatPrice } from "@/lib/format";
import { showroomCopy } from "@/components/home/showroom-copy";
import type { Catalogue, Product } from "@/lib/catalogue/types";

type Component = (props: Record<string, unknown>) => React.ReactNode;
function loadSource(path: string, modules: Record<string, unknown>): Record<string, Component> {
  const source = readFileSync(path, "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports;
}
const leaf = (tag: string): Component => function FixtureLeaf({ children, ...props }) { return React.createElement(tag, props, children as React.ReactNode); };
const common = {
  react: React,
  "next/image": { default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }) },
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/ui/Icon": { Icon: () => null },
  "@/lib/catalogue/format": { productName },
  "@/lib/format": { formatPrice },
  "@/lib/i18n": { getDictionary, localePath },
  "./showroom-copy": { showroomCopy },
};
const showroom = loadSource("src/components/home/Showroom.tsx", {
  ...common,
  "./LogoLoop": { LogoLoop: () => React.createElement("section", { className: "showroom-brands" }) },
});
const shelf = loadSource("src/components/home/FeaturedShelf.tsx", {
  ...common, "./Showroom": showroom,
  "@/components/product/AddToCartControl": { AddToCartControl: () => null },
  "@/components/layout/ShowroomMotion": { useShowroomMotion: () => ({ reduced: true }) },
});
type CatalogueCase = { id: string; products: string[]; patch?: Record<string, Partial<Product>>; brandsOverride?: unknown[] | string; categoriesOverride?: unknown[]; expect: { shelfSkus?: string[]; sections?: string[] } };
const catalogues = JSON.parse(readFileSync("docs/qa/UI-03/fixtures/catalogues.json", "utf8")) as {
  productDefaults: Partial<Product>; curatedProducts: Product[]; nonCuratedProducts: Product[]; surfexProduct: Product;
  reference: Pick<Catalogue, "brands" | "categories">; cases: CatalogueCase[];
};
const settings = JSON.parse(readFileSync("docs/qa/UI-03/fixtures/settings-rows.json", "utf8")) as {
  baseRow: RawContent; cases: { id: string; over?: Partial<RawContent>; row?: null; expect: { proposed: string[] } }[];
};
function catalogueFor(test: CatalogueCase) {
  const products = test.products.flatMap(spec => {
    if (spec === "surfexProduct") return [catalogues.surfexProduct];
    const [group, selection] = spec.split(":");
    const list = group === "curatedProducts" ? catalogues.curatedProducts : catalogues.nonCuratedProducts;
    return list.filter(p => selection === "*" || selection.split(",").includes(p.sku));
  }).map(p => ({ ...catalogues.productDefaults, ...p, ...test.patch?.[p.sku] }));
  return { products, brands: Array.isArray(test.brandsOverride) ? test.brandsOverride : catalogues.reference.brands,
    categories: test.categoriesOverride ?? catalogues.reference.categories };
}
async function home(content: SiteContent, catalogue: ReturnType<typeof catalogueFor>, locale: Locale) {
  const view = loadSource("src/views/HomeView.tsx", {
    "@/components/home/HomeMotion": { HomeMotion: leaf("main") },
    "@/components/home/FeaturedShelf": shelf,
    "@/components/home/Showroom": showroom,
    "@/components/home/SurfexStory": { SurfexStory: () => React.createElement("section", { className: "showroom-surfex" }) },
    "@/lib/catalogue/queries": { getCatalogue: async () => catalogue },
    "@/lib/site-content": { getSiteContent: async () => content },
  });
  return renderToStaticMarkup(await view.HomeView({ locale }));
}
const sections = (html: string) => [...html.matchAll(/<(?:section|p) class="showroom-(hero|promo|brands|needs|shelf|surfex|why|proof|ordering|closing)(?:\s|")/g)].map(m => m[1]);
describe.each(["en", "sw"] as const)("homepage contract %s", locale => {
  for (const test of settings.cases) it(test.id + " section order", async () => {
    const content = resolveContent(test.row === null ? null : { ...settings.baseRow, ...test.over }, locale);
    expect(sections(await home(content, catalogueFor(catalogues.cases[0]), locale))).toEqual(test.expect.proposed);
  });
  for (const test of catalogues.cases.filter(c => ["C-01","C-02","C-03","C-04","C-05","C-08"].includes(c.id))) {
    it(test.id + " curated shelf selection and order", async () => {
      const catalogue = catalogueFor(test);
      // Reverse input order so the expected order must come from the actual shelf composition.
      const html = renderToStaticMarkup(React.createElement(shelf.FeaturedShelf, { products: [...catalogue.products].reverse(), locale }));
      const slugs = [...html.matchAll(/class="showroom-shelf-product" href="[^"]*\/product\/([^"]+)"/g)].map(m => m[1]);
      expect(slugs.map(slug => catalogue.products.find(p => p.slug === slug)?.sku)).toEqual(test.expect.shelfSkus ?? []);
      if (test.id === "C-05") {
        expect([...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m => m[1])).toEqual(["multix-5l","ozone-15l","softi-500ml","chap-chap-750ml","quack-750ml","tashu-15l"].map(name => "/showroom/" + name + ".webp"));
        expect(html).not.toContain("/products/TEST.webp");
      }
      if (test.expect.sections) expect(sections(await home(resolveContent(null,locale),catalogue,locale))).toEqual(test.expect.sections);
    });
  }
});
