import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { getDictionary } from "@/lib/i18n";
import { adminLocale } from "@/lib/admin/locale";
import { costCatalogue } from "@/lib/admin/cost-data";
import { AdminPage } from "@/components/admin/AdminShell";
import { ProductsBrowser } from "@/components/admin/products/ProductsBrowser";
import { getAdminCatalogue } from "@/lib/catalogue/admin";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.products.title };
}

// The list reads its search, filters, sort and page from the URL itself (useAdminList),
// so the page only checks access and loads data.
export default async function AdminProductsPage() {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.products;
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title={t.title}><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  const [{ products, complete }, costs] = await Promise.all([getAdminCatalogue(), costCatalogue()]);
  // Only WHICH products lack a cost price reaches the list, never a cost value.
  const missingCosts = costs?.filter(row => row.current === null).map(row => row.sku);

  // ADMIN-UI W3: the wide tier (1,600 px). The header is the kit PageHeader inside the list.
  return (
    <div className="admin-page" data-admin-width="wide">
      <ProductsBrowser products={products} missingCosts={missingCosts} showCosts={!!costs}
        title={t.title} subtitle={complete ? t.subtitle : t.publicOnly} locale={locale} />
    </div>
  );
}
