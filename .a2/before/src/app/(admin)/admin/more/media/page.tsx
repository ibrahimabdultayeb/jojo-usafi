import { AdminPage } from "@/components/admin/AdminShell";
import { CatalogueWorkspace } from "@/components/admin/CatalogueWorkspace";
import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { CatalogueForbiddenError, getAdminCatalogue } from "@/lib/catalogue/admin";
export const metadata = { title: "Media Library" };
export default async function MediaPage() {
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title="Media library"><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  try {
    const { products } = await getAdminCatalogue();
    return <AdminPage title="Media library" subtitle="Review product photographs. Open a product to upload or replace its image."><CatalogueWorkspace products={products} mode="media"/></AdminPage>;
  } catch (error) {
    if (error instanceof CatalogueForbiddenError) return <AdminPage title="Media library"><CatalogueForbidden/></AdminPage>;
    throw error;
  }
}
