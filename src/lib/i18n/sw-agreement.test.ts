import { describe, expect, it } from "vitest";
import { sw } from "./dictionaries/sw";

/** Every string in a dictionary-like value, with its dotted key. */
function strings(value: unknown, path = "", out: [string, string][] = []): [string, string][] {
  if (typeof value === "string") out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((item, index) => strings(item, `${path}.${index}`, out));
  else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) strings(item, path ? `${path}.${key}` : key, out);
  return out;
}

/**
 * Kiswahili decisions of 23 December 2026 (docs/content/SW-REVIEW.md, redesign section; still
 * pending a native review, but applied because the redesign is not live yet).
 */
describe("Kiswahili agreement and glossary decisions", () => {
  it("page buttons agree with \"ukurasa\" (U class): Uliotangulia / Unaofuata, in the shop and the admin", () => {
    expect([sw.shop.paging.prev, sw.shop.paging.next]).toEqual(["Uliotangulia", "Unaofuata"]);
    expect([sw.adminToolbar.prev, sw.adminToolbar.next]).toEqual(["Uliotangulia", "Unaofuata"]);
    expect([sw.adminRhythm.previous, sw.adminRhythm.next]).toEqual(["Uliotangulia", "Unaofuata"]);
    // Screen-reader labels already say the noun with the right agreement.
    expect([sw.shop.paging.previousPage, sw.shop.paging.nextPage]).toEqual(["Ukurasa uliotangulia", "Ukurasa unaofuata"]);
  });

  it("a page button never stands alone with the N-class form", () => {
    const loose = strings(sw).filter(([, text]) => /^(Iliyotangulia|Inayofuata)$/.test(text.trim()));
    expect(loose).toEqual([]);
  });

  it("Pack Type is \"Kifungashio\" (never \"Aina ya …\", which reads as Category)", () => {
    expect(sw.admin.activity.fields.pack_type).toBe("Kifungashio");
  });

  it("the rider is \"msafirishaji\" everywhere, never \"dereva\"", () => {
    expect(strings(sw).filter(([, text]) => /\bm?a?dereva\b/i.test(text))).toEqual([]);
    expect(sw.checkout.paymentCashNote).toContain("msafirishaji");
    expect(sw.admin.order.hintHandOver).toContain("msafirishaji");
  });
});
