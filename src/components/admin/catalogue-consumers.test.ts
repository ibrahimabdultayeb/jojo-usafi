import React from "react";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
const catalogue = vi.fn();
function load(path: string, extra: Record<string, unknown>) {
  const code = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports: { default?: (props: { searchParams: Promise<object> }) => Promise<React.ReactElement> } = {};
  const modules: Record<string, unknown> = {
    "@/lib/catalogue/admin": { getAdminCatalogue: catalogue },
    ...extra,
  };
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency " + id);
    return modules[id];
  }, exports, React);
  return () => exports.default!({ searchParams: Promise.resolve({}) });
}
const products = load("src/app/(admin)/admin/products/page.tsx", {
  "@/components/admin/AdminShell": { AdminPage: "section" },
  "@/components/admin/products/ProductsBrowser": { ProductsBrowser: "article" },
});
const overview = load("src/app/(admin)/admin/page.tsx", {
  "@/lib/admin/orders": { getAdminSnapshot: async () => ({}), getRecentStockActivity: async () => [] },
  "@/lib/admin/authorize": { currentStaff: async () => ({ role: "owner" }) },
  "@/lib/admin/permissions": { can: () => true },
  "@/components/admin/AdminOverview": { AdminOverview: "section" },
});
beforeEach(() => vi.resetAllMocks());
for (const [name, page] of [["products", products], ["overview", overview]] as const) {
  it(name + " propagates suspicious empty reads without rendering a list or zero counts", async () => {
    catalogue.mockRejectedValue(new Error("Could not verify an empty catalogue"));
    await expect(page()).rejects.toThrow("Could not verify an empty catalogue");
  });
  it(name + " accepts a verified empty catalogue", async () => {
    catalogue.mockResolvedValue({ products: [], complete: true });
    expect(await page()).toBeTruthy();
  });
  it(name + " renders a normal catalogue", async () => {
    catalogue.mockResolvedValue({ products: [{ sku: "FIXTURE", lifecycle: "active", available: 2, lowStockThreshold: 3, missingImage: true }], complete: true });
    const result = await page();
    if (name === "overview") expect(result.props).toMatchObject({ lowStock: 1, outOfStock: 0, missingImages: 1 });
    else expect(result.props).toMatchObject({ children: { props: { products: [{ sku: "FIXTURE" }] } } });
  });
}
