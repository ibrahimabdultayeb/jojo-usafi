import { describe, expect, it } from "vitest";
import { shopPreferences } from "./preferences";

describe("Shop first render", () => {
  const read = (width: string | null, cookies: Record<string, string> = {}, per: string | null = null) =>
    shopPreferences(width, name => cookies[name], per);

  it("uses the viewport hint ahead of a stale session cookie", () => {
    expect(read("1023", { jojo_shop_wide: "1" }).perPage).toBe(12);
    expect(read("1024", { jojo_shop_wide: "0" }).perPage).toBe(24);
    expect(read(null, { jojo_shop_wide: "1" }).perPage).toBe(24);
    expect(read(null)).toMatchObject({ automatic: true, perPage: 12, rows: { phone: 2, tablet: 3, laptop: 4 } });
  });

  it("applies link, remembered choice, then device size and validates each density", () => {
    const cookies = { jojo_shop_per: "48", jojo_shop_rows: "193" };
    expect(read("390", cookies, "12")).toMatchObject({ perPage: 12, remembered: 48, automatic: false });
    expect(read("1440", cookies, "25")).toMatchObject({ perPage: 48, rows: { phone: 1, tablet: 3, laptop: 3 } });
    expect(read("1440", { jojo_shop_per: "999" }).perPage).toBe(24);
  });
});
