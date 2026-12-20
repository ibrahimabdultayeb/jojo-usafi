import { describe, expect, it } from "vitest";
import { pipelineShare, sellerShare, stockShare } from "./meterScale";

describe("meter denominators", () => {
  it("distinguishes zero orders in a group from no denominator", () => {
    expect(pipelineShare(0, 10)).toBe(0);
    expect(pipelineShare(0, 0)).toBeNull();
    expect(pipelineShare(1, 4)).toBe(.25);
    expect(pipelineShare(10, 3)).toBeNull();
    expect(pipelineShare(NaN, 5)).toBeNull();
  });
  it("uses the supplied share and never guesses the missing tail of a profit ranking", () => {
    const row = { units: 4, share_pct: 12.5, profit: 100 };
    expect(sellerShare(row, "units")).toBe(.125);
    expect(sellerShare(row, "revenue")).toBeNull();
    expect(sellerShare(row, "profit")).toBeNull();
    expect(sellerShare(row, "profit", true)).toBe(.125);
    expect(sellerShare({ ...row, profit: -5 }, "profit", true)).toBeNull();
    for (const share_pct of [null, NaN, -1, 101]) {
      expect(sellerShare({ ...row, share_pct }, "units")).toBeNull();
    }
  });
  it("keeps seven divisions, fractional cover and an explicit stockout", () => {
    expect(stockShare({ available: 3, days_of_cover: 6 })).toBe(6 / 7);
    expect(stockShare({ available: 3, days_of_cover: 3.5 })).toBe(.5);
    expect(stockShare({ available: 3, days_of_cover: 10 })).toBe(1);
    expect(stockShare({ available: 3, days_of_cover: null })).toBeNull();
    expect(stockShare({ available: 0, days_of_cover: null })).toBe(0);
  });
});
