import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import Link from "@/components/ui/LoadingLink";
import { getDictionary } from "@/lib/i18n";
import { adminLocale } from "@/lib/admin/locale";
import { costCatalogue } from "@/lib/admin/cost-data";
import { AdminPage } from "@/components/admin/AdminShell";
import { ProductsBrowser } from "@/components/admin/products/ProductsBrowser";
import { getAdminCatalogue } from "@/lib/catalogue/admin";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.products.title };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.products;
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title={t.title}><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  const params = await searchParams;
  const filter = Array.isArray(params.filter) ? params.filter[0] : params.filter;
  const [{ products, complete }, costs] = await Promise.all([getAdminCatalogue(), costCatalogue()]);
  const copy = dict.adminCosts;
  const missingCosts = costs?.filter(row => row.current === null).map(row => row.sku);

  return (
    <AdminPage
      title={t.title}
      action={costs && <Link className="admin-link-button" href="/admin/products/cost-prices">
        {copy.bulk}
      </Link>}
      subtitle={complete ? t.subtitle : t.publicOnly}
    >
      <ProductsBrowser products={products} initialFilter={filter} missingCosts={missingCosts} locale={locale} />
    </AdminPage>
  );
}
