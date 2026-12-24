import { countMatches } from "@/lib/catalogue/shop-facets";
import { shopPage } from "@/lib/catalogue/shop-page";
import { shopHref } from "@/lib/catalogue/shop-address";
import * as curated from "@/components/home/curated-products";
import * as shelfData from "@/lib/catalogue/shelf";
import { groupFamilies } from "@/lib/catalogue/families";
import { shopCategories } from "@/components/shop/shop-categories";
import { orderCategories } from "@/lib/catalogue/category-order";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveContent, type RawContent, type SiteContent } from "@/lib/site-content";
import { fill, getDictionary, localePath, localeVariants, type Locale } from "@/lib/i18n";
import { productName } from "@/lib/catalogue/format";
import { formatPrice } from "@/lib/format";
import { showroomCopy } from "@/components/home/showroom-copy";
import * as heroCutouts from "@/components/home/hero-cutouts";
import * as cutoutFiles from "@/components/home/cutout-files";
import { hasKitchenCollection, kitchenProducts } from "@/lib/catalogue/collections";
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
  "@/lib/catalogue/category-labels": { categoryLabel },
  "@/lib/catalogue/category-order": { orderCategories },
  react: React,
  "next/image": { default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }) },
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/ui/Icon": { Icon: () => null },
  "@/lib/catalogue/format": { productName },
  "@/lib/format": { formatPrice },
  "@/lib/i18n": { getDictionary, localePath },
  "./showroom-copy": { showroomCopy },
};
const carousel = loadSource("src/components/home/NeedCarousel.tsx", {
  ...common, "./need-carousel.css": {},
  "@/components/layout/useMobileNavigation": { useMobileNavigation: () => false },
  "@/components/layout/ShowroomMotion": { useShowroomMotion: () => ({ reduced: true }) },
});
const { needIndex } = carousel as unknown as typeof import("@/components/home/NeedCarousel");

describe("Shop by Need scroll stops", () => {
  it("advances at the midpoint and clamps before entry and after release", () => {
    expect([-1, 0, 0.124, 0.125, 0.25, 0.5, 0.75, 0.875, 1, 2].map(p => needIndex(p, 5)))
      .toEqual([0, 0, 0, 1, 1, 2, 3, 4, 4, 4]);
  });

  it("uses the published category count", () => {
    expect([0, 0.5, 1].map(p => needIndex(p, 3))).toEqual([0, 1, 2]);
    expect(needIndex(1, 1)).toBe(0);
    expect(needIndex(1, 0)).toBe(0);
  });
});

