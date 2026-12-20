import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORY_ORDER, orderCategories } from "./category-order";
const key = (s: string) => s;
describe("shared category order", () => {
  it("uses the agreed order including Kitchen without mutating input", () => {
    const input = Object.freeze([...DEFAULT_CATEGORY_ORDER].reverse());
    expect(orderCategories(input, key)).toEqual(DEFAULT_CATEGORY_ORDER);
    expect(input[0]).toBe("vehicle-care");
  });
  it("honours Owner order, placing Kitchen explicitly and appending omissions", () => {
    expect(orderCategories(DEFAULT_CATEGORY_ORDER, key, ["personal-care", "kitchen"]))
      .toEqual(["personal-care", "kitchen", "laundry-care", "washroom-and-surface-care", "housekeeping", "vehicle-care"]);
  });
  it("keeps the same relative order for different public subsets", () => {
    const owner = ["vehicle-care", "kitchen", "housekeeping"];
    const full = orderCategories(DEFAULT_CATEGORY_ORDER, key, owner);
    const tiles = DEFAULT_CATEGORY_ORDER.filter(s => s !== "vehicle-care");
    expect(orderCategories(tiles, key, owner)).toEqual(full.filter(s => s !== "vehicle-care"));
    expect(orderCategories(["laundry-care", "vehicle-care"], key)).toEqual(["laundry-care", "vehicle-care"]);
    expect(orderCategories([], key, owner)).toEqual([]);
  });
  it("ignores duplicate and unavailable preferences and preserves unknown order", () => {
    expect(orderCategories(["new-b", "kitchen", "new-a", "laundry-care"], key,
      ["absent", "kitchen", "kitchen"])).toEqual(["kitchen", "laundry-care", "new-b", "new-a"]);
    expect(orderCategories(["new-b", "new-a"], key, ["new-a"])).toEqual(["new-a", "new-b"]);
  });
  it("works with keyed entries and treats prototype-like slugs normally", () => {
    const items = [{slug:"constructor"}, {slug:"kitchen"}, {slug:"laundry-care"}];
    expect(orderCategories(items, item => item.slug).map(item => item.slug))
      .toEqual(["laundry-care", "kitchen", "constructor"]);
  });
});
