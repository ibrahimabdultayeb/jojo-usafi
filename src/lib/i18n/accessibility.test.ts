import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getDictionary } from "./index";

const literals = "Main|Mobile|Breadcrumb|Loading…";
const forbidden = /aria-label\s*=\s*(?:["'](?:Main|Mobile|Breadcrumb|Loading…)["']|\{\s*["'](?:Main|Mobile|Breadcrumb|Loading…)["']\s*\})|<[^>]*\bsr-only\b[^>]*>[^<]*(?:Main|Mobile|Breadcrumb|Loading…)[^<]*</u;

describe("storefront accessible copy (UI-11 / K-5)", () => {
  it("grep finds no hard-coded accessible labels outside admin", () => {
    // git grep checks working-tree content, not just the committed version.
    const result = spawnSync("git", [
      "grep", "-l", "-I", "-E", literals, "--", "src",
      ":(exclude,glob)src/**/admin/**",
      ":(exclude,glob)src/**/*.test.*",
    ], { encoding: "utf8" });
    expect(result.error).toBeUndefined();
    expect([0, 1]).toContain(result.status);
    const files = result.stdout.trim().split(/\r?\n/).filter(Boolean);
    const violations = files.filter((file) => forbidden.test(readFileSync(file, "utf8")));
    expect(violations).toEqual([]);
  });

  it.each(["Main", "Mobile", "Breadcrumb", "Loading…"])("guard detects %s in direct and expression labels", (value) => {
    expect(forbidden.test('aria-label="' + value + '"')).toBe(true);
    expect(forbidden.test("aria-label={\n'" + value + "'\n}")).toBe(true);
    expect(forbidden.test('<span className="sr-only">\n' + value + "\n</span>")).toBe(true);
  });

  it.each([
    ["en", "Page scroll position", "Main navigation", "Breadcrumb", "Loading…"],
    ["sw", "Nafasi kwenye ukurasa", "Menyu kuu", "Mahali ulipo", "Inapakia…"],
  ] as const)("provides agreed accessible copy in %s", (locale, pageScroll, mainNav, breadcrumb, loading) => {
    const t = getDictionary(locale);
    expect(t.a11y).toEqual({ mainNav, breadcrumb, pageScroll });
    expect(t.common.loading).toBe(loading);
  });
});
