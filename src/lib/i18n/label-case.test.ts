import { describe, expect, it } from "vitest";
import { showroomCopy } from "@/components/home/showroom-copy";
import keys from "./title-case-keys.json";
import { en } from "./dictionaries/en";
import { sw } from "./dictionaries/sw";
import { labelCase } from "./label-case";
import { CATEGORY_LABELS } from "@/lib/catalogue/category-labels";
import { BADGE_LABELS } from "@/lib/catalogue/labels";

function get(dict: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], dict);
}

describe("storefront label casing (SF-LABELS)", () => {
  it("capitalises every word but keeps acronyms, units and brands", () => {
    expect(labelCase("Price & size")).toBe("Price & Size");
    expect(labelCase("Delivery & payment")).toBe("Delivery & Payment");
    expect(labelCase("Area in Dar es Salaam")).toBe("Area In Dar es Salaam");
    expect(labelCase("Pay on delivery · 5L TSh EcoPlus M-Pesa")).toBe("Pay On Delivery · 5L TSh EcoPlus M-Pesa");
    expect(labelCase("Details (up to 1,000 characters)")).toBe("Details (Up To 1,000 Characters)");
  });

  for (const [name, dict] of [["en", en], ["sw", sw]] as const) {
    it(`keeps every listed ${name} label in Title Case`, () => {
      for (const key of keys) {
        const value = get(dict, key);
        expect(typeof value, `${name}.${key}`).toBe("string");
        expect(value, `${name}.${key}`).toBe(labelCase(value as string));
      }
    });
  }

  it("keeps homepage labels and every Shop By Need card in Title Case", () => {
    for (const locale of ["en", "sw"] as const) {
      const copy = showroomCopy(locale);
      for (const value of [
        copy.heroLabel, copy.needs, copy.why, copy.shoppingPaths, copy.needPosition, copy.surfexVideo,
        ...copy.categories.flat(),
      ]) expect(value).toBe(labelCase(value));
    }
  });

  it("keeps category and badge titles in Title Case in both languages", () => {
    for (const locale of ["en", "sw"] as const) {
      for (const value of Object.values(CATEGORY_LABELS[locale])) expect(value).toBe(labelCase(value));
      for (const value of Object.values(BADGE_LABELS[locale])) expect(value).toBe(labelCase(value));
    }
  });
});
