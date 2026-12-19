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

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  return { title: sku };
}

export default async function AdminProductPage({ params, searchParams }: {
  params: Promise<{ sku: string }>; searchParams: Promise<{ lang?: string; receive?: string }>;
}) {
  const access = await authorize("products.view");
  if (!access.ok) return <AdminPage title="Products"><CatalogueForbidden signedOut={access.reason === "signed_out"}/></AdminPage>;
  const { staff } = access;
  const { sku } = await params;
  const { products } = await getAdminCatalogue();
  const product = products.find((p) => p.sku === sku);
  if (!product) notFound();

  const locale = (await searchParams).lang === "sw" ? "sw" : "en";
  const history = can(staff.role, "products.editPricing") ? await costHistory(product.id) : null;

  // The role decides which controls are worth drawing. It is not the boundary:
  // every write goes through `authorize()` and then Row Level Security, so a
  // control that should not exist would still be refused if it were forced.
  return (
    <AdminPage title={locale === "sw" ? "Hariri Bidhaa" : "Edit Product"} back={{ href: locale === "sw" ? "/admin/products?lang=sw" : "/admin/products", label: "All products" }}>
      {/*
        The photograph comes first. 106 of the 201 products are held off the
        website for want of one, so for most products this is the only thing on
        the screen that changes anything.
      */}
      <ProductPhoto
        sku={product.sku}
        name={product.name}
        image={product.image}
        isPublic={!product.missingImage && product.visible && product.lifecycle === "active"}
        blockedReason={
          product.suspiciousPrice
            ? "The price has not been confirmed, so it is held back."
            : !product.visible
              ? "It is switched off for the website."
              : product.lifecycle !== "active"
                ? `Its status is ${product.lifecycle}.`
                : null
        }
        role={staff.role}
      />

      <ProductEditor receive={(await searchParams).receive === "1"} product={product} role={staff.role}
        costSection={history && <CostEditor key={product.id} sku={sku} locale={locale}
          selling={product.offerPrice ?? product.price} history={history} />} />
    </AdminPage>
  );
}
