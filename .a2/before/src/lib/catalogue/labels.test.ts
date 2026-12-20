import { describe, expect, it } from "vitest";
import { BADGE_LABELS, badgeLabel } from "./labels";

/**
 * Presentation labels follow the page's language (audit C2).
 * The data layer stores the English wording; the page chooses.
 */

describe("product badge labels", () => {
  it("shows English on the English site", () => {
    expect(badgeLabel({ label: "Best Seller" }, "en")).toBe("Best Seller");
    expect(badgeLabel({ label: "Featured" }, "en")).toBe("Featured");
  });

  it("shows Kiswahili on the Kiswahili site", () => {
    expect(badgeLabel({ label: "Best Seller" }, "sw")).toBe(BADGE_LABELS.sw.bestSeller);
    expect(badgeLabel({ label: "Featured" }, "sw")).toBe(BADGE_LABELS.sw.featured);
    expect(BADGE_LABELS.sw.bestSeller).not.toBe(BADGE_LABELS.en.bestSeller);
    expect(BADGE_LABELS.sw.featured).not.toBe(BADGE_LABELS.en.featured);
  });

  it("shows an unknown label as given rather than guessing a translation", () => {
    expect(badgeLabel({ label: "New" }, "sw")).toBe("New");
  });

  it("keeps the English identifiers the catalogue has always stored", () => {
    // queries.ts stores these; the offline catalogue build writes "Best Seller" too.
    expect(BADGE_LABELS.en).toEqual({ bestSeller: "Best Seller", featured: "Featured" });
  });
});
