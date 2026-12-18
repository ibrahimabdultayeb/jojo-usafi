import Link from "@/components/ui/LoadingLink";
import { getDictionary } from "@/lib/i18n";
import { costCatalogue } from "@/lib/admin/cost-data";
import { AdminPage } from "@/components/admin/AdminShell";
import { ProductsBrowser } from "@/components/admin/products/ProductsBrowser";
import { getAdminCatalogue } from "@/lib/catalogue/admin";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filter = Array.isArray(params.filter) ? params.filter[0] : params.filter;
  // Real products, read under the caller's own Row Level Security: staff see
  // all 201 including the withheld ones, anyone else sees only the public 95.
  const [{ products, complete }, costs] = await Promise.all([getAdminCatalogue(), costCatalogue()]);
  const locale = params.lang === "sw" ? "sw" : "en";
  const copy = getDictionary(locale).adminCosts;
  const missingCosts = costs?.filter(row => row.current === null).map(row => row.sku);

  return (
    <AdminPage
      title="Products"
      action={costs && <Link className="admin-link-button"
        href={locale === "sw" ? "/admin/products/cost-prices?lang=sw" : "/admin/products/cost-prices"}>
        {copy.bulk}
      </Link>}
      subtitle={
        complete
          ? "Prices, stock and what shows on the website."
          : "Showing only products that are already public — sign in to see everything."
      }
    >
      <ProductsBrowser products={products} initialFilter={filter} missingCosts={missingCosts} locale={locale} />
    </AdminPage>
  );
}
