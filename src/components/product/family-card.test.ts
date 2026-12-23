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

  it("prioritises sold out, then the selected line, then public low stock", () => {
    expect(cardNote({ ...small, inStock: false }, 3, en).text).toBe("Sold Out");
    expect(cardNote({ ...small, stockQty: 0 }, 2, sw).text).toBe("Imeisha");
    expect(cardNote(small, 3, sw).text).toBe("3 Kikapuni");
    expect(cardNote(small, 1, en).text).toBe("1 In Cart");
    expect(cardNote({ ...small, lowStockThreshold: 0, lowStock: true }, 0, sw).text).toBe("Zimebaki 4 tu");
    expect(cardNote(small, 0, en).text).toBe("Only 4 left");
    expect(cardNote({ ...small, lowStock: false }, 0, en).text).toBe("");
  });

  it("matches measured packs only to their approved originals", () => {
    for (const [sku, [width, height, x, y, w, h]] of Object.entries(frames)) {
      const image = { src: `https://example.org/storage/v1/object/public/product-media/${sku}/primary.webp`, width, height, source: "" };
      expect(x >= 0 && x + w <= width && y >= 0 && y + h <= height && w > 0 && h > 0).toBe(true);
      expect(packFrame({ sku, image })?.scale).toBeCloseTo(width / h);
      expect(packFrame({ sku, image: { ...image, width: 1200 } })).toBeUndefined();
      expect(packFrame({ sku, image: { ...image, src: image.src.replace("primary", "replacement") } })).toBeUndefined();
    }
    expect(packFrame({ sku: "none", image: null })).toBeUndefined();
  });

  it("allows lazy layout sizing and accounts for the padded original for eager requests", () => {
    expect(cardImageSizes("list", 1.25, false)).toBe("auto, calc(140px * 1.125)");
    expect(cardImageSizes("compact", 1.25, true)).toContain("(min-width: 360px) calc(((100vw - 48px) / 3 - 36px) * 1.125)");
    expect(cardImageSizes("regular", 1.25, true)).toMatch(/^\(min-width: 1280px\).*1\.125/);
  });
});
