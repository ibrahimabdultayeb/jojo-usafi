import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { arcFor, TONE_GLYPH } from "./status";

describe("kit StatusMark / StatusChip", () => {
  it("gives every tone a default glyph", () => {
    expect(TONE_GLYPH).toEqual({ neutral: "idle", info: "arc", warning: "ring", danger: "error", success: "tick" });
  });

  it("draws a known share of the arc and holds still; an unknown share spins", () => {
    expect(arcFor("arc", 0.4)).toEqual({ arc: 0.4, spin: false });
    expect(arcFor("arc", 7)).toEqual({ arc: 1, spin: false });
    expect(arcFor("arc")).toEqual({ arc: 0.68, spin: true });
    expect(arcFor("tick", 0.4)).toEqual({ arc: 1, spin: false });
  });

  it("keeps the glyph decorative so the chip's text carries the meaning", () => {
    const tsx = readFileSync(new URL("./StatusMark.tsx", import.meta.url), "utf8");
    expect(tsx).toContain('aria-hidden="true" focusable="false"');
    expect(tsx).not.toMatch(/role="(status|img)"/);
  });

  it("only spins and pops when motion is allowed", () => {
    // Normalise Windows line endings (core.autocrlf checkouts) before matching.
    const css = readFileSync(new URL("./kit.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const safe = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference) {\n  .kit-mark"));
    expect(safe).toContain('.kit-mark[data-state="arc"][data-spin] { animation: kit-spin');
    expect(safe).not.toMatch(/\.kit-mark__ring\s*\{\s*animation: kit-spin/);
    expect(safe).toContain("kit-spin 1.1s linear infinite");
    expect(safe).toContain("kit-settle 350ms ease-out");
  });
});
