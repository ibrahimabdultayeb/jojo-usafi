import type { SortKey } from "./format";

export const perPageOptions = [12, 24, 48] as const;
const fiveColumnOptions = [10, 25, 50] as const;
const sizes = [...perPageOptions, ...fiveColumnOptions];
export type PerPage = typeof sizes[number];

export function pageSizes(per: PerPage) {
  return fiveColumnOptions.some(n => n === per) ? fiveColumnOptions : perPageOptions;
}

// The three choices retain their small, medium and large meanings across layouts.
export function fitPageSize(per: PerPage, fiveColumns: boolean): PerPage {
  const index = pageSizes(per).findIndex(n => n === per);
  return (fiveColumns ? fiveColumnOptions : perPageOptions)[index];
}

export function pageKeepingFirst(current: PagePosition, per: PerPage) {
  return Math.floor((current.page - 1) * current.perPage / per) + 1;
}

export type ShopParams = Record<string, string | string[] | undefined>;
export type ShopQuery = {
  category?: string;
  need?: string;
  brand?: readonly string[];
  search?: string;
  sort?: SortKey;
  page?: number;
  perPage?: PerPage;
};

export function readPerPage(value?: string | null) {
  return sizes.find(n => String(n) === value);
}

export function shopParams(params: ShopParams) {
  const result = new URLSearchParams();
  for (const [key, values] of Object.entries(params)) {
    for (const value of [values ?? []].flat()) result.append(key, value);
  }
  return result;
}

export function readShopQuery(params: URLSearchParams, fallback: PerPage = 12) {
  const category = params.get("category") || undefined;
  const sort = params.get("sort");
  const page = params.get("page") ?? "";
  return {
    category,
    need: !category && params.get("need") === "kitchen" ? "kitchen" : undefined,
    brand: [...new Set(params.getAll("brand").filter(Boolean))],
    search: params.get("q")?.trim() ?? "",
    sort: sort === "price-asc" || sort === "price-desc" || sort === "name" ? sort : "featured",
    page: /^[1-9]\d*$/.test(page) ? Math.min(Number(page), Number.MAX_SAFE_INTEGER) : 1,
    perPage: readPerPage(params.get("per")) ?? fallback,
  } satisfies ShopQuery;
}

export type PagePosition = { page: number; perPage: PerPage };

/** Supply the *clamped* position, even for stale links. Empty values clear filters. */
export function shopHref(
  path: string, params: URLSearchParams, current: PagePosition, defaultPer: PerPage | undefined, change: ShopQuery,
) {
  const next = new URLSearchParams(params);
  const per = change.perPage ?? current.perPage;
  const reset = ["category", "need", "brand", "search", "sort"].some(key => key in change);
  const page = reset ? 1 : change.page ?? pageKeepingFirst(current, per);
  if ("category" in change || "need" in change) {
    next.delete("category");
    next.delete("need");
    if (change.category) next.set("category", change.category);
    else if (change.need === "kitchen") next.set("need", change.need);
  }
  if ("brand" in change) {
    next.delete("brand");
    for (const slug of new Set(change.brand)) if (slug) next.append("brand", slug);
  }
  if ("search" in change) next.set("q", change.search?.trim() ?? "");
  if ("sort" in change) next.set("sort", change.sort ?? "featured");
  if (!next.get("q")) next.delete("q");
  if (readShopQuery(next).sort === "featured") next.delete("sort");
  if (page > 1) next.set("page", String(page));
  else next.delete("page");
  if (per !== defaultPer) next.set("per", String(per));
  else next.delete("per");
  return next.size ? path + "?" + next : path;
}
