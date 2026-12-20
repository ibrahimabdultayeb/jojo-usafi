import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changeTone, spotPosition } from "./stat";

describe("kit StatTile", () => {
  it("colours a rise as good unless inverted; flat stays neutral", () => {
    expect(changeTone({ direction: "up" })).toBe("good");
    expect(changeTone({ direction: "down" })).toBe("bad");
    expect(changeTone({ direction: "up", invert: true })).toBe("bad");
    expect(changeTone({ direction: "down", invert: true })).toBe("good");
    expect(changeTone({ direction: "flat", invert: true })).toBe("flat");
  });

  it("places the edge light from one cached rectangle", () => {
    expect(spotPosition(150, 20, { left: 100, top: 0, width: 200, height: 100 })).toEqual({ x: "25.0%", y: "20.0%" });
    expect(spotPosition(5, 5, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: "50.0%", y: "0.0%" });
  });

  it("keeps the same four slots in every tile and lines them up with subgrid", () => {
    const tsx = readFileSync(new URL("./StatTile.tsx", import.meta.url), "utf8");
    for (const slot of ["kit-stat__head", "kit-stat__value", "kit-stat__meta", "kit-stat__foot"]) expect(tsx).toContain(`className="${slot}"`);
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain("grid-row: span 4; grid-template-rows: subgrid;");
  });

  it("turns the edge light off on touch and with reduced motion", () => {
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain("@media (hover: none), (pointer: coarse), (prefers-reduced-motion: reduce) { .kit-spot__edge { display: none; } }");
  });
});
