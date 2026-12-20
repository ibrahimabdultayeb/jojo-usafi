import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, ADMIN_STAGGER_LIMIT, ADMIN_STAGGER_MS, staggerDelay } from "./tokens";

const css = readFileSync(join(process.cwd(), "src/app/(admin)/admin/admin-motion.css"), "utf8");
const root = css.slice(0, css.indexOf("@media"));
const token = (name: string) => root.match(new RegExp(`--admin-${name}:\\s*([^;]+);`))?.[1]?.trim();

describe("admin motion tokens", () => {
  it("CSS durations match the TypeScript mirror", () => {
    for (const [key, ms] of Object.entries(ADMIN_DURATION_MS)) expect(token(`dur-${key}`)).toBe(`${ms}ms`);
    expect(token("shift")).toBe(`${ADMIN_SHIFT_PX}px`);
    expect(token("stagger")).toBe(`${ADMIN_STAGGER_MS}ms`);
  });

  it("CSS easings match the TypeScript mirror", () => {
    const norm = (v?: string) => v?.replace(/\s+/g, "").replace(/(^|[(,])\./g, "$10.");
    expect(norm(token("ease-out"))).toBe(`cubic-bezier(${ADMIN_EASE.out.join(",")})`);
    expect(norm(token("ease-in"))).toBe(`cubic-bezier(${ADMIN_EASE.in.join(",")})`);
    expect(norm(token("ease-inout"))).toBe(`cubic-bezier(${ADMIN_EASE.inOut.join(",")})`);
  });

  it("reduced motion removes travel and stagger", () => {
    const reduced = css.slice(css.indexOf("@media"));
    expect(reduced).toMatch(/--admin-shift:\s*0px/);
    expect(reduced).toMatch(/--admin-stagger:\s*0ms/);
  });

  it("stagger is capped so long lists never wait", () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(3)).toBe(3 * ADMIN_STAGGER_MS);
    expect(staggerDelay(500)).toBe(ADMIN_STAGGER_LIMIT * ADMIN_STAGGER_MS);
    expect(staggerDelay(5, true)).toBe(0);
  });
});
