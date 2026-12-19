import { adminTitle } from "@/lib/admin/page-title";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { CostUpload } from "@/components/admin/products/CostUpload";
import { costCatalogue } from "@/lib/admin/cost-data";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const locale = (await searchParams).lang === "sw" ? "sw" : "en";
  return { title: adminTitle(getDictionary(locale).adminCosts.bulk) };
}

export default async function CostPricesPage({ searchParams }: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const products = await costCatalogue();
  if (!products) notFound();
  const locale = (await searchParams).lang === "sw" ? "sw" : "en";
  const t = getDictionary(locale).adminCosts;
  return <AdminPage title={t.bulk} subtitle={t.guide}
    back={{ href: locale === "sw" ? "/admin/products?lang=sw" : "/admin/products", label: t.products }}>
    <CostUpload products={products.map(({ sku, current }) => ({ sku, current }))} locale={locale} />
  </AdminPage>;
}
