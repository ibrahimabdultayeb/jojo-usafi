import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { getDictionary, localePath } from "@/lib/i18n";
import { showroomCopy } from "./showroom-copy";
import { cutoutAspect, cutoutFile, cutoutWidths, shelfSizes, tileSizes, type CutoutImage } from "./cutout-files";
import { heroCutouts } from "./hero-cutouts";

/**
 * Sized showroom cut-outs for the hero, the featured shelf and the recovery tiles (audit H15
 * follow-up). Pins: the files exist at the listed widths with the originals' shape and
 * transparency; every place's `sizes` covers the size it really draws the pack at (measured on
 * the production build) without asking for far more; and every place is sharp at 3x.
 */

const root = new URL("../../../", import.meta.url);
const file = (path: string) => fileURLToPath(new URL(path, root));
const images = Object.keys(cutoutWidths) as CutoutImage[];
type Row = { w: number; h: number; shelf: [string, number, number][]; tiles: [string, number, number][] };
const slots = JSON.parse(readFileSync(file("docs/qa/MOBILE-FIX-IMAGES-OFFLINE/measurements/cutout-slots.json"), "utf8")) as Row[];
const heroSlots = JSON.parse(readFileSync(file("docs/qa/MOBILE-FIX-IMAGES-OFFLINE/measurements/hero-slots.json"), "utf8")) as
  { w: number; stands: [string, number, number][] }[];
const heroName: Record<string, CutoutImage> = { multix: "multix-5l", ozone: "ozone-15l", softi: "softi-500ml" };

/** The CSS px a `sizes` value gives on a w x h screen (max-width / max-height conditions only). */
function sizesAt(sizes: string, w: number, h: number): number {
  for (const entry of sizes.split(/,\s*(?![^(]*\))/)) {
    const match = /^((?:\([^)]*\)(?:\s+and\s+)?)*)\s*([\d.]+)(px|vw)$/.exec(entry.trim());
    if (!match) throw new Error(`Unexpected sizes entry: ${entry}`);
    const conditions = [...match[1].matchAll(/\(max-(width|height): ([\d.]+)px\)/g)];
    if (conditions.every(([, axis, max]) => (axis === "width" ? w : h) <= Number(max))) {
      return match[3] === "vw" ? (Number(match[2]) * w) / 100 : Number(match[2]);
    }
  }
  throw new Error("sizes has no default");
}
/** The candidate a browser picks: the narrowest file at least `need` px wide, else the widest. */
const pick = (widths: readonly number[], need: number) => widths.find((width) => width >= need) ?? widths[widths.length - 1];
const drawnIn = (list: [string, number, number][], image: CutoutImage) => list.find(([name]) => name === image)?.[1];

describe("cut-out files", () => {
  it.each(images)("%s: every listed width exists with the original's shape and transparency", async (image) => {
    const original = await sharp(file(`public/showroom/${image}.webp`)).metadata();
    expect(cutoutAspect[image]).toBeCloseTo(original.width! / original.height!, 3);
    const widths = cutoutWidths[image];
    expect([...widths].sort((a, b) => a - b)).toEqual([...widths]);
    for (const width of widths) {
      const path = file(`public${cutoutFile(image, width)}`);
      expect(existsSync(path), cutoutFile(image, width)).toBe(true);
      const meta = await sharp(path).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.hasAlpha, `${image}-${width} keeps transparency`).toBe(true);
      expect(meta.width).toBe(width);
      expect(Math.abs(meta.height! - (original.height! * width) / original.width!)).toBeLessThanOrEqual(1);
      expect(width).toBeLessThanOrEqual(original.width!);
    }
  });

  it.each(images)("%s: the widest file is sharp at 3x in every place, or is the full original width", async (image) => {
    const original = await sharp(file(`public/showroom/${image}.webp`)).metadata();
    const drawn = [
      ...slots.flatMap((row) => [drawnIn(row.shelf, image), drawnIn(row.tiles, image)]),
      ...heroSlots.flatMap((row) => row.stands.filter(([name]) => heroName[name] === image).map(([, w]) => w)),
    ].filter((value): value is number => typeof value === "number");
    const widths = cutoutWidths[image];
    expect(widths[widths.length - 1]).toBeGreaterThanOrEqual(Math.min(original.width!, Math.max(...drawn) * 3));
  });

  it("the hero uses the shared ladders", () => {
    for (const image of Object.keys(heroCutouts) as (keyof typeof heroCutouts)[]) expect(heroCutouts[image].widths).toBe(cutoutWidths[image]);
  });
});

