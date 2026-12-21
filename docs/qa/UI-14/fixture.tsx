import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { LocaleProvider } from "../../../src/lib/i18n/client";
import { CatalogueForbidden, CatalogueRecovery, CatalogueLoading } from "../../../src/components/admin/CatalogueStates";
import { CatalogueWorkspace } from "../../../src/components/admin/CatalogueWorkspace";
import { ProductsBrowser } from "../../../src/components/admin/products/ProductsBrowser";
import type { AdminCatalogueProduct } from "../../../src/lib/catalogue/admin";
import "../../../src/app/globals.css";
import "../../../src/app/(admin)/admin/admin.css";
const query = new URLSearchParams(location.search);
const mode = query.get("mode") === "products" ? "products" : query.get("mode") === "media" ? "media" : "inventory";
const locale = query.get("locale") === "sw" ? "sw" : "en";
const initial = query.get("state") || "forbidden";
const product = { id:"fixture", sku:"FIXTURE-ONLY", name:"Isolated test product", brandName:"Fixture", packSize:"Test size", categoryName:"Fixture", price:2000, offerPrice:null, hidden:false, stock:4, reserved:1, available:3, lowStockThreshold:2, imageUrl:null } as AdminCatalogueProduct;
// Intercept the isolated fixture's page request only.
const fetchOriginal = window.fetch;
window.fetch = async (input, init) => {
  if (typeof input !== "string" || !input.startsWith("/admin/" + mode + "/records?")) return fetchOriginal(input, init);
  const size = initial === "empty" ? 0 : 1;
  const rows = size && !new URL(input,location.href).searchParams.has("q") ? [product] : [];
  return Response.json({ size, columns: {}, total: rows.length, rows, page: 1,
    brands: ["Fixture"], categories: ["Fixture"], context: rows.length, statuses: {} });
};
function Fixture() {
 const [state,setState] = useState(initial);
 const collapsed = query.get("collapsed") === "true";
 return <LocaleProvider locale={locale}><div className="admin-workspace" data-sidebar-collapsed={collapsed}>
  <aside className="admin-sidebar" aria-label="Isolated navigation fixture"><a href="/admin">Jojo Usafi</a><p>Isolated fixture</p></aside>
  <div className="admin-main-column"><header className="admin-desktop-header">UI-14 - isolated fixture - {mode} - {locale}</header>
  <main className="admin-content"><div className="admin-route-content">
  {state === "loading" || state === "slow" ? <CatalogueLoading/> : state === "error" ? <CatalogueRecovery reset={() => setState("loading")}/> :
  <div className="admin-page"><div className="admin-page-header"><h1>{mode === "products" ? "Products" : mode === "media" ? "Media library" : "Inventory"}</h1></div>
   {state === "forbidden" || state === "signed-out" ? <CatalogueForbidden signedOut={state === "signed-out"}/> :
   mode === "products" ? <ProductsBrowser locale={locale} showCosts={false}/> : <CatalogueWorkspace mode={mode} products={state === "empty" ? [] : [product]}/>}
  </div>}
  </div></main></div></div></LocaleProvider>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
