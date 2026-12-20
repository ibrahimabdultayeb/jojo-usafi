import { adminTitle } from "@/lib/admin/page-title";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { CostUpload } from "@/components/admin/products/CostUpload";
import { costCatalogue } from "@/lib/admin/cost-data";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: adminTitle((await adminCopy()).adminCosts.bulk) };
}

export default async function CostPricesPage() {
  const products = await costCatalogue();
  if (!products) notFound();
  const locale = await adminLocale();
  const t = getDictionary(locale).adminCosts;
  return <AdminPage title={t.bulk} subtitle={t.guide}
    back={{ href: "/admin/products", label: t.products }}>
    <CostUpload products={products.map(({ sku, current }) => ({ sku, current }))} locale={locale} />
  </AdminPage>;
}