describe("cut-out sizes", () => {
  it("covers the measurements (27 widths, 63 layouts, every pack in both places)", () => {
    expect(slots).toHaveLength(63);
    expect(new Set(slots.map((row) => row.w)).size).toBe(27);
    for (const row of slots) { expect(row.shelf).toHaveLength(6); expect(row.tiles).toHaveLength(5); }
  });

  const places = [
    ["shelf", (image: CutoutImage) => shelfSizes(image), (row: Row) => row.shelf],
    ["404 tiles", (image: CutoutImage) => tileSizes(image, { notFound: true, last: image === "softi-500ml" }), (row: Row) => row.tiles],
  ] as const;
  for (const [place, sizesFor, list] of places) {
    it.each(images)(`${place} %s: sizes never asks for less than the drawn size, and never far more`, (image) => {
      for (const row of slots) {
        const drawn = drawnIn(list(row), image);
        if (drawn === undefined) continue;
        const asked = sizesAt(sizesFor(image), row.w, row.h);
        expect(asked, `${image} at ${row.w}x${row.h}: drawn ${drawn}px`).toBeGreaterThanOrEqual(drawn - 0.5);
        expect(asked, `${image} at ${row.w}x${row.h}: drawn ${drawn}px`).toBeLessThanOrEqual(drawn * 1.25 + 3);
      }
    });

    it.each(images)(`${place} %s: at 1x, 2x and 3x the browser's pick covers the drawn size (or is the widest file)`, (image) => {
      const widths = cutoutWidths[image];
      for (const row of slots) {
        const drawn = drawnIn(list(row), image);
        if (drawn === undefined) continue;
        for (const density of [1, 2, 3]) {
          const chosen = pick(widths, sizesAt(sizesFor(image), row.w, row.h) * density);
          expect(chosen >= drawn * density || chosen === widths[widths.length - 1], `${image} ${row.w}x${row.h} @${density}x`).toBe(true);
        }
      }
    });
  }

  it("the error page never uses the 404's compact phone size", () => {
    for (const image of ["ozone-15l", "chap-chap-750ml", "quack-750ml", "multix-5l", "softi-500ml"] as const) {
      const last = image === "softi-500ml";
      for (const row of slots) {
        // The error page has no compact rule: on a short phone it matches the 404 page at a normal height.
        expect(sizesAt(tileSizes(image, { notFound: false, last }), row.w, row.h))
          .toBe(sizesAt(tileSizes(image, { notFound: true, last }), row.w, 900));
      }
    }
  });

  it("a 390 px phone at 3x gets small files on the shelf, not the originals", () => {
    expect(images.map((image) => pick(cutoutWidths[image], sizesAt(shelfSizes(image), 390, 844) * 3)))
      .toEqual([240, 144, 160, 112, 132, 144]);
  });
});

/** Render RecoverySurface with stand-ins for Next, the icon set and the category tile (it is provider-free). */
function recoverySurface() {
  const source = readFileSync(file("src/components/ui/RecoverySurface.tsx"), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modules: Record<string, unknown> = {
    "next/link": { default: ({ children, ...props }: Record<string, unknown>) => React.createElement("a", props, children as React.ReactNode) },
    "./Icon": { Icon: () => null },
    "@/lib/i18n": { getDictionary, localePath },
    "@/components/home/showroom-copy": { showroomCopy },
    "./CategoryTile": { CategoryTile: ({ category, label, href, size = "regular" }: Record<string, string>) =>
      React.createElement("a", { "data-category": category, "data-size": size, href }, label) },
    "./recovery.css": {},
  };
  const exports: Record<string, (props: Record<string, unknown>) => React.ReactElement> = {};
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports.RecoverySurface;
}

// Owner, 23 Dec 2026: category tiles carry no product photo. The recovery pages (404 and error)
// now use the shared CategoryTile; tileSizes above stays only for its measured sizing rules.
describe("recovery tiles markup", () => {
  const RecoverySurface = recoverySurface();
  const tiles = (locale: "en" | "sw", error: boolean) => {
    const html = renderToStaticMarkup(React.createElement(RecoverySurface, { locale, error }));
    return { html, tiles: [...html.matchAll(/<a data-category="([^"]+)" data-size="([^"]+)" href="([^"]+)">([^<]+)<\/a>/g)].map((m) => m.slice(1)) };
  };

  it.each([[false], [true]])("error=%s: five regular category tiles in the slides' order, no product photos", (error) => {
    const { html, tiles: found } = tiles("en", error);
    expect(html).not.toMatch(/<img/);
    expect(found).toEqual([
      ["laundry-care", "regular", "/shop?category=laundry-care", "Laundry Care"],
      ["kitchen", "regular", "/shop?need=kitchen", "Kitchen"],
      ["washroom-and-surface-care", "regular", "/shop?category=washroom-and-surface-care", "Washroom"],
      ["housekeeping", "regular", "/shop?category=housekeeping", "Housekeeping"],
      ["personal-care", "regular", "/shop?category=personal-care", "Personal Care"],
    ]);
  });

  it("Kiswahili: the same tiles, Kiswahili names and /sw links", () => {
    expect(tiles("sw", false).tiles.map(([, , href, label]) => [href, label])).toEqual([
      ["/sw/shop?category=laundry-care", "Kufulia"],
      ["/sw/shop?need=kitchen", "Jikoni"],
      ["/sw/shop?category=washroom-and-surface-care", "Bafuni"],
      ["/sw/shop?category=housekeeping", "Usafi Wa Nyumba"],
      ["/sw/shop?category=personal-care", "Kujitunza"],
    ]);
  });
});

describe("featured shelf markup", () => {
  it("uses the sized files through srcset, not next/image on the originals", () => {
    const source = readFileSync(file("src/components/home/FeaturedShelf.tsx"), "utf8");
    expect(source).toContain("cutoutImage(image, shelfSizes(image))");
    expect(source).toMatch(/srcSet=\{cutout\.srcSet\} sizes=\{cutout\.sizes\} alt="" loading="lazy"/);
    expect(source).not.toMatch(/from "next\/image"/);
  });
});
