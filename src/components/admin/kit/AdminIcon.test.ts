import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { AdminIcon, adminGlyphs, type AdminIconName } from "./AdminIcon";

it("gives each meaning a distinct drawing and inherits the surrounding colour", () => {
  const names = Object.keys(adminGlyphs) as AdminIconName[];
  const drawings = names.map(name => {
    const svg = renderToStaticMarkup(createElement(AdminIcon, { name }));
    expect(svg).toContain('width="20" height="20"');
    expect(svg).toContain('stroke-width="1.8"');
    expect(svg).toContain('stroke="currentColor"');
    expect(svg).not.toMatch(/(?:color|fill|stroke)="(?!currentColor"|none")/);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('focusable="false"');
    expect(svg).not.toContain("aria-label");
    return svg;
  });
  expect(new Set(drawings).size).toBe(names.length);
});

it("names standalone images without adding a second keyboard stop", () => {
  for (const size of [16, 20, 24] as const) {
    const svg = renderToStaticMarkup(createElement(AdminIcon, { name: "orders", size, label: "Maagizo" }));
    expect(svg).toContain(`width="${size}" height="${size}"`);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Maagizo"');
    expect(svg).toContain('focusable="false"');
    expect(svg).not.toContain("aria-hidden");
  }
});
