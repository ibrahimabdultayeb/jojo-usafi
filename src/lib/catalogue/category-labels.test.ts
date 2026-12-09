import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { showroomCopy } from "@/components/home/showroom-copy";
import { CATEGORY_LABELS, categoryLabel, isKnownCategorySlug, type CategorySlug } from "./category-labels";

/**
 * Category names follow the page's language (UX-02 K-1, CONTENT-07).
 * The data keeps the Product Master's name; the page chooses by slug.
 */

const root = new URL("../../../", import.meta.url);
const snapshot = JSON.parse(readFileSync(new URL("src/lib/catalogue/generated/catalogue.json", root), "utf8")) as {
  categories: { slug: string; name: string }[];
};

/** As the Product Master spells them today (catalogue snapshot). */
const DB = {
  "laundry-care": "Laundry Care",
  "washroom-and-surface-care": "Washroom & Surface Care",
  housekeeping: "Housekeeping",
  "personal-care": "Personal Care",
  "vehicle-care": "Vehicle Care",
} as const satisfies Record<CategorySlug, string>;

const category = (slug: CategorySlug) => ({ slug, name: DB[slug] });

describe("category labels", () => {
  it("names every category in the catalogue snapshot, in both languages", () => {
    expect(snapshot.categories.length).toBeGreaterThan(0);
    for (const { slug, name } of snapshot.categories) {
      expect(isKnownCategorySlug(slug), `no label for category slug "${slug}"`).toBe(true);
      expect(name).toBe(DB[slug as CategorySlug]);
    }
    expect(Object.keys(CATEGORY_LABELS.en).sort()).toEqual(snapshot.categories.map((c) => c.slug).sort());
  });

  it("uses one canonical English spelling, sentence case, short washroom name", () => {
    expect(CATEGORY_LABELS.en).toEqual({
      "laundry-care": "Laundry care",
      "washroom-and-surface-care": "Washroom",
      housekeeping: "Housekeeping",
      "personal-care": "Personal care",
      "vehicle-care": "Vehicle care",
    });
    expect(categoryLabel(category("laundry-care"), "en")).toBe("Laundry care");
    expect(categoryLabel(category("washroom-and-surface-care"), "en")).toBe("Washroom");
  });

  it("shows Kiswahili on the Kiswahili site, never the English", () => {
    for (const slug of Object.keys(DB) as CategorySlug[]) {
      const label = categoryLabel(category(slug), "sw");
      expect(label).toBe(CATEGORY_LABELS.sw[slug]);
      expect(label).not.toBe(CATEGORY_LABELS.en[slug]);
      expect(label).not.toBe(DB[slug]);
      expect(label.trim()).toBe(label);
      expect(label).not.toBe("");
    }
    expect(categoryLabel(category("vehicle-care"), "sw")).toBe("Usafi wa magari");
  });

  it("matches the footer and homepage tile words, so one category has one name per language", () => {
    // Index → slug exactly as Footer.tsx pairs them (Kitchen, index 1, is a collection, not a category).
    const tiles: [number, CategorySlug][] = [
      [0, "laundry-care"],
      [2, "washroom-and-surface-care"],
      [3, "housekeeping"],
      [4, "personal-care"],
    ];
    for (const locale of ["en", "sw"] as const) {
      for (const [index, slug] of tiles) {
        expect(categoryLabel(category(slug), locale)).toBe(showroomCopy(locale).categories[index][0]);
      }
    }
  });

  it("shows an unknown category's own name rather than guessing", () => {
    const added = { slug: "garden-care", name: "Garden Care" };
    expect(categoryLabel(added, "en")).toBe("Garden Care");
    expect(categoryLabel(added, "sw")).toBe("Garden Care");
  });

  it("is not fooled by inherited object keys", () => {
    for (const slug of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(isKnownCategorySlug(slug)).toBe(false);
      expect(categoryLabel({ slug, name: "Fallback" }, "sw")).toBe("Fallback");
    }
  });

  it("leaves the cached category untouched", () => {
    const cached = Object.freeze(category("personal-care"));
    expect(categoryLabel(cached, "sw")).toBe("Kujitunza");
    expect(cached).toEqual({ slug: "personal-care", name: "Personal Care" });
  });
});
