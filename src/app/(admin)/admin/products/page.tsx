import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { getDictionary } from "@/lib/i18n";
import { adminLocale } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { AdminPage } from "@/components/admin/AdminShell";
import { ProductsBrowser } from "@/components/admin/products/ProductsBrowser";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.products.title };
}

export default async function AdminProductsPage() {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.products;
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title={t.title}><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  return (
    <div className="admin-page" data-admin-width="wide">
      <ProductsBrowser showCosts={can(access.staff.role, "products.editPricing")} locale={locale} />
    </div>
  );
}
