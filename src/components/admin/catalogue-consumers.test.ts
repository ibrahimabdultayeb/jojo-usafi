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
const zones = vi.fn();
const sync = vi.fn();
const snapshot = vi.fn();
const staff = vi.fn();
const overview = load("src/app/(admin)/admin/page.tsx", {
  "next/navigation": { redirect: () => { throw Error("Sign in"); } },
  "@/lib/admin/orders": {
    getAdminSnapshot: snapshot, getRecentStockActivity: async () => [], getRecentActivity: async () => [],
    getAdminZones: zones, readTile: async (read: () => Promise<unknown>) => read().catch(() => null),
  },
  "@/lib/sheets/status": { getSyncOverview: sync },
  "@/lib/admin/authorize": { currentStaff: staff },
  "@/lib/admin/permissions": { can: (role: string, capability: string) => role === "owner" || capability === "orders.view" },
  "@/components/admin/AdminOverview": { AdminOverview: "section" },
});
beforeEach(() => {
  vi.resetAllMocks();
  staff.mockResolvedValue({ role: "owner" });
  zones.mockResolvedValue([]);
  sync.mockResolvedValue({});
  snapshot.mockResolvedValue({ todayOrders: 2 });
});
it("isolates a suspicious catalogue read without inventing stock counts", async () => {
  catalogue.mockRejectedValue(new Error("Could not verify an empty catalogue"));
  await expect(products()).rejects.toThrow("Could not verify an empty catalogue");
  expect((await overview()).props).toMatchObject({ stock: null, zones: [], snapshot: { todayOrders: 2 } });
});
it("accepts verified empty stock even when sync is unavailable", async () => {
  catalogue.mockResolvedValue({ products: [], complete: true });
  sync.mockRejectedValue(new Error("Unavailable"));
  expect(await products()).toBeTruthy();
  expect((await overview()).props).toMatchObject({ stock: { available: 0, low: 0, out: 0 }, sync: null });
});
it("excludes archived products and separates low from unavailable stock", async () => {
  const item = { sku: "FIXTURE", lifecycle: "active", available: 2, lowStockThreshold: 3 };
  catalogue.mockResolvedValue({ products: [item, { ...item, available: 0 }, { ...item, available: 5 },
    { ...item, lifecycle: "archived" }], complete: true });
  expect((await overview()).props).toMatchObject({ stock: { available: 1, low: 1, out: 1 } });
});
it("keeps the catalogue available when the snapshot fails", async () => {
  catalogue.mockResolvedValue({ products: [], complete: true });
  snapshot.mockRejectedValue(new Error("Unavailable"));
  expect((await overview()).props).toMatchObject({
    stock: { available: 0 }, snapshot: { counts: null, sales: null, recent: null, todayOrders: null },
  });
});
it("does not request restricted tiles for order staff", async () => {
  staff.mockResolvedValue({ role: "order_staff" });
  await overview();
  expect(snapshot).toHaveBeenCalledWith(false);
  for (const read of [catalogue, zones, sync]) expect(read).not.toHaveBeenCalled();
});
