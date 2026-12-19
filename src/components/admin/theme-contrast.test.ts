import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/app/(admin)/admin/admin.css", "utf8");
const palette = new Map([...css.matchAll(/--admin-([\w-]+):\s*#([\da-f]{6})\s*;/gi)]
  .map(match => [match[1], match[2]]));

function luminance(name: string) {
  const hex = name === "white" ? "ffffff" : palette.get(name);
  if (!hex) throw Error("Unknown solid colour " + name);
  const linear = [0, 2, 4].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function readable(text: string, surface: string) {
  const ratio = (luminance(text) + 0.05) / (luminance(surface) + 0.05);
  expect(ratio, text + " on " + surface).toBeGreaterThanOrEqual(4.5);
}

it.each(["page", "surface", "raised", "hover", "selected"])("keeps admin labels and data readable on %s", bg => {
  for (const text of ["ink", "secondary", "muted", "subtle", "green", "blue", "purple"]) readable(text, bg);
});

it("keeps status and action text readable", () => {
  for (const tone of ["good", "bad", "warn"]) readable(tone, tone + "-bg");
  for (const action of ["action", "action-hover"]) readable("white", action);
});

it("guards the charcoal palette and primary UI contrast", () => {
  expect(palette.get("page")).toBe("0b0c0e");
  expect(palette.get("surface")).toBe("121417");
  expect(css).toContain("--admin-panel:var(--admin-surface)");
  expect((luminance("action") + 0.05) / (luminance("surface") + 0.05)).toBeGreaterThanOrEqual(3);
});
