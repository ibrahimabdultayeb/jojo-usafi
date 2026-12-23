import { pageRange } from "@/lib/pagination";
export { pageRange, pageLinks } from "@/lib/pagination";

export type Option = { value: string; label: string };
export type Facet = { key: string; label: string; options: Option[] };
export type State = { q: string; selected: Record<string, string[]>; sort: string; page: number; per: PageSize; view: "list" | "board" };
export const pageSize = 25;
export const pageSizes = [10, 25, 50, 100] as const;
export type PageSize = typeof pageSizes[number];

export function readSize(value: string | null) {
  return pageSizes.find(size => String(size) === value);
}

export function deviceSize(id: string, storage: Pick<Storage, "getItem">) {
  return readSize(storage.getItem("admin.per:" + id)) ?? pageSize;
}

export function showBottomPager(count: number, tallerThanViewport: boolean) {
  return count > 10 || (count > 0 && tallerThanViewport);
}

export type PageRequest = State & { column?: string };
export type PageResult<Row> = {
  total: number;
  page: number;
  rows: Row[];
  columns: Record<string, { total: number; rows: Row[] }>;
};
export type ListLoader<Row, Extra = unknown> = (request: PageRequest) => Promise<PageResult<Row> & Extra>;


export function options(values: readonly (string | null | undefined)[]): Option[] {
  return [...new Set(values.filter((v): v is string => !!v))].sort((a,b) => a.localeCompare(b))
    .map(value => ({ value, label: value }));
}

export function parseList(params: URLSearchParams, facets: Facet[], sorts: Option[], remembered: PageSize = pageSize): State {
  const selected: State["selected"] = {};
  for (const { key, options } of facets) {
    // Preserve dashboard links. Only stage supports comma lists, since brands and zones may contain commas.
    const values = params.getAll(key).flatMap(value => {
      if (key === "stage") return value === "exceptions" ? ["cancelled", "delivery_failed"] : value.split(",");
      return key === "filter" && value === "missing-cost" ? "no-cost" : value;
    });
    selected[key] = options.filter(o => values.includes(o.value)).map(o => o.value);
  }
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "", selected,
    sort: (sorts.find(o => o.value === params.get("sort")) ?? sorts[0]).value,
    page: Number.isSafeInteger(page) && page > 0 && page <= 2147483647 ? page : 1,
    per: readSize(params.get("per")) ?? remembered,
    view: params.get("view") === "board" ? "board" : "list",
  };
}

export function updateList(params: URLSearchParams, changes: Record<string, string[] | string>) {
  const next = new URLSearchParams(params);
  next.delete("page");
  next.delete("lane");
  for (const key of Array.from(next.keys())) if (key.startsWith("more.")) next.delete(key);
  for (const [key, value] of Object.entries(changes)) {
    next.delete(key);
    for (const item of Array.isArray(value) ? value : [value]) if (item) next.append(key, item);
  }
  return next;
}

// A row may have several tags (e.g. hidden AND low stock). Match any selected
// tag within a group and require a match in every selected group.
export function matches(state: State, text: string, tags: Record<string, string | string[] | undefined>) {
  if (!text.toLowerCase().replace(/\s/g, "").includes(state.q.trim().toLowerCase().replace(/\s/g, ""))) return false;
  return Object.entries(state.selected).every(([key, choices]) => {
    const value = tags[key];
    return !choices.length || choices.some(choice => Array.isArray(value) ? value.includes(choice) : value === choice);
  });
}

export function paginate<T>(items: T[], requested: number) {
  const { pages, page } = pageRange(items.length, requested, pageSize);
  return { rows: items.slice((page - 1) * pageSize, page * pageSize), page, pages, total: items.length };
}
