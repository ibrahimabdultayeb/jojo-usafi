import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The approved homepage cut-outs and the products they stand for (audit C4).
 *
 * The cut-outs in public/showroom/ are artwork from the approved showroom design
 * (commit 90716d3). They are NOT the catalogue photographs that admin can
 * replace (Supabase Storage, matched by SKU). This test pins the mapping
 * between the two so neither side can drift silently:
 *
 *   - change a SKU or image in FeaturedShelf/Showroom  → this test fails until
 *     CUTOUTS and docs/qa/CONTENT-02/cutout-mapping.md are updated together;
 *   - a cut-out file disappears                         → fails;
 *   - the SKU leaves the committed catalogue or its pack size changes → fails.
 *
 * The components are read as TEXT so their composition is not touched.
 */

const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

/** Mirror of docs/qa/CONTENT-02/cutout-mapping.md. Change both together. */
const CUTOUTS = [
  { file: "multix-5l", sku: "EP01-A02", pack: "5LT" },
  { file: "ozone-15l", sku: "EP05-A03", pack: "1500ML" },
  { file: "softi-500ml", sku: "EP09-A07", pack: "500ML" },
  { file: "chap-chap-750ml", sku: "EP02-B06", pack: "750ML" },
  { file: "quack-750ml", sku: "EP04-A06", pack: "750ML" },
  { file: "tashu-15l", sku: "EP06-A03", pack: "1500ML" },
  { file: "surfex-poster", sku: "EP18-A07", pack: "500ML" },
] as const;

/** Homepage artwork that is not a product: the hero backdrop. */
const NON_PRODUCT_ART = new Set(["showroom-panorama"]);

const byFile = new Map(CUTOUTS.map((cutout) => [cutout.file as string, cutout]));

const featuredShelf = read("src/components/home/FeaturedShelf.tsx") + read("src/components/home/curated-products.ts");
const showroom = read("src/components/home/Showroom.tsx");
const surfexStory = read("src/components/home/SurfexStory.tsx");
const catalogue = JSON.parse(read("src/lib/catalogue/generated/catalogue.json")) as {
  products: { sku: string; packSize: string }[];
};

/** FeaturedShelf: ["EP01-A02", "Multix", "multix-5l"] tuples. */
const shelfPairs = [...featuredShelf.matchAll(/\["(EP[\w-]+)",\s*"[^"]+",\s*"([\w-]+)"\]/g)].map(
  ([, sku, file]) => ({ sku, file }),
);
/** Showroom hero stands: { name, sku: "EP01-A02", image: "multix-5l", … }. */
const standPairs = [...showroom.matchAll(/sku:\s*"(EP[\w-]+)",\s*image:\s*"([\w-]+)"/g)].map(
  ([, sku, file]) => ({ sku, file }),
);
/** Shop-by-need tile art: images: ["ozone-15l", "tashu-15l"]. */
const tileFiles = [...showroom.matchAll(/images:\s*\[([^\]]*)\]/g)].flatMap(([, list]) =>
  [...list.matchAll(/"([\w-]+)"/g)].map(([, file]) => file),
);
/** Literal showroomAsset("…") calls (brand logos use a variable and are excluded). */
const literalAssets = [showroom, featuredShelf, surfexStory].flatMap((source) =>
  [...source.matchAll(/showroomAsset\("([\w-]+)"\)/g)].map(([, file]) => file),
);

describe("homepage cut-out mapping", () => {
  it("finds the six FeaturedShelf products and the three hero stands in source", () => {
    expect(shelfPairs).toHaveLength(6);
    expect(standPairs).toHaveLength(3);
  });

  it("pairs every FeaturedShelf and hero-stand cut-out with its documented SKU", () => {
    for (const { sku, file } of [...shelfPairs, ...standPairs]) {
      expect(byFile.get(file)?.sku, `${file} in source is paired with ${sku}`).toBe(sku);
    }
  });

  it("uses only documented cut-outs anywhere on the homepage", () => {
    for (const file of [...tileFiles, ...literalAssets]) {
      expect(byFile.has(file) || NON_PRODUCT_ART.has(file), `${file} is not in cutout-mapping.md`).toBe(true);
    }
  });

  it("has every cut-out file under public/showroom", () => {
    for (const { file } of CUTOUTS) {
      expect(existsSync(new URL(`public/showroom/${file}.webp`, root)), `public/showroom/${file}.webp`).toBe(true);
    }
    expect(existsSync(new URL("public/showroom/surfex-demo.mp4", root))).toBe(true);
  });

  it("has every SKU in the committed catalogue with the pack size the cut-out shows", () => {
    for (const { sku, pack, file } of CUTOUTS) {
      const product = catalogue.products.find((candidate) => candidate.sku === sku);
      expect(product, `${sku} (${file}) is in catalogue.json`).toBeDefined();
      expect(product?.packSize, `${sku} pack size`).toBe(pack);
    }
  });
});
