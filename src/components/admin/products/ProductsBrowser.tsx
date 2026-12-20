"use client";

import { fill, type Locale } from "@/lib/i18n";
import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { options, paginate } from "@/components/admin/toolbar/model";
import Image from "next/image";
import { CatalogueEmpty } from "../CatalogueStates";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "@/components/admin/motion/Appear";
import { CountTo } from "@/components/admin/motion/CountTo";
import { useMemo } from "react";
import { Badge, Button, Card, EmptyState } from "@/components/admin/ui";
import { formatTsh } from "@/lib/admin/format";
import { Icon } from "@/components/ui/Icon";

import type { AdminProduct } from "@/lib/admin/model";

/**
 * The product shelf.
 *
 * A list of rows rather than a grid: an operator scans down looking for a price
 * or a stock number, and a row puts those in a predictable place. Everything
 * that needs doing is a badge, so "what needs attention" is visible without
 * opening anything.
 */

import { FILTERS, badgesFor, matchesFilter } from "./productFilters";

export function ProductsBrowser({
  products,
  missingCosts,
  locale = "en",
}: {
  products: AdminProduct[];
  initialFilter?: string;
  missingCosts?: string[];
  locale?: Locale;
}) {
  const copy = useToolbarCopy();
  const t = copy.adminToolbar;
  const p = copy.admin.products;
  // The badges keep their English record (productFilters); what is shown follows the admin's language.
  const badgeLabels: Record<string, string> = {
    "Out of stock": t.out, "Low stock": t.low, Hidden: t.hidden, "Missing image": t.missingImage, "Sync issue": p.syncIssue,
  };
  const missing = useMemo(() => missingCosts && new Set(missingCosts), [missingCosts]);
  const labels = { all: "", attention: t.attention, "low-stock": t.low, "out-of-stock": t.out,
    hidden: t.hidden, "missing-image": t.missingImage };
  const statuses = FILTERS.filter(f => f.key !== "all").map(f => ({value: f.key, label: labels[f.key]}));
  const list = useAdminList([
    { key: "filter", label: t.status, options: [
      ...statuses, ...missing ? [{ value: "no-cost", label: copy.adminCosts.missing }] : [],
    ] },
    { key: "brand", label: t.brand, options: options(products.map(p => p.brandName)) },
  ], [
    { value: "catalogue", label: t.catalogue }, { value: "name", label: t.name },
    { value: "sku", label: t.sku }, { value: "price", label: t.price }, { value: "available", label: t.available },
  ]);
  const visible = products.filter(p => {
    const filter: string[] = statuses.filter(f => matchesFilter(p, f.value, missing)).map(f => f.value);
    if (missing?.has(p.sku)) filter.push("no-cost");
    return list.matches([p.name,p.sku,p.brandName,p.packSize,p.ean,p.itf14].join(" "), {brand:p.brandName ?? "", filter});
  });
  switch (list.sort) {
    case "name": visible.sort((a,b) => a.name.localeCompare(b.name)); break;
    case "sku": visible.sort((a,b) => a.sku.localeCompare(b.sku)); break;
    case "price": visible.sort((a,b) => a.price - b.price); break;
    case "available": visible.sort((a,b) => a.available - b.available); break;
  }
  const result = paginate(visible, list.page);
  if (products.length === 0) return <CatalogueEmpty mode="products" filtered={false} clear={() => {}}/>;

  return (
    <>
      <AdminToolbar list={list} label={t.product}/>
      <p className="admin-result-count" role="status">
        <CountTo value={visible.length} format={String}/> {visible.length === 1 ? p.one : p.many}
      </p>

      {visible.length === 0 ? (
        <Appear show from="none" className="admin-list-empty"><EmptyState
          title={products.length ? copy.adminCatalogue.filteredTitle : p.emptyTitle}
          body={products.length ? p.noMatchBody : p.emptyBody}
          icon={products.length ? "search" : "package"}
          action={products.length ? <Button variant="secondary" onClick={list.clear}>{copy.admin.common.clearFilters}</Button> : undefined}
        /></Appear>
      ) : (
        <Card><AnimatedList as="ul" className="admin-product-rows" items={result.rows} getKey={product => product.sku}
          setKey={result.page} exit reorder>
          {(product) => {
            const badges = badgesFor(product);
            const brand = product.brandName;
            return (
              <Link
                href={`/admin/products/${encodeURIComponent(product.sku)}${locale === "sw" ? "?lang=sw" : ""}`}
                className="admin-product-row transition-colors hover:bg-slate-50"
              >
                <span className="admin-product-thumbnail relative size-10 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
                  {product.image ? (
                    <Image
                      src={product.image.src}
                      alt={product.name}
                      fill
                      sizes="40px"
                      className="object-contain"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-slate-300">
                      <Icon name="package" className="h-5 w-5" />
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold text-slate-900">
                    {product.name}
                  </span>
                  <span className="block break-words text-[13px] font-medium text-slate-500">
                    {brand} · {product.packSize} · {product.sku}
                  </span>
                </span>
                <span className="admin-product-status">
                    <span className="flex flex-wrap gap-1">
                      {product.available > product.lowStockThreshold && <Badge tone="good">{t.healthy}</Badge>}
                      {badges.map((badge) => (
                        <Badge key={badge.label} tone={badge.tone}>
                          {badgeLabels[badge.label] ?? badge.label}
                        </Badge>
                      ))}
                    </span>
                </span>

                <span className="admin-product-row-price">
                  <span className="block text-sm font-bold text-slate-900 tabular-nums">
                    {formatTsh(product.price)}
                  </span>
                  <span
                    className={`block text-[13px] font-medium tabular-nums ${
                      product.available === 0 ? "text-rose-600" : "text-slate-500"
                    }`}
                  >
                    {fill(copy.admin.amend.available, { count: product.available })}
                  </span>
                </span>
              </Link>
            );
          }}
        </AnimatedList></Card>
      )}
      <Pager list={list} result={result}/>
    </>
  );
}
