import React from "react";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
const authorize = vi.fn();
const catalogue = vi.fn();
class Forbidden extends Error {}
function loadRoute(route: string) {
  // Compile the actual route without changing the application's JSX-preserving config.
  const source = readFileSync("src/app/(admin)/admin/" + route + "/page.tsx", "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports: { default?: () => Promise<React.ReactElement<{ children: React.ReactElement<{ products?: unknown }> }>> } = {};
  const modules: Record<string, unknown> = {
    "@/lib/admin/authorize": { authorize },
    "@/lib/catalogue/admin": { getAdminCatalogue: catalogue, CatalogueForbiddenError: Forbidden },
    "@/components/admin/AdminShell": { AdminPage: "section" },
    "@/components/admin/CatalogueWorkspace": { CatalogueWorkspace: "div" },
    "@/components/admin/CatalogueStates": { CatalogueForbidden: "aside" },
  };
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected route dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports.default!;
}
beforeEach(() => vi.clearAllMocks());
for (const route of ["inventory", "more/media"]) {
  const page = loadRoute(route);
  it(route + " renders forbidden without reading products", async () => {
    authorize.mockResolvedValue({ ok: false, reason: "forbidden" });
    expect((await page()).props.children.type).toBe("aside");
    expect(catalogue).not.toHaveBeenCalled();
  });
  it(route + " distinguishes non-staff catalogue access", async () => {
    authorize.mockResolvedValue({ ok: true });
    catalogue.mockRejectedValue(new Forbidden());
    expect((await page()).props.children.type).toBe("aside");
  });
  it(route + " propagates outages to recovery boundary", async () => {
    authorize.mockResolvedValue({ ok: true });
    catalogue.mockRejectedValue(new Error("fixture outage"));
    await expect(page()).rejects.toThrow("fixture outage");
  });
  it(route + " renders a successful empty workspace", async () => {
    authorize.mockResolvedValue({ ok: true });
    catalogue.mockResolvedValue({ products: [] });
    expect((await page()).props.children.props.products).toEqual([]);
  });
}
