"use client";

import { getDictionary, type Locale } from "@/lib/i18n";
import { ListToolbar, useListFilter } from "../ListToolbar";
import Image from "next/image";
import { CatalogueEmpty } from "../CatalogueStates";
import Link from "@/components/ui/LoadingLink";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { useMemo, useState } from "react";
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

import { FILTERS, badgesFor, matchesFilter, productFilter } from "./productFilters";

export function ProductsBrowser({
  products,
  initialFilter,
  missingCosts,
  locale = "en",
}: {
  products: AdminProduct[];
  initialFilter?: string;
  missingCosts?: string[];
  locale?: Locale;
}) {
  const [requested, setFilter] = useListFilter("filter", initialFilter);
  const missing = useMemo(() => missingCosts && new Set(missingCosts), [missingCosts]);
  const filter = productFilter(requested, !!missing);
  const filters = missing ? [...FILTERS, { key: "no-cost" as const, label: getDictionary(locale).adminCosts.missing }] : FILTERS;
  const [term, setTerm] = useState("");

  const visible = useMemo(() => {
    const q = term.trim().toLowerCase();
    return products.filter((product) => {
      if (!matchesFilter(product, filter, missing)) return false;
      if (!q) return true;
      // Name, SKU, barcode and brand — the four things printed on a shelf label.
      const brand = product.brandName ?? "";
      const haystack = `${product.name} ${product.sku} ${brand} ${product.packSize} ${product.ean ?? ""} ${product.itf14 ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [products, filter, term, missing]);

  if (products.length === 0) return <CatalogueEmpty mode="products" filtered={false} clear={() => {}}/>;

  return (
    <>
      <ListToolbar term={term} onSearch={setTerm} label="Search products" placeholder="Product, SKU, barcode or brand">
        <FilterTabs label="Filter products" value={filter} onChange={setFilter}
          items={filters.map(item => ({ value: item.key, label: item.label,
            count: products.filter(product => matchesFilter(product, item.key, missing)).length }))}/>
      </ListToolbar>
      <p className="admin-result-count" role="status">
        {visible.length} {visible.length === 1 ? "product" : "products"}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title={products.length ? "No products match" : "Your catalogue is empty"}
          body={products.length ? "Try another filter or clear your search to see the rest of your catalogue." : "Products will appear here once your catalogue has been connected."}
          icon={products.length ? "search" : "package"}
          action={products.length ? <Button variant="secondary" onClick={() => {setTerm("");setFilter("all");}}>Clear filters</Button> : undefined}
        />
      ) : (
        <Card><AnimatedList className="divide-y divide-slate-100" resetKey={`${filter}:${term}`}>
          {visible.map((product) => {
            const badges = badgesFor(product);
            const brand = product.brandName;
            return (
              <Link
                key={product.sku}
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
                      {product.available > product.lowStockThreshold && <Badge tone="good">In stock</Badge>}
                      {badges.map((badge) => (
                        <Badge key={badge.label} tone={badge.tone}>
                          {badge.label}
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
                    {product.available} available
                  </span>
                </span>
              </Link>
            );
          })}
        </AnimatedList></Card>
      )}
    </>
  );
}
