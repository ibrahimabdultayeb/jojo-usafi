import { CostEditor } from "@/components/admin/products/CostEditor";
import { costHistory } from "@/lib/admin/cost-data";
import { can } from "@/lib/admin/permissions";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { ProductEditor } from "@/components/admin/products/ProductEditor";
import { ProductPhoto } from "@/components/admin/products/ProductPhoto";
import { getAdminCatalogue } from "@/lib/catalogue/admin";
import { CatalogueForbidden } from "@/components/admin/CatalogueStates";
import { authorize } from "@/lib/admin/authorize";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  return { title: sku };
}

export default async function AdminProductPage({ params, searchParams }: {
  params: Promise<{ sku: string }>; searchParams: Promise<{ lang?: string; receive?: string; from?: string; list?: string }>;
}) {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title={dict.admin.products.title}><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  const { staff } = access;
  const { sku } = await params;
  const query = await searchParams;
  const inventory = query.from === "inventory";
  const path = inventory ? "/admin/inventory" : "/admin/products";
  const back = {
    href: typeof query.list === "string" && query.list ? path + "?" + new URLSearchParams(query.list) : path,
    label: inventory ? dict.admin.catalogue.inventoryTitle : dict.adminCosts.products,
  };
  const { products } = await getAdminCatalogue(sku);
  const product = products.find((p) => p.sku === sku);
  if (!product) notFound();

  const history = can(staff.role, "products.editPricing") ? await costHistory(product.id) : null;

  // The role decides which controls are worth drawing. It is not the boundary:
  // every write goes through `authorize()` and then Row Level Security, so a
  // control that should not exist would still be refused if it were forced.
  return (
    <AdminPage title={dict.admin.products.edit} back={back}>
      {/*
        The photograph is one of the four primary cards. 106 of the 201 products
        are held off the website for want of one, so it stays in the first screen.
      */}
      <ProductEditor receive={query.receive === "1"} product={product} role={staff.role} locale={locale}
        photo={<ProductPhoto
          sku={product.sku}
          name={product.name}
          image={product.image}
          locale={locale}
          isPublic={!product.missingImage && product.visible && product.lifecycle === "active"}
          blocked={product.suspiciousPrice ? "price" : !product.visible ? "hidden" : product.lifecycle !== "active" ? "status" : null}
          status={product.lifecycle}
          role={staff.role}
        />}
        costSection={history && <CostEditor key={product.id} sku={sku} locale={locale} embedded
          selling={product.offerPrice ?? product.price} history={history} />} />
    </AdminPage>
  );
}
