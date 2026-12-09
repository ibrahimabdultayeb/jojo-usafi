import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
for (const route of ["inventory", "more/media"]) {
  it(route + " does not render a blank denied page", () => {
    const source = readFileSync("src/app/(admin)/admin/" + route + "/page.tsx", "utf8");
    expect(source).not.toContain(">{null}</AdminPage>");
    expect(source).toContain("CatalogueForbidden");
  });
}
