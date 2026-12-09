import { describe, expect, it } from "vitest";
import { resolveLocalised } from "./content";
import { resolveLocalised as fromProductSchema } from "@/lib/seo/product-schema";

/*
 * The text fallback rule (docs/I18N.md, "Text fallback rule"):
 *   SW page: approved SW → approved EN → null
 *   EN page: approved EN → null
 * Blank or whitespace-only counts as absent.
 */

const BLANKS = [undefined, null, "", " ", "   ", "\n\t "] as const;

describe("resolveLocalised — Kiswahili page", () => {
  it("shows Kiswahili when it exists", () => {
    expect(resolveLocalised({ en: "E", sw: "S" }, "sw")).toEqual({ text: "S", locale: "sw" });
  });

  it("falls back to English when Kiswahili is missing, and says the text is English", () => {
    expect(resolveLocalised({ en: "E" }, "sw")).toEqual({ text: "E", locale: "en" });
  });

  it("treats every kind of blank Kiswahili as missing", () => {
    for (const blank of BLANKS) {
      expect(resolveLocalised({ en: "E", sw: blank }, "sw")).toEqual({ text: "E", locale: "en" });
    }
  });

  it("still shows Kiswahili when English is missing", () => {
    expect(resolveLocalised({ sw: "S" }, "sw")).toEqual({ text: "S", locale: "sw" });
    for (const blank of BLANKS) {
      expect(resolveLocalised({ en: blank, sw: "S" }, "sw")).toEqual({ text: "S", locale: "sw" });
    }
  });

  it("returns null when both are missing or blank", () => {
    expect(resolveLocalised({}, "sw")).toBeNull();
    for (const en of BLANKS) {
      for (const sw of BLANKS) {
        expect(resolveLocalised({ en, sw }, "sw")).toBeNull();
      }
    }
  });
});

describe("resolveLocalised — English page", () => {
  it("shows English when it exists, even if Kiswahili exists too", () => {
    expect(resolveLocalised({ en: "E", sw: "S" }, "en")).toEqual({ text: "E", locale: "en" });
    expect(resolveLocalised({ en: "E" }, "en")).toEqual({ text: "E", locale: "en" });
  });

  it("never shows Kiswahili on the English page", () => {
    expect(resolveLocalised({ sw: "S" }, "en")).toBeNull();
    for (const blank of BLANKS) {
      expect(resolveLocalised({ en: blank, sw: "S" }, "en")).toBeNull();
    }
  });

  it("returns null when both are missing or blank", () => {
    expect(resolveLocalised({}, "en")).toBeNull();
    for (const blank of BLANKS) {
      expect(resolveLocalised({ en: blank, sw: blank }, "en")).toBeNull();
    }
  });
});

describe("resolveLocalised — the text itself", () => {
  it("trims surrounding whitespace and never mixes the two languages", () => {
    expect(resolveLocalised({ en: "  Lemon scent.  ", sw: " Harufu ya limau. " }, "sw")).toEqual({
      text: "Harufu ya limau.",
      locale: "sw",
    });
    expect(resolveLocalised({ en: "  Lemon scent.  " }, "sw")).toEqual({ text: "Lemon scent.", locale: "en" });
  });

  it("keeps SEO-02a's original contract (product-schema.test.ts)", () => {
    expect(resolveLocalised({ en: "E", sw: "S" }, "sw")).toEqual({ text: "S", locale: "sw" });
    expect(resolveLocalised({ en: "E" }, "sw")).toEqual({ text: "E", locale: "en" });
    expect(resolveLocalised({ sw: "S" }, "en")).toBeNull();
    expect(resolveLocalised({}, "en")).toBeNull();
  });

  it("is the very function the SEO builder re-exports, not a copy", () => {
    expect(fromProductSchema).toBe(resolveLocalised);
  });
});
