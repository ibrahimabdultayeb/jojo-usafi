import { AdminPage } from "@/components/admin/AdminShell";
import { CatalogueWorkspace } from "@/components/admin/CatalogueWorkspace";
import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";
import { CatalogueForbiddenError, getAdminCatalogue } from "@/lib/catalogue/admin";
export async function generateMetadata() {
  return { title: (await adminCopy()).admin.catalogue.mediaMetaTitle };
}
export default async function MediaPage() {
  const t = (await adminCopy()).admin.catalogue;
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title={t.mediaTitle}><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  try {
    const { products } = await getAdminCatalogue();
    return <AdminPage title={t.mediaTitle} subtitle={t.mediaSubtitle}><CatalogueWorkspace products={products} mode="media"/></AdminPage>;
  } catch (error) {
    if (error instanceof CatalogueForbiddenError) return <AdminPage title={t.mediaTitle}><CatalogueForbidden/></AdminPage>;
    throw error;
  }
}
