import { AdminPage } from "@/components/admin/AdminShell";
import { CatalogueWorkspace } from "@/components/admin/CatalogueWorkspace";
import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { CatalogueForbiddenError, getAdminCatalogue } from "@/lib/catalogue/admin";
export const metadata = { title: "Inventory" };
export default async function InventoryPage() {
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title="Inventory"><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  try {
    const { products } = await getAdminCatalogue();
    return <AdminPage title="Inventory" subtitle="Available stock is on hand minus the quantities reserved for orders."><CatalogueWorkspace products={products} mode="inventory"/></AdminPage>;
  } catch (error) {
    if (error instanceof CatalogueForbiddenError) return <AdminPage title="Inventory"><CatalogueForbidden/></AdminPage>;
    throw error;
  }
}
