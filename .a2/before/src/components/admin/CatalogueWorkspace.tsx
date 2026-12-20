"use client";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import type { AdminCatalogueProduct } from "@/lib/catalogue/admin";
import { Badge } from "./ui";
import { CatalogueEmpty } from "./CatalogueStates";
import { Icon } from "@/components/ui/Icon";
import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { options, paginate } from "@/components/admin/toolbar/model";
import styles from "./toolbar/AdminToolbar.module.css";
import { AnimatedList } from "@/components/ui/AnimatedList";

export function CatalogueWorkspace({ products, mode }: { products: AdminCatalogueProduct[]; mode: "inventory" | "media" }) {
  const t = useToolbarCopy().adminToolbar;
  const media = mode === "media";
  const list = useAdminList([
    media ? { key: "filter", label: t.photo, options: [
      { value: "photos", label: t.photos }, { value: "missing", label: t.missing },
    ] } : { key: "filter", label: t.stock, options: [
      { value: "healthy", label: t.healthy }, { value: "low", label: t.low },
      { value: "out", label: t.out }, { value: "reserved", label: t.reserved },
    ] },
    { key: "brand", label: t.brand, options: options(products.map(p => p.brandName)) },
  ], [
    { value: "name", label: t.name }, { value: "sku", label: t.sku },
    ...media ? [] : [{ value: "available", label: t.available }, { value: "reserved", label: t.mostReserved }],
  ]);
  const { sort, resetKey, clear: clearFilters } = list;
  const rows = products.filter(p => {
    const status = p.available <= 0 ? "out" : p.available <= p.lowStockThreshold ? "low" : "healthy";
    const filter = media ? [p.imageUrl ? "photos" : "missing"] : [status, ...(p.reserved ? ["reserved"] : [])];
    return list.matches([p.sku,p.name,p.brandName,p.packSize,p.ean,p.itf14].join(" "), {filter, brand:p.brandName});
  }).sort((a,b) => {
    if (sort === "sku") return a.sku.localeCompare(b.sku);
    const diff = sort === "available" ? a.available - b.available : sort === "reserved" ? b.reserved - a.reserved : 0;
    return diff || a.name.localeCompare(b.name) || a.packSize.localeCompare(b.packSize);
  });
  const result = paginate(rows, list.page);
  return <>
    <AdminToolbar list={list} label={t.product}/>
    <div className="inventory-results"><p className="admin-result-count" role="status">{rows.length} of {products.length} products</p>{!media && <span>Stock quantities in units</span>}</div>
    {!rows.length ? <CatalogueEmpty mode={mode} filtered={products.length > 0} clear={clearFilters}/> :
      <AnimatedList as="ul" className="inventory-grid" resetKey={resetKey} label={media ? "Product photographs" : "Product inventory"}>
        {result.rows.map(product => {
          const empty = product.available <= 0;
          const low = !empty && product.available <= product.lowStockThreshold;
          const href = `/admin/products/${encodeURIComponent(product.sku)}`;
          return <li key={product.sku} className="inventory-card" data-stock={empty ? "out" : low ? "low" : "healthy"}>
            <Link href={href} className="inventory-product">
              <span className={`inventory-photo ${product.imageUrl ? "" : "inventory-photo-missing"}`}>
                {product.imageUrl ? <Image src={product.imageUrl} alt="" width={40} height={40} sizes="40px" className="inventory-product-image"/> : <Icon name="image"/>}
              </span>
              <span className="inventory-identity">
                <strong>{product.name}</strong>
                <span>{[product.brandName, product.packSize, product.sku, product.categoryName].filter(Boolean).join(" · ")}</span>
              </span>
            </Link>
            <div className="inventory-status">
              {media ? <Badge tone={product.imageUrl ? "good" : "warn"}>{product.imageUrl ? "Approved photo" : "No approved photo"}</Badge>
                : <Badge tone={empty ? "bad" : low ? "warn" : "good"}>{empty ? "Out of stock" : low ? "Low stock" : "In stock"}</Badge>}
            </div>
            {!media && <dl className={"inventory-quantities " + styles.numbers}>
              <div><dt>On hand</dt><dd>{product.stock.toLocaleString("en-GB")}</dd></div>
              <div><dt>Reserved</dt><dd>{product.reserved.toLocaleString("en-GB")}</dd></div>
              <div className="inventory-available"><dt>Available</dt><dd>{product.available.toLocaleString("en-GB")}</dd></div>
              <div><dt>Low at</dt><dd>{product.lowStockThreshold}</dd></div>
            </dl>}
            <Link href={href} className="inventory-manage">{media ? product.imageUrl ? "Manage photo" : "Add photo" : "Manage stock"}</Link>
          </li>;
        })}
      </AnimatedList>}
    <Pager list={list} result={result}/>
  </>;
}
