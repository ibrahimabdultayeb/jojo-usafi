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

// WCAG contrast: the lighter colour over the darker one, whichever is the text.
function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function readable(text: string, surface: string) {
  expect(contrast(text, surface), text + " on " + surface).toBeGreaterThanOrEqual(4.5);
}

it.each(["page", "surface", "raised", "hover", "selected"])("keeps admin labels and data readable on %s", bg => {
  for (const text of ["ink", "secondary", "muted", "subtle", "green", "blue", "purple"]) readable(text, bg);
});

it("keeps status and action text readable", () => {
  for (const tone of ["good", "bad", "warn"]) readable(tone, tone + "-bg");
  for (const action of ["action", "action-hover"]) readable("white", action);
});

it("guards the Navy rail palette and primary UI contrast", () => {
  expect(palette.get("page")?.toLowerCase()).toBe("f3f6fa");
  expect(palette.get("surface")?.toLowerCase()).toBe("ffffff");
  expect(css).toContain("--admin-panel:var(--admin-surface)");
  expect(css).toMatch(/\.admin-root \{[^}]*color-scheme:light;/);
  expect(contrast("action", "surface")).toBeGreaterThanOrEqual(3);
  // Borders, switch outlines and focus rings need 3:1 against the cards they sit on.
  for (const ui of ["edge", "focus"]) expect(contrast(ui, "surface"), ui).toBeGreaterThanOrEqual(3);
});

it("keeps both layers of the admin Segment readable while the selection loads", () => {
  const styles = readFileSync("src/components/admin/kit/Segment.module.css", "utf8");
  // The shared storefront control has an opacity of 0.5 on its disabled wrapper.
  expect(styles).toMatch(/\.strip\[aria-busy=true\] :global\(\.rubber-segment\)\s*\{\s*opacity: 1;/);
  readable("muted", "surface");
  readable("muted", "raised");
  readable("selected-ink", "selected");
  readable("on-action", "action");
  expect(contrast("focus", "selected")).toBeGreaterThanOrEqual(3);
});

it("keeps the navy rail readable", () => {
  expect(contrast("rail-focus", "rail-panel")).toBeGreaterThanOrEqual(3);
  for (const text of ["rail-ink", "rail-text", "rail-muted", "rail-accent", "rail-brand"]) readable(text, "rail-panel");
  readable("rail-count-ink", "rail-count");
  readable("rail-ink", "rail-avatar");
  readable("tip-ink", "tip-bg");
});

it("defines the twelve chart tokens on the admin root", () => {
  for (const name of ["surface", "surface-2", "border", "text", "muted", "accent", "accent-soft", "compare", "grid", "positive", "negative", "warning"]) {
    expect(css, name).toMatch(new RegExp(`\\n  --${name}:#[\\da-f]{6};`, "i"));
  }
});
