import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { changeTone, createSpotlight } from "./stat";

describe("kit StatTile", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("colours a rise as good unless inverted; flat stays neutral", () => {
    expect(changeTone({ direction: "up" })).toBe("good");
    expect(changeTone({ direction: "down" })).toBe("bad");
    expect(changeTone({ direction: "up", invert: true })).toBe("bad");
    expect(changeTone({ direction: "down", invert: true })).toBe("good");
    expect(changeTone({ direction: "flat", invert: true })).toBe("flat");
  });

  it("coalesces pointer events to the last viewport point and cancels an unfinished frame", () => {
    const request = vi.fn<(fn: FrameRequestCallback) => number>().mockReturnValueOnce(0).mockReturnValueOnce(1);
    const cancel = vi.fn(), paint = vi.fn();
    vi.stubGlobal("requestAnimationFrame", request);
    vi.stubGlobal("cancelAnimationFrame", cancel);
    const light = createSpotlight(paint);
    for (let i = 0; i < 80; i++) light.move(i, 20);
    expect(request).toHaveBeenCalledTimes(1);
    expect(paint).not.toHaveBeenCalled();
    request.mock.calls[0][0](16);
    expect(paint).toHaveBeenCalledExactlyOnceWith("79px 20px");
    light.move(80, 21);
    light.cancel();
    light.cancel();
    expect(cancel).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("puts the full-size disclosure after the summary and closes it on focus exit", () => {
    const tile = readFileSync(new URL("./StatTile.tsx", import.meta.url), "utf8");
    expect(tile.indexOf("<Hint label")).toBeGreaterThan(tile.indexOf("kit-stat__foot"));
    expect(tile).toContain("onBlur=");
    expect(tile).not.toContain("getBoundingClientRect");
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.kit-hint__button \{[^}]*width: var\(--kit-target\); height: var\(--kit-target\)/);
  });

  it("keeps the same four slots in every tile and lines them up with subgrid", () => {
    const tsx = readFileSync(new URL("./StatTile.tsx", import.meta.url), "utf8");
    for (const slot of ["kit-stat__head", "kit-stat__value", "kit-stat__meta", "kit-stat__foot"]) expect(tsx).toContain(`className="${slot}"`);
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain("grid-row: span 4; grid-template-rows: subgrid;");
    expect(css).not.toMatch(/\.kit-stat\s*\{[^}]*container-type/);
    expect(css).toContain(".kit-stat__value { container-type: inline-size; }");
  });

  it("turns the edge light off on touch and with reduced motion", () => {
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8");
    expect(css).toContain("@media (hover: none), (pointer: coarse), (prefers-reduced-motion: reduce) { .kit-spot__edge { display: none; } }");
  });
});
