import { describe, expect, it } from "vitest";
import { groupFamilies } from "@/lib/catalogue/families";
import type { Product } from "@/lib/catalogue/types";
import { getDictionary } from "@/lib/i18n";
import { cardImageSizes, cardName, cardNote, packFrame, selectedSize } from "./family-card";
import frames from "./card-frames.json";

const small = {
  sku: "SMALL", familyId: "F", family: "Multipurpose Detergent Lemon Fresh", variant: "",
  packSize: "750ML", sizeRank: 750, stockQty: 4, lowStockThreshold: 5, inStock: true,
} as Product;
const large = { ...small, sku: "LARGE", sizeRank: 5000, packSize: "5LT", bestSeller: true };
const en = getDictionary("en");
const sw = getDictionary("sw");

describe("family card", () => {
  it("uses the requested size even when sold out, falling back to the family default for stale SKUs", () => {
    const [family] = groupFamilies([{ ...small, inStock: false }, large]);
    expect(selectedSize(family, "SMALL").inStock).toBe(false);
    expect(selectedSize(family, "unknown")).toBe(large);
    expect(selectedSize(family)).toBe(large);
  });

  it("keeps multi-word variants, explicit variant fields and unfamiliar names intact", () => {
    expect(cardName("Multix", small)).toEqual({ main: "Multix Lemon Fresh", type: "Multipurpose Detergent" });
    expect(cardName("Example", { family: "Soap", variant: "Pink Rose" })).toEqual({ main: "Example Pink Rose", type: "Soap" });
    expect(cardName("Example", { family: "Tile & Grout Cleaner", variant: "" })).toEqual({ main: "Example", type: "Tile & Grout Cleaner" });
  });

  it("uses the tag only for public availability, with sold out first", () => {
    expect(cardNote({ ...small, inStock: false }, en).text).toBe("Sold Out");
    expect(cardNote({ ...small, stockQty: 0 }, sw).text).toBe("Imeisha");
    expect(cardNote({ ...small, lowStockThreshold: 0, lowStock: true }, sw).text).toBe("Zimebaki 4 tu");
    expect(cardNote(small, en).text).toBe("Only 4 left");
    expect(cardNote({ ...small, lowStock: false }, en).text).toBe("");
  });

  it.each([
    ["EP01-A06", "03388e45", 800],
    ["EP01-A02", "718067d3", 1024],
  ] as const)("frames only the exact published file for %s", (sku, code, width) => {
    const root = "https://example.org/storage/v1/object/public/product-media/";
    const name = sku.toLowerCase() + "-primary-" + code + ".webp";
    const src = root + sku + "/" + name;
    const fit = (url: string, height: number = width) =>
      packFrame({ sku, image: { src: url, width, height, source: "" } });
    expect(fit(src)?.scale).toBeGreaterThan(1);
    expect(fit(src + "?v=123#photo")).toEqual(fit(src));
    expect(fit(src, 600)).toBeUndefined();
    for (const other of ["01234567", "20261224123300", "1", code + "0"]) {
      expect(fit(src.replace(code, other))).toBeUndefined();
    }
    expect(fit(root + "OTHER/" + name)).toBeUndefined();
    expect(fit(src.replace("product-media", "website-media"))).toBeUndefined();
    expect(fit(src.replace(sku.toLowerCase(), "other"))).toBeUndefined();
    expect(fit(src.replace(".webp", ".jpg"))).toBeUndefined();
  });

  it("matches measured packs only to their approved originals", () => {
    const { versions, bounds, ...local } = frames;
    expect(Object.keys(versions)).toHaveLength(95);
    for (const [file, index] of Object.entries(versions)) {
      const [sku, code] = file.split("/");
      const [width, height, , , , h] = index === -1 ? local[sku as keyof typeof local] : bounds[index];
      const src = `https://example.org/storage/v1/object/public/product-media/${sku}/${sku.toLowerCase()}-primary-${code}.webp`;
      expect(packFrame({ sku, image: { src, width, height, source: "" } })?.scale).toBeCloseTo(width / h);
    }
    for (const [sku, [width, height, x, y, w, h]] of Object.entries(local)) {
      const image = { src: `https://example.org/storage/v1/object/public/product-media/${sku}/primary.webp`, width, height, source: "" };
      expect(x >= 0 && x + w <= width && y >= 0 && y + h <= height && w > 0 && h > 0).toBe(true);
      expect(packFrame({ sku, image })?.scale).toBeCloseTo(width / h);
      expect(packFrame({ sku, image: { ...image, width: 1200 } })).toBeUndefined();
      expect(packFrame({ sku, image: { ...image, src: image.src.replace("primary", "replacement") } })).toBeUndefined();
    }
    expect(packFrame({ sku: "none", image: null })).toBeUndefined();
  });

  it("allows lazy layout sizing and accounts for the padded original for eager requests", () => {
    expect(cardImageSizes("list", 1.25, false)).toBe("auto, calc(115px * 1.125)");
    expect(cardImageSizes("compact", 1.25, true)).toContain("calc(59px * 1.125)");
    expect(cardImageSizes("regular", 1.25, true)).toMatch(/^\(min-width: 1024px\).*1\.125/);
  });
});
