"use client";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import type { AdminCatalogueProduct } from "@/lib/catalogue/admin";
import { Badge } from "./ui";
import { CatalogueEmpty } from "./CatalogueStates";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { options, paginate } from "@/components/admin/toolbar/model";
import styles from "./toolbar/AdminToolbar.module.css";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "./motion/Appear";
import { CountTo } from "./motion/CountTo";
import { fill } from "@/lib/i18n";

import { useLocale } from "@/lib/i18n/client";
import { CatalogueResults, useCatalogueList } from "./products/CatalogueResults";
import paging from "./products/CatalogueResults.module.css";

type Props = { mode: "inventory" } | { mode: "media"; products: AdminCatalogueProduct[] };

export function CatalogueWorkspace(props: Props) {
  return props.mode === "media" ? <Media products={props.products}/> : <Inventory/>;
}

function Inventory() {
  const dict = useToolbarCopy();
  const workspace = useCatalogueList("inventory");
  const { list, result, error } = workspace;
  const c = dict.admin.catalogue;
  return <div className={paging.inventory}>
    <AdminToolbar segmentedSort list={list} label={dict.adminToolbar.product}/>
    {result && !error && <div className="inventory-results">
      <p className="admin-result-count"><CountTo value={result.total} format={String}/> {fill(c.countOf, { total: result.size })}</p>
      <span>{c.units}</span>
    </div>}
    <CatalogueResults workspace={workspace}>
      {rows => <CatalogueRows rows={rows} page={result!.page} media={false}/>}
    </CatalogueResults>
  </div>;
}

// The separate Media Library still receives its existing catalogue.
function Media({ products }: { products: AdminCatalogueProduct[] }) {
  const dict = useToolbarCopy();
  const t = dict.adminToolbar;
  const list = useAdminList([
    { key: "filter", label: t.photo, options: [
      { value: "photos", label: t.photos }, { value: "missing", label: t.missing },
    ] },
    { key: "brand", label: t.brand, options: options(products.map(p => p.brandName)) },
  ], [{ value: "name", label: t.name }, { value: "sku", label: t.sku }]);
  const rows = products.filter(p => list.matches([p.sku,p.name,p.brandName,p.packSize,p.ean,p.itf14].join(" "), {
    filter: p.imageUrl ? "photos" : "missing", brand: p.brandName,
  })).sort((a,b) => list.sort === "sku" ? a.sku.localeCompare(b.sku) :
    a.name.localeCompare(b.name) || a.packSize.localeCompare(b.packSize));
  const result = paginate(rows, list.page);
  return <>
    <AdminToolbar segmentedSort list={list} label={t.product}/>
    <div className="inventory-results"><p className="admin-result-count" role="status">
      <CountTo value={rows.length} format={String}/> {fill(dict.admin.catalogue.countOf, { total: products.length })}
    </p></div>
    {!rows.length ? <Appear show from="none" className="admin-list-empty">
      <CatalogueEmpty mode="media" filtered={products.length > 0} clear={list.clear}/>
    </Appear> : <CatalogueRows rows={result.rows} page={result.page} media/>}
    <Pager list={list} result={result}/>
  </>;
}

function CatalogueRows({rows, page, media}: {rows: AdminCatalogueProduct[]; page: number; media: boolean}) {
  const { locale, t: dict } = useLocale();
  const t = dict.adminToolbar;
  const c = dict.admin.catalogue;
  const p = dict.adminProduct;
  return <div role="group" aria-label={media ? c.groupPhotos : c.groupInventory} className="contents">
      <AnimatedList as="ul" className="inventory-grid" items={rows} getKey={product => product.sku}
        setKey={page} exit reorder rowClassName={() => "inventory-row"}>
        {product => {
          const empty = product.available <= 0;
          const low = !empty && product.available <= product.lowStockThreshold;
          const href = `/admin/products/${encodeURIComponent(product.sku)}${locale === "sw" ? "?lang=sw" : ""}`;
          return <div data-sku={product.sku} className="inventory-card" data-stock={empty ? "out" : low ? "low" : "healthy"}>
            <Link prefetch={false} href={href} className="inventory-product">
              <span className={`inventory-photo ${product.imageUrl ? "" : "inventory-photo-missing"}`}>
                {product.imageUrl ? <Image src={product.imageUrl} alt="" width={40} height={40} sizes="40px" className="inventory-product-image"/> : <AdminIcon name="photo" />}
              </span>
              <span className="inventory-identity">
                <strong>{product.name}</strong>
                <span>{[product.brandName, product.packSize, product.sku, product.categoryName].filter(Boolean).join(" · ")}</span>
              </span>
            </Link>
            <div className="inventory-status">
              {media ? <Badge tone={product.imageUrl ? "good" : "warn"}>{product.imageUrl ? c.approved : c.notApproved}</Badge>
                : <Badge tone={empty ? "bad" : low ? "warn" : "good"}>{empty ? t.out : low ? t.low : t.healthy}</Badge>}
            </div>
            {!media && <dl className={"inventory-quantities " + styles.numbers}>
              <div><dt>{p.onHand}</dt><dd>{product.stock.toLocaleString("en-GB")}</dd></div>
              <div><dt>{p.reserved}</dt><dd>{product.reserved.toLocaleString("en-GB")}</dd></div>
              <div className="inventory-available"><dt>{p.available}</dt><dd>{product.available.toLocaleString("en-GB")}</dd></div>
              <div><dt>{c.lowAt}</dt><dd>{product.lowStockThreshold}</dd></div>
            </dl>}
            <Link prefetch={false} href={href} className="inventory-manage">{media ? product.imageUrl ? c.managePhoto : c.addPhoto : c.manageStock}</Link>
          </div>;
        }}
      </AnimatedList>
    </div>;
}
