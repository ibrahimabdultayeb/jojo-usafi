import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { adminTitle } from "./page-title";

const root = "src/app/(admin)/admin";
const pages = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter(file => file.endsWith("page.tsx") && !file.includes("[...missing]"));
const lowerInitial = /(?:^|[\s/-])\p{Ll}/u;

it.each(pages)("checks title keys and metadata in %s", file => {
  const source = readFileSync(join(root, file), "utf8");
  const metadata = source.match(/export const metadata[^\n]*title:\s*"([^"]+)"/);
  if (metadata) expect(metadata[1]).not.toMatch(lowerInitial);
  else expect(source).toContain("generateMetadata");
  for (const [, title] of source.matchAll(/<(?:AdminPage|AuthPanel|Panel)\s+title="([^"]+)"/g)) {
    expect(adminTitle(title)).not.toMatch(lowerInitial);
  }
});

it("keeps every navigation title ready for the current breadcrumb", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  const labels = [...shell.matchAll(/href: "\/admin[^"]*", label: "([^"]+)"/g)];
  expect(labels.length).toBeGreaterThan(12);
  for (const [, label] of labels) expect(label).not.toMatch(lowerInitial);
});

it.each(["en", "sw"] as const)("capitalises all localised page titles in %s", locale => {
  const t = getDictionary(locale);
  const { morning, afternoon, evening } = t.adminOverview;
  for (const value of [morning, afternoon, evening, t.adminCosts.bulk, t.journey.title, t.recovery.adminMissingTitle, t.meta.notFoundTitle]) {
    expect(adminTitle(value)).not.toMatch(lowerInitial);
  }
  expect(adminTitle(morning)).toBe(locale === "sw" ? "Habari Za Asubuhi" : "Good Morning");
  expect(adminTitle("team & permissions / SKU")).toBe("Team & Permissions / SKU");
});
