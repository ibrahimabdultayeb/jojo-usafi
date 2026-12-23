import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getDictionary } from "@/lib/i18n";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { can } from "@/lib/admin/permissions";
const costs = vi.fn();
const authorize = vi.fn();
const catalogue = vi.fn();
class Forbidden extends Error {}
function loadRoute(route: string) {
  // Compile the actual route without changing the application's JSX-preserving config.
  const source = readFileSync("src/app/(admin)/admin/" + route + "/page.tsx", "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports: { default?: (props?: { params: Promise<{ sku: string }>; searchParams: Promise<object> }) => Promise<React.ReactElement<{ children: React.ReactElement<{ products?: unknown }> }>> } = {};
  const modules: Record<string, unknown> = {
    "@/lib/admin/permissions": { can },
    "@/lib/admin/cost-data": { costCatalogue: costs, costHistory: costs },
    "@/lib/i18n": { getDictionary },
    "next/navigation": {},
    "@/components/ui/LoadingLink": { default: "a" },
    "@/components/admin/products/ProductsBrowser": { ProductsBrowser: "div" },
    "@/components/admin/products/ProductPhoto": { ProductPhoto: "div" },
    "@/components/admin/products/ProductEditor": { ProductEditor: "div" },
    "@/components/admin/products/CostEditor": { CostEditor: "div" },
    "@/lib/admin/authorize": { authorize },
    "@/lib/catalogue/admin": { getAdminCatalogue: catalogue, CatalogueForbiddenError: Forbidden },
    "@/components/admin/AdminShell": { AdminPage: "section" },
    "@/components/admin/CatalogueWorkspace": { CatalogueWorkspace: "div" },
    "@/components/admin/CatalogueStates": { CatalogueForbidden: "aside" },
    // ADMIN-I18N: routes read the admin's language; English here, as before.
    "@/lib/admin/locale": { adminLocale: async () => "en", adminCopy: async () => getDictionary("en") },
  };
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected route dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports.default!;
}
beforeEach(() => vi.clearAllMocks());
for (const route of ["products", "inventory", "products/[sku]"]) {
  const page = loadRoute(route);
  for (const role of ["owner", "manager", "order_staff"] as const) {
    it(route + " checks products.view before reading data for " + role, async () => {
      authorize.mockResolvedValue({ ok: can(role, "products.view"), staff: { role }, reason: "forbidden" });
      catalogue.mockResolvedValue({ products: [{ id: "hidden", sku: "TEST" }], complete: true });
      costs.mockResolvedValue(null);
      const view = await page({ params: Promise.resolve({ sku: "TEST" }), searchParams: Promise.resolve({}) });
      expect(authorize).toHaveBeenCalledWith("products.view");
      const denied = role === "order_staff";
      expect(view.props.children.type === "aside").toBe(denied);
      expect(catalogue).toHaveBeenCalledTimes(denied || route !== "products/[sku]" ? 0 : 1);
      expect(costs).toHaveBeenCalledTimes(denied || route !== "products/[sku]" ? 0 : 1);
    });
  }
}
for (const route of ["more/media"]) {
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

const reviewedCopy = {
  "en": {
    "signedOutTitle": "You’re signed out",
    "signedOutBody": "Sign in again to view the catalogue.",
    "forbiddenTitle": "You don’t have access to the catalogue",
    "forbiddenBody": "Your account can’t view the catalogue. Ask the Owner for access.",
    "errorTitle": "We couldn’t load the catalogue",
    "errorBody": "We couldn’t confirm your access or load the latest catalogue, so no stock figures are shown. Try again. If it keeps failing, tell the Owner.",
    "inventoryEmpty": "No products yet",
    "emptyBody": "Products appear here once they’re added to the catalogue. If you expected to see products, tell the Owner.",
    "filteredBody": "Try a different search or filter. All your products are still here.",
    "filteredTitle": "No products match"
  },
  "sw": {
    "signedOutTitle": "Hujaingia kwenye akaunti",
    "signedOutBody": "Ingia tena ili kuona katalogi.",
    "forbiddenBody": "Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki.",
    "errorBody": "Hatukuweza kuthibitisha ruhusa yako au kupakia katalogi ya sasa, kwa hiyo hatuonyeshi idadi ya bidhaa zilizopo. Jaribu tena. Tatizo likiendelea, mjulishe Mmiliki.",
    "inventoryEmpty": "Bado hakuna bidhaa",
    "emptyBody": "Bidhaa huonekana hapa zikishaongezwa kwenye katalogi. Kama ulitarajia kuona bidhaa, mjulishe Mmiliki.",
    "filteredBody": "Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo.",
    "filteredTitle": "Hakuna bidhaa zinazolingana",
    "forbiddenTitle": "Huna ruhusa ya kuona katalogi",
    "errorTitle": "Hatukuweza kupakia katalogi"
  }
} as const;
for (const locale of ["en", "sw"] as const) {
  const copy = reviewedCopy[locale];
  const modules: Record<string, unknown> = {
    react: React,
    "next/navigation": { useRouter: () => ({ refresh: () => {} }) },
    "@/components/admin/AdminLocale": { useAdminLocaleValue: () => ({ t: getDictionary(locale) }) },
    "@/components/ui/LoadingLink": { default: "a" },
    "./AdminState": {
      AdminState: ({ title, body, action }: { title: string; body: string; action: React.ReactNode }) =>
        React.createElement("section", null, React.createElement("h2", null, title), React.createElement("p", null, body), action),
      AdminLoadingState: () => null,
    },
    "./ui": { Button: ({ children }: { children: React.ReactNode }) => React.createElement("button", null, children) },
  };
  const source = readFileSync("src/components/admin/CatalogueStates.tsx", "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText;
  const states: Record<string, React.ComponentType<Record<string, unknown>>> = {};
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected state dependency: " + id);
    return modules[id];
  }, states, React);
  const render = (name: string, props = {}) => renderToStaticMarkup(React.createElement(states[name], props));
  it(locale + " gives signed-out users their own title, body and sign-in action", () => {
    const html = render("CatalogueForbidden", { signedOut: true });
    expect(html).toContain(copy.signedOutTitle);
    expect(html).toContain(copy.signedOutBody);
    expect(html).not.toContain(copy.forbiddenTitle);
    expect(html).not.toContain(copy.forbiddenBody);
    expect(html).toContain('href="/admin/sign-in"');
    expect(html).toContain(getDictionary(locale).adminCatalogue.signIn);
  });
  it(locale + " renders reviewed forbidden copy", () => {
    const html = render("CatalogueForbidden");
    expect(html).toContain(copy.forbiddenTitle);
    expect(html).toContain(copy.forbiddenBody);
    expect(html).not.toContain(copy.signedOutTitle);
  });
  for (const mode of ["inventory", "media", "products"]) it(locale + " returns empty " + mode + " to catalogue", () => {
    const html = render("CatalogueEmpty", { mode, filtered: false, clear: () => {} });
    expect(html).toContain(mode !== "media" ? copy.inventoryEmpty : getDictionary(locale).adminCatalogue.mediaEmpty);
    expect(html).toContain(copy.emptyBody);
    expect(html).toContain('href="' + (mode === "products" ? "/admin/more/catalogue-sync" : "/admin/products") + '"');
    expect(html).toContain(getDictionary(locale).adminCatalogue.viewCatalogue);
  });
  it(locale + " renders reviewed filtered copy", () => {
    const html = render("CatalogueEmpty", { mode: "inventory", filtered: true, clear: () => {} });
    expect(html).toContain(copy.filteredTitle);
    expect(html).toContain(copy.filteredBody);
  });
  it(locale + " renders reviewed error copy", () => {
    const html = render("CatalogueRecovery", { reset: () => {} });
    expect(html).toContain(copy.errorTitle);
    expect(html).toContain(copy.errorBody);
  });
}
