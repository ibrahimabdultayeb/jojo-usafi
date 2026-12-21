import type { Dictionary } from "@/lib/i18n";
import { options } from "../toolbar/model";
import { FILTERS } from "./productFilters";

export const lanes = {
  products: ["active", "hidden", "archived"],
  inventory: ["out", "low", "healthy"],
} as const;
export type CatalogueKind = keyof typeof lanes;
export type Choices = { brands: string[]; categories: string[] };

// The RPC checks dynamic selections against the entire catalogue. Preserve
// comma-containing and repeated values before its facet menus are available.
export function requestedChoices(params: Pick<URLSearchParams, "getAll">): Choices {
  return { brands: params.getAll("brand"), categories: params.getAll("category") };
}

export function catalogueControls(kind: CatalogueKind, dict: Dictionary, values: Choices, costs: boolean) {
  const t = dict.adminToolbar;
  const p = dict.adminProduct;
  const products = kind === "products";
  const names = products ? [p.statusActive, t.hidden, p.statusArchived] : [t.out, t.low, t.healthy];
  const columns = lanes[kind].map((value, i) => ({ value, label: names[i] }));
  const labels: Record<string, string> = {
    attention: t.attention, "low-stock": t.low, "out-of-stock": t.out,
    hidden: t.hidden, "missing-image": t.missingImage,
  };
  const statuses = products ? [
    ...FILTERS.filter(f => f.key !== "all").map(f => ({ value: f.key as string, label: labels[f.key] })),
    ...(costs ? [{ value: "no-cost", label: dict.adminCosts.missing }] : []),
  ] : [...columns, { value: "reserved", label: t.reserved }];
  return {
    columns, statuses,
    facets: [
      { key: "filter", label: products ? t.status : t.stock, options: statuses },
      ...(products ? [{ key: "category", label: p.category, options: options(values.categories) }] : []),
      { key: "brand", label: t.brand, options: options(values.brands) },
    ],
    sorts: [
      ...(products ? [{ value: "catalogue", label: t.catalogue }] : []),
      { value: "name", label: t.name }, { value: "sku", label: t.sku },
      ...(products ? [{ value: "price", label: t.price }] : []),
      { value: "available", label: t.available },
      ...(products ? [] : [{ value: "reserved", label: t.mostReserved }]),
    ],
  };
}

export function productHref(sku: string, kind: CatalogueKind, query: string, locale: string, receive = false) {
  const params = new URLSearchParams();
  if (locale === "sw") params.set("lang", "sw");
  if (receive) params.set("receive", "1");
  params.set("from", kind);
  params.set("list", query);
  return "/admin/products/" + encodeURIComponent(sku) + "?" + params + (receive ? "#receive-stock" : "");
}