const showroom = loadSource("src/components/home/Showroom.tsx", {
  ...common,
  "react-dom": { preload: () => undefined },
  "./hero-cutouts": heroCutouts,
  "@/components/ui/ArrowSwap": loadSource("src/components/ui/ArrowSwap.tsx", {
    "./category-arrow": loadSource("src/components/ui/category-arrow.ts", {}),
    "./ArrowSwap.module.css": { default: { arrow: "arrow" } },
  }),
  "./NeedMotif": loadSource("src/components/home/NeedMotif.tsx", {}),
  "./NeedCarousel": carousel,
  "./LogoLoop": { LogoLoop: () => React.createElement("section", { className: "showroom-brands" }) },
});
const shelf = loadSource("src/components/home/FeaturedShelf.tsx", {
  "@/lib/i18n/client": { useLocale: (locale: Locale) => ({ t: getDictionary(locale) }) },
  "./curated-products": curated,
  "@/lib/catalogue/shelf": shelfData,
  "@/components/product/FamilyCard": { FamilyCard: ({ initialSku, family }: { initialSku: string; family: ReturnType<typeof groupFamilies>[number] }) =>
    React.createElement("article", { "data-sku": initialSku, "data-sizes": family.sizes.map(size => size.sku).join(",") }) },
  "@/lib/catalogue/families": { groupFamilies },
  ...common, "./Showroom": showroom, "./cutout-files": cutoutFiles,
  "@/components/product/AddToCartControl": { AddToCartControl: () => null },
  "./ShelfScrollbar": { ShelfScrollbar: () => null },
  "@/components/layout/ShowroomMotion": { useShowroomMotion: () => ({ reduced: true }) },
});
const surfexPlayer = loadSource("src/components/home/SurfexPlayer.tsx", {
  ...common, "@/components/ui/Spinner": { Spinner: () => null },
});
const surfexStory = loadSource("src/components/home/SurfexStory.tsx", {
  "./SurfexPlayer": surfexPlayer,
  "@/components/layout/useMobileNavigation": { useMobileNavigation: () => false },
  ...common, "./Showroom": showroom,
  "@/lib/catalogue/shelf": shelfData,
  "@/components/product/AddToCartControl": { AddToCartControl: () => null },
  "@/components/product/Price": { Price: () => null },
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
    "@/lib/i18n": { getDictionary, localePath },
    "@/components/ui/CategoryTile": loadSource("src/components/ui/CategoryTile.tsx", {
      "next/link": { default: leaf("a") }, "./ArrowSwap": { ArrowSwap: () => null },
      "@/components/home/NeedMotif": { NeedMotif: () => null },
      "@/components/shop/shop-categories": { shopCategories },
      "@/components/home/need-themes.css": {}, "./CategoryTile.module.css": { default: {} },
    }),
    "@/components/home/HomeMotion": { HomeMotion: leaf("main") },
    "@/components/home/FeaturedShelf": shelf,
    "@/components/home/curated-products": curated,
    "@/lib/catalogue/shelf": shelfData,
    "@/components/home/Showroom": showroom,
    "@/components/home/SurfexStory": surfexStory,
    "@/lib/catalogue/format": { productName },
    "@/lib/catalogue/queries": { getCatalogue: async () => catalogue },
    "@/lib/catalogue/collections": { hasKitchenCollection },
    "@/lib/site-content": { getSiteContent: async () => content },
  });
  return renderToStaticMarkup(await view.HomeView({ locale }));
}
const sections = (html: string) => [...html.matchAll(/<(?:section|p) class="showroom-(hero|promo|brands|needs|shelf|surfex|ordering|closing)(?:\s|")/g)].map(m => m[1]);
describe.each(["en", "sw"] as const)("homepage contract %s", locale => {
  it("keeps the owner's heading, description and localised button on the stand", async () => {
    const content = {
      ...resolveContent(null, locale),
      heroHeading: "Heading ".repeat(12).trim(),
      heroSub: "Description ".repeat(20).trim(),
      heroCtaLabel: "My button",
      heroCtaHref: "/shop?need=kitchen",
    };
    const html = await home(content, catalogueFor(catalogues.cases[0]), locale);
    expect(html).toContain(content.heroHeading);
    expect(html).toContain(content.heroSub);
    expect(html).toContain(`class="shop-btn" href="${localePath(locale, content.heroCtaHref)}">My button`);
  });

  it("offers every size of each chosen family, with no unrelated packs", async () => {
    const catalogue = catalogueFor(catalogues.cases[0]);
    const seed = catalogue.products.find(p => p.sku === "EP01-A02")!;
    const opening = { ...seed, familyId: "chosen", sizeRank: 2 };
    const smaller = { ...opening, sku: "TEST-SMALL", sizeRank: 1, inStock: false };
    const single = { ...opening, sku: "EP05-A03", familyId: "" };
    const other = { ...single, sku: "TEST-OTHER" };
    catalogue.products = [opening, other, smaller, single];
    expect(curated.curatedSizes(catalogue.products)).toEqual([opening, smaller, single]);
    expect(curated.curatedSizes([other, smaller])).toEqual([]);
    const html = await home(resolveContent(null, locale), catalogue, locale);
    expect(html).toContain('data-sku="EP01-A02" data-sizes="TEST-SMALL,EP01-A02"');
    expect(html).toContain('data-sku="EP05-A03" data-sizes="EP05-A03"');
    const pack = shelfData.cardPack({ ...opening, description: "not shown" });
    expect(pack).not.toHaveProperty("description");
    expect(pack).not.toHaveProperty("supplierId");
    expect(pack.image).not.toHaveProperty("source");
    expect(shelfData.displayProduct(pack)).toMatchObject({ price: seed.price, stockQty: seed.stockQty });
  });

  for (const test of settings.cases) it(test.id + " section order", async () => {
    const content = resolveContent(test.row === null ? null : { ...settings.baseRow, ...test.over }, locale);
    const html = await home(content, catalogueFor(catalogues.cases[0]), locale);
    expect(html.includes('id="categories"')).toBe(content.sections.categories);
    expect(sections(html)).toEqual(test.expect.proposed.filter((name: string) => !["proof", "why"].includes(name)));
  });
  for (const test of catalogues.cases.filter(c => ["C-01","C-02","C-03","C-04","C-05","C-08"].includes(c.id))) {
    it(test.id + " curated shelf selection and order", async () => {
      const catalogue = catalogueFor(test);
      // Reverse input order so the expected order must come from the actual shelf composition.
      const html = renderToStaticMarkup(React.createElement(shelf.FeaturedShelf, { products: [...catalogue.products].reverse(), locale }));
      const slugs = [...html.matchAll(/class="showroom-shelf-product" href="[^"]*\/product\/([^"]+)"/g)].map(m => m[1]);
      expect(slugs.map(slug => catalogue.products.find(p => p.slug === slug)?.sku)).toEqual(test.expect.shelfSkus ?? []);
      expect([...html.matchAll(/<article data-sku="([^"]+)"/g)].map(m => m[1])).toEqual(test.expect.shelfSkus ?? []);
      if (test.id === "C-05") {
        // The approved cut-outs, as sized copies with a srcset (never the full originals), still lazy.
        const names = ["multix-5l","ozone-15l","softi-500ml","chap-chap-750ml","quack-750ml","tashu-15l"] as const;
        const tags = [...html.matchAll(/<img[^>]*>/g)].map(m => m[0]);
        expect(tags.map(tag => /src="([^"]+)"/.exec(tag)![1])).toEqual(names.map(name => cutoutFiles.cutoutFile(name, cutoutFiles.cutoutWidths[name][2])));
        for (const [index, name] of names.entries()) {
          expect(tags[index]).toMatch(new RegExp(`srcSet="/showroom/cutouts/${name}-\\d+\\.webp \\d+w`, "i"));
          expect(tags[index]).toContain(`sizes="${cutoutFiles.shelfSizes(name)}"`);
          expect(tags[index]).toContain('loading="lazy"');
          expect(tags[index]).not.toContain(`/showroom/${name}.webp`);
        }
        expect(html).not.toContain("/products/TEST.webp");
      }
      if (test.expect.sections) expect(sections(await home(resolveContent(null,locale),catalogue,locale))).toEqual(test.expect.sections.filter((name: string) => !["proof", "why"].includes(name)));
    });
  }
});


describe.each(["en", "sw"] as const)("hero stands %s (audit H15)", locale => {
  it("render the three sized cut-outs with srcset and sizes, never the full originals", async () => {
    const html = await home(resolveContent(null, locale), catalogueFor(catalogues.cases[0]), locale);
    const hero = html.slice(html.indexOf('class="showroom-hero"'), html.indexOf('class="showroom-hero-overlay"'));
    const stands = [...hero.matchAll(/<a[^>]*showroom-stand-product[^>]*>(.*?)<\/a>/g)].map(m => m[1]);
    expect(stands).toHaveLength(3);
    for (const [index, image] of ["multix-5l", "ozone-15l", "softi-500ml"].entries()) {
      const tag = /<img[^>]*>/.exec(stands[index])![0];
      expect(tag).toContain(`src="/showroom/cutouts/${image}-`);
      expect(tag).toMatch(new RegExp(`srcSet="/showroom/cutouts/${image}-\\d+\\.webp \\d+w`, "i"));
      expect(tag).toMatch(/sizes="\(max-width: 599px\)/);
      expect(tag).not.toContain(`/showroom/${image}.webp`);
    }
  });
});

describe.each(["en", "sw"] as const)("Kitchen visibility %s", locale => {
  function controls() {
    return loadSource("src/components/shop/ShopControls.tsx", {
      "./ShopSheet": { ShopSheet: () => null, toggleBrand: () => [] },
      "./paging/layout": { OfflineAction: React.createContext(null) },
      "./ShopPlaceholder": { ShopPlaceholder: () => null },
      "@/lib/catalogue/shop-facets": { countMatches },
      "@/lib/catalogue/shop-address": { shopHref },
      "./ShopReturn": { useShopPosition: () => {} },
      "@/lib/a11y/scroll-lock": { afterPageUnlock: (run: () => void) => run() },
      "./shop.css": {},
      "./shop-categories": { shopCategories },
      "@/lib/catalogue/category-labels": { categoryLabel },
  "@/lib/catalogue/category-order": { orderCategories },
  react: React,
      "next/navigation": {
        useRouter: () => ({ push: () => { throw new Error("Unexpected navigation"); } }),
        usePathname: () => localePath(locale, "/shop"),
        useSearchParams: () => new URLSearchParams("need=kitchen"),
      },
      "@/components/ui/GlideSelect": { default: () => null },
      "@/components/ui/StableText": { StableText: ({ children }: { children: React.ReactNode }) => React.createElement("span", null, children), WidthReserver: () => null },
      "@/lib/i18n": { localeVariants, fill },
      "@/components/ui/LoadingLink": { default: leaf("a") },
      "@/components/ui/Icon": { Icon: () => null },
      "@/lib/i18n/client": { useLocale: () => ({ locale, t: getDictionary(locale) }) },
      "@/components/home/showroom-copy": { showroomCopy },
    });
  }

  for (const brandSlug of [null, "chap-chap", "greez-off", "multix"]) {
    it(`renders the tile and filter only with Kitchen products: ${brandSlug ?? "none"}`, async () => {
      // Keep all brand rows even when no Kitchen products exist: brands alone do not qualify.
      const base = catalogueFor(catalogues.cases[0]);
      const catalogue = {
        ...base,
        brands: ["chap-chap", "greez-off", "multix"].map(slug => ({ id: slug, slug })),
        products: [{ ...base.products[0], brandId: brandSlug ?? "other-brand" }],
      };
      const available = brandSlug !== null;
      const homepage = await home(resolveContent(null, locale), catalogue, locale);
      expect(homepage.includes(`href="${localePath(locale, "/shop")}?need=kitchen"`)).toBe(available);
      expect(homepage.includes("<p>Chap Chap</p>")).toBe(available);

      const view = loadSource("src/views/ShopView.tsx", {
        "@/lib/analytics/StorefrontEvents": { SearchMeasured: () => null },
        "@/lib/analytics/search": { searchLabel: () => null },
        "@/lib/site-content": { getSiteContent: async () => resolveContent(null, locale) },
        ...common,
        "@/components/shop/shop-categories": { shopCategories },
        "@/lib/catalogue/families": { groupFamilies },
        "@/lib/catalogue/shop-indexing": {},
        "@/lib/environment": {},
        "@/lib/catalogue/shop-page": { shopPage },
        "@/lib/catalogue/shelf": shelfData,
        "@/components/shop/paging/request": { shopRequest: async () => ({
          preferences: { firstRow: 2 },
          query: { need: "kitchen", brand: [], sort: "featured", search: "" },
        }) },
        "@/components/shop/paging/ShopPaging": { ShopPaging: ({ children }: { children: React.ReactNode }) => children },
        "@/components/shop/ShopGrid": { ShopGrid: ({ families }: { families: unknown[] }) =>
          families.length ? React.createElement("div", { "data-testid": "products" }) : getDictionary(locale).shop.emptyTitle },
        "@/components/shop/ShopControls": controls(),
        "@/components/shop/ShopReturn": { ShopResults: leaf("div") },
        "@/components/ui/Breadcrumbs": loadSource("src/components/ui/Breadcrumbs.tsx", {
          react: React, "./LoadingLink": { default: leaf("a") }, "./Icon": { Icon: () => null },
        }),
        "@/lib/catalogue/collections": { hasKitchenCollection, kitchenProducts },
        "@/lib/catalogue/queries": {
          getCatalogue: async () => catalogue,
          searchProducts: (products: Product[]) => products,
          sortProducts: (products: Product[]) => products,
        },
        "@/lib/i18n": { fill, getDictionary, localePath },
        "@/components/home/showroom-copy": { showroomCopy },
      });
      const shop = renderToStaticMarkup(await view.ShopView({
        locale, searchParams: Promise.resolve({ need: "kitchen" }),
      }));
      // Sort links also retain the incoming filter, even for an empty collection.
      const categoryRow = shop.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      expect(categoryRow?.includes('href="' + localePath(locale, "/shop") + '?need=kitchen"')).toBe(available);
      if (available) {
        expect(categoryRow).toContain(`aria-current="page">${showroomCopy(locale).categories[1][0]}</a>`);
        expect(shop).toContain('data-testid="products"');
      } else {
        expect(shop).toContain(getDictionary(locale).shop.emptyTitle);
        expect(shop).not.toContain('data-testid="products"');
      }
    });
  }
});

describe.each(["en", "sw"] as const)("footer labels and Owner ordering %s", locale => {
  it("places Kitchen and omits Vehicle care until it has public products", async () => {
    const categories = [
      { id: "laundry", slug: "laundry-care", name: "Old laundry" },
      { id: "vehicle", slug: "vehicle-care", name: "Old vehicle" },
    ];
    let publicVehicle = false;
    const footer = loadSource("src/components/layout/Footer.tsx", {
      ...common,
      "./Logo": { Logo: () => null },
      "@/lib/contact": { getContact: async () => ({ socials: {} }) },
      "@/lib/site-logo": { getSiteLogo: async () => null },
      "./SocialLinks": { SocialLinks: () => null },
      "./ShowroomMotion": { MotionPreference: () => null },
      "./FooterGroups": { FooterGroups: ({ groups }: { groups: { id: string; title: string; content: React.ReactNode }[] }) =>
        groups.map(({ id, title, content }) => React.createElement("div", { key: id }, React.createElement("h2", null, title), content)) },
      "@/lib/i18n": { fill, getDictionary, localePath },
      "@/components/home/showroom-copy": { showroomCopy },
      "@/lib/catalogue/collections": { hasKitchenCollection: () => true },
      "@/lib/catalogue/queries": { getCatalogue: async () => ({
        categories, brands: [], products: publicVehicle ? [{ categoryId: "vehicle" }] : [],
      }) },
      "@/lib/site-content": { getSiteContent: async () => ({
        categoryOrder: ["vehicle-care", "kitchen", "laundry-care"],
      }) },
    });
    const render = async () => renderToStaticMarkup(await footer.Footer({ locale }));
    const without = await render();
    expect(without).not.toContain("?category=vehicle-care");
    expect(without).toContain(categoryLabel(categories[0], locale));
    expect(without.indexOf("?need=kitchen")).toBeLessThan(without.indexOf("?category=laundry-care"));
    publicVehicle = true;
    const withVehicle = await render();
    expect(withVehicle).toContain(categoryLabel(categories[1], locale));
    expect(withVehicle.indexOf("?category=vehicle-care")).toBeLessThan(withVehicle.indexOf("?need=kitchen"));
    expect(withVehicle).not.toContain("Old vehicle");
    expect(withVehicle).not.toContain("Old laundry");
  });
});

describe.each(["en", "sw"] as const)("Surfex caption %s", locale => {
  it("offers one localised play action with no movie source until activation", () => {
    const html = renderToStaticMarkup(React.createElement(surfexPlayer.SurfexPlayer, {
      locale, poster: "/poster.webp", clip: { src: "/demo.mp4", hasAudio: false },
    }));
    expect(html).toContain('poster="/poster.webp"');
    expect(html).toContain('preload="none"');
    expect(html).toContain(showroomCopy(locale).videoPlay);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toMatch(/demo\.mp4|autoplay|controls/i);
  });
  const catalogue = () => ({
    products: [{ ...catalogues.productDefaults, ...catalogues.surfexProduct,
      family: "Surface Sanitizer", variant: "", packSize: "500ML" } as Product],
    brands: catalogues.reference.brands,
    categories: catalogues.reference.categories,
  });
  it("renders the brand, product name and exact pack size from catalogue data", async () => {
    const html = await home(resolveContent(null, locale), catalogue(), locale);
    expect(html).toContain("<figcaption>Surfex Surface Sanitizer <span>· 500ML</span></figcaption>");
  });
  it("links surface care to Housekeeping without changing link copy", async () => {
    const html = await home(resolveContent(null, locale), catalogue(), locale);
    expect(html).toContain('href="' + localePath(locale, "/shop") + '?category=housekeeping">' + showroomCopy(locale).surfaceCare + '</a>');
  });
  it("tracks catalogue name and pack changes", async () => {
    const data = catalogue();
    data.products[0] = { ...data.products[0], family: "Fixture sanitizer", packSize: "TEST PACK" };
    const html = await home(resolveContent(null, locale), data, locale);
    expect(html).toContain("<figcaption>Surfex Fixture sanitizer <span>· TEST PACK</span></figcaption>");
  });
  it("renders no caption when EP18-A07 is missing", async () => {
    const html = await home(resolveContent(null, locale), { ...catalogue(), products: [] }, locale);
    expect(html).not.toContain("<figcaption>");
    expect(html).not.toContain('class="showroom-surfex"');
  });
  it("renders no fallback caption without caption data", () => {
    const html = renderToStaticMarkup(React.createElement(surfexStory.SurfexStory, { locale, slug: "fixture" }));
    expect(html).not.toContain("<figcaption>");
  });
});
