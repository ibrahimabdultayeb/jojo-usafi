import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as shopCategoriesModule from "@/components/shop/shop-categories";
import { shopCategories } from "@/components/shop/shop-categories";
import type { Category } from "@/lib/catalogue/types";

/**
 * CategoryTile (owner, 23 Dec 2026): the category tiles take the desktop Shop By Need look -
 * the slide's blue gradient, the category's accent and glow, its NeedMotif drawing - with no
 * product photo. Pins the API other screens rely on (slug, label, href, size, onNavigate), the
 * slug-to-theme map including the Kitchen collection, the drawings, and that the colours live
 * in one place (need-themes.css) with the desktop slides' values unchanged.
 */

const root = new URL("../../../", import.meta.url);
const file = (path: string) => fileURLToPath(new URL(path, root));
const read = (path: string) => readFileSync(file(path), "utf8");
const transpile = (path: string) => ts.transpileModule(read(path), {
  compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function load<T>(path: string, modules: Record<string, unknown>): T {
  const exports = {} as T;
  new Function("require", "exports", "React", transpile(path))((id: string) => {
    if (!(id in modules)) throw new Error(`Unexpected dependency of ${path}: ${id}`);
    return modules[id];
  }, exports, React);
  return exports;
}

type Theme = "laundry" | "kitchen" | "washroom" | "housekeeping" | "personal" | "vehicle";
const NeedMotifModule = load<{ NeedMotif: (props: { theme: Theme; viewBox?: string; className?: string }) => React.ReactElement }>(
  "src/components/home/NeedMotif.tsx", {});
const navigations: unknown[] = [];
const Tile = load<{
  CategoryTile: (props: Record<string, unknown>) => React.ReactElement;
  categoryTheme: (category: string) => Theme;
  categoryTileLinks: (categories: readonly Category[], locale: "en" | "sw", kitchen: boolean, shopHref: string, order?: readonly string[] | null) =>
    { category: string; label: string; href: string; theme: Theme }[];
  CATEGORY_TILE_CROPS: Record<Theme, string>;
}>("src/components/ui/CategoryTile.tsx", {
  "next/link": { default: ({ children, onNavigate, ...props }: Record<string, unknown>) => {
    navigations.push(onNavigate);
    return React.createElement("a", props, children as React.ReactNode);
  } },
  "./ArrowSwap": { ArrowSwap: ({ size, className, trigger }: { size: number; className: string; trigger: string }) =>
    React.createElement("span", { "data-arrow-swap": "", "data-size": size, "data-trigger": trigger, className }) },
  "@/components/home/NeedMotif": NeedMotifModule,
  "@/components/shop/shop-categories": shopCategoriesModule,
  "@/components/home/need-themes.css": {},
  "./CategoryTile.module.css": { default: { tile: "tile", art: "art", motif: "motif", arrow: "arrow", label: "label" } },
});

const category = (slug: string, name: string) => ({ slug, name }) as Category;
const catalogue = [
  category("laundry-care", "Laundry Care"),
  category("washroom-and-surface-care", "Washroom & Surface Care"),
  category("housekeeping", "Housekeeping"),
  category("personal-care", "Personal Care"),
  category("vehicle-care", "Vehicle Care"),
];
const themes: Theme[] = ["laundry", "kitchen", "washroom", "housekeeping", "personal", "vehicle"];

describe("category themes", () => {
  it("maps every shop category and the Kitchen collection to its Shop By Need theme", () => {
    expect(["laundry-care", "kitchen", "washroom-and-surface-care", "housekeeping", "personal-care", "vehicle-care"].map(Tile.categoryTheme))
      .toEqual(themes);
  });

  it("gives a category added later (and inherited names) Housekeeping's theme, never undefined", () => {
    expect(Tile.categoryTheme("garden-care")).toBe("housekeeping");
    expect(Tile.categoryTheme("constructor")).toBe("housekeeping");
  });

  it("lists the shop's categories as tiles in shopCategories' order, Kitchen by its need filter", () => {
    const links = Tile.categoryTileLinks(catalogue, "sw", true, "/sw/shop");
    expect(links.map(link => link.category)).toEqual(shopCategories(catalogue, "sw", true).map(link => link.key));
    expect(links).toContainEqual({ category: "kitchen", label: "Jikoni", href: "/sw/shop?need=kitchen", theme: "kitchen" });
    expect(links).toContainEqual({ category: "vehicle-care", label: "Usafi Wa Magari", href: "/sw/shop?category=vehicle-care", theme: "vehicle" });
    expect(links).toContainEqual({ category: "washroom-and-surface-care", label: "Bafuni", href: "/sw/shop?category=washroom-and-surface-care", theme: "washroom" });
  });

  it("leaves Kitchen out when the collection has no products, and follows the owner's order", () => {
    expect(Tile.categoryTileLinks(catalogue, "en", false, "/shop").some(link => link.category === "kitchen")).toBe(false);
    const order = ["vehicle-care", "kitchen"];
    expect(Tile.categoryTileLinks(catalogue, "en", true, "/shop", order).map(link => link.category))
      .toEqual(shopCategories(catalogue, "en", true, order).map(link => link.key));
  });
});

describe("CategoryTile markup", () => {
  const render = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(Tile.CategoryTile, props));

  it("is one link: the theme's drawing, the arrow, the name; no product photo", () => {
    const html = render({ category: "kitchen", label: "Kitchen", href: "/shop?need=kitchen" });
    expect(html).toMatch(/^<a href="\/shop\?need=kitchen" class="tile" data-size="regular" data-theme="kitchen" data-category-tile="">/);
    expect(html).toContain(`<svg class="motif" aria-hidden="true" focusable="false" viewBox="${Tile.CATEGORY_TILE_CROPS.kitchen}"`);
    expect(html).toContain('<span data-arrow-swap="" data-size="20" data-trigger="tile" class="arrow"></span>');
    expect(html).toMatch(/<span class="label">Kitchen<\/span><\/a>$/);
    expect(html).not.toMatch(/<img/);
    expect((html.match(/<a /g) ?? []).length).toBe(1);
  });

  it("compact size: smaller arrow, same parts; onNavigate reaches the link", () => {
    const onNavigate = () => {};
    navigations.length = 0;
    const html = render({ category: "vehicle-care", label: "Usafi Wa Magari", href: "/sw/shop?category=vehicle-care", size: "compact", onNavigate });
    expect(html).toContain('data-size="compact" data-theme="vehicle"');
    expect(html).toContain('data-size="16" data-trigger="tile" class="arrow"');
    expect(navigations).toEqual([onNavigate]);
  });

  it("every theme has a crop inside its 640 x 640 drawing and a drawing to show (Vehicle Care included)", () => {
    for (const theme of themes) {
      const [x, y, w, h] = Tile.CATEGORY_TILE_CROPS[theme].split(" ").map(Number);
      expect(w, theme).toBe(h);
      expect(x + w / 2, theme).toBeGreaterThan(0);
      expect(x + w / 2, theme).toBeLessThan(640);
      expect(y + h / 2, theme).toBeGreaterThan(0);
      expect(y + h / 2, theme).toBeLessThan(640);
      const svg = renderToStaticMarkup(React.createElement(NeedMotifModule.NeedMotif, { theme }));
      expect(svg.match(/<(path|circle|ellipse|rect)\b/g)?.length ?? 0, theme).toBeGreaterThan(5);
    }
    const vehicle = renderToStaticMarkup(React.createElement(NeedMotifModule.NeedMotif, { theme: "vehicle" }));
    expect(vehicle).toContain('<circle r="176"></circle>'); // the tyre
    expect((vehicle.match(/rotate\(\d+\)" d="M0-162V-174"/g) ?? []).length).toBe(30); // its tread
  });

  it("the desktop slides keep their own drawing class and the full 640 drawing", () => {
    expect(renderToStaticMarkup(React.createElement(NeedMotifModule.NeedMotif, { theme: "kitchen" })))
      .toMatch(/^<svg class="need-motif" aria-hidden="true" focusable="false" viewBox="0 0 640 640"/);
  });
});

describe("one place for the Shop By Need colours", () => {
  const shared = read("src/components/home/need-themes.css");
  const values = Object.fromEntries([...shared.matchAll(/--need-(\w+)-(sea|light|accent|brand):\s*(#[0-9a-f]{6})/g)].map(m => [`${m[1]}-${m[2]}`, m[3]]));

  it("need-themes.css defines the four colours of all six themes", () => {
    for (const theme of themes) for (const role of ["sea", "light", "accent", "brand"]) expect(values[`${theme}-${role}`], `${theme}-${role}`).toMatch(/^#/);
  });

  it("the desktop slides' colours are exactly what they were before the move", () => {
    expect(values).toMatchObject({
      "laundry-sea": "#0a1b3d", "laundry-light": "#224f92", "laundry-accent": "#7aeaff", "laundry-brand": "#c4f5ff",
      "kitchen-sea": "#0c2147", "kitchen-light": "#25579e", "kitchen-accent": "#ff9514", "kitchen-brand": "#ffcf80",
      "washroom-sea": "#0f2752", "washroom-light": "#2b5fae", "washroom-accent": "#ffe488", "washroom-brand": "#fff1b9",
      "housekeeping-sea": "#0e244d", "housekeeping-light": "#2959a5", "housekeeping-accent": "#e0cfff", "housekeeping-brand": "#e9dfff",
      "personal-sea": "#0b1f44", "personal-light": "#245296", "personal-accent": "#ffbada", "personal-brand": "#ffdaec",
    });
  });

  it("the slides and the tiles read the shared values instead of copying them", () => {
    const carousel = read("src/components/home/need-carousel.css");
    expect(carousel).toMatch(/^[\s\S]*?@import "\.\/need-themes\.css";/);
    // Every theme colour the slides set is a var(--need-…); none is a hex copy.
    const declared = [...carousel.matchAll(/--(sea|light|accent|brand):\s*([^;]+);/g)].map(m => m[2].trim());
    expect(declared).toHaveLength(20);
    for (const value of declared) expect(value).toMatch(/^var\(--need-(laundry|kitchen|washroom|housekeeping|personal)-(sea|light|accent|brand)\)$/);
    // The tile's only literal colours are the mask black and the focus-ring white.
    const tileCss = read("src/components/ui/CategoryTile.module.css").toLowerCase();
    expect([...new Set(tileCss.match(/#[0-9a-f]{3,8}\b/g))].sort()).toEqual(["#000", "#fff"]);
    for (const hex of Object.values(values)) expect(tileCss, hex).not.toContain(hex);
  });
});
