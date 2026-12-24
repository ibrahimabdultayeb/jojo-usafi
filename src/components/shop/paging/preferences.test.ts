import { describe, expect, it } from "vitest";
import { fitPageSize, pageKeepingFirst, pageSizes } from "@/lib/catalogue/shop-address";
import { choices, shopPreferences } from "./preferences";

describe("Shop first render", () => {
  const read = (width: string | null, cookies: Record<string, string> = {}, per: string | null = null) =>
    shopPreferences(width, name => cookies[name], per);

  it("prioritises exactly the first visible row, including saved layouts", () => {
    for (const [width, expected] of [[320, 2], [360, 2], [599, 2], [600, 4], [1023, 4], [1024, 5]]) {
      expect(read(String(width), { jojo_shop_rows: "345" }).firstRow).toBe(expected);
    }
    expect(read(null, { jojo_shop_wide: "1" }).firstRow).toBe(4);
    expect(read(null).firstRow).toBe(2);
  });

  it("falls back to two on the first render for old three-across phones only", () => {
    expect(choices.phone).toEqual([1, 2]);
    for (const width of [null, "320", "390", "599"]) {
      expect(read(width, { jojo_shop_rows: "345" })).toMatchObject({
        rows: { phone: 2, tablet: 4, laptop: 5 }, firstRow: 2, perPage: 12,
      });
      expect(read(width, { jojo_shop_rows: "145" }).firstRow).toBe(1);
    }
    expect(read("844", { jojo_shop_rows: "333" }).rows).toEqual({ phone: 2, tablet: 3, laptop: 3 });
  });

  it("uses the viewport hint ahead of a stale session cookie", () => {
    expect(read("1023", { jojo_shop_wide: "1" }).perPage).toBe(12);
    expect(read("1024", { jojo_shop_wide: "0" }).perPage).toBe(24);
    expect(read(null, { jojo_shop_wide: "1" }).perPage).toBe(24);
    expect(read(null)).toMatchObject({ automatic: true, perPage: 12, rows: { phone: 2, tablet: 3, laptop: 4 } });
  });

  it("selects whole rows before rendering and adapts five-column links on phones", () => {
    expect(read("1440", { jojo_shop_rows: "235" }).perPage).toBe(25);
    expect(read("1440", { jojo_shop_rows: "235", jojo_shop_per: "48" }).perPage).toBe(50);
    expect(read("1440", {}, "10")).toMatchObject({ perPage: 10, rows: { laptop: 5 } });
    expect(read("820", { jojo_shop_rows: "235" }, "25").perPage).toBe(24);
    expect(read("320", {}, "50").perPage).toBe(48);
  });

  it("preserves size tier and includes the first item after a change in either direction", () => {
    for (const perPage of [12, 24, 48, 10, 25, 50] as const) {
      for (const columns of [1, 2, 3, 4, 5]) {
        const per = fitPageSize(perPage, columns === 5);
        expect(per % columns).toBe(0);
        expect(pageSizes(per).findIndex(n => n === per)).toBe(pageSizes(perPage).findIndex(n => n === perPage));
        const target = pageKeepingFirst({ page: 6, perPage }, per);
        expect((target - 1) * per).toBeLessThanOrEqual(5 * perPage);
        expect(target * per).toBeGreaterThan(5 * perPage);
      }
    }
  });

  it("applies link, remembered choice, then device size and validates each density", () => {
    const cookies = { jojo_shop_per: "48", jojo_shop_rows: "193" };
    expect(read("390", cookies, "12")).toMatchObject({ perPage: 12, remembered: 48, automatic: false });
    expect(read("1440", cookies, "26")).toMatchObject({ perPage: 48, rows: { phone: 1, tablet: 3, laptop: 3 } });
    expect(read("1440", { jojo_shop_per: "999" }).perPage).toBe(24);
  });
});
