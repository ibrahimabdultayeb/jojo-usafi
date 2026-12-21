import "server-only";

import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { publicStorageUrl } from "@/lib/supabase/public";
import { catalogueControls, lanes, requestedChoices, type CatalogueKind, type Choices } from "@/components/admin/products/catalogueControls";
import { pageRange, parseList, type ListLoader, type PageResult } from "@/components/admin/toolbar/model";
import type { AdminProduct } from "./model";
import { authorize } from "./authorize";
import { can } from "./permissions";
import { adminCopy } from "./locale";

const count = z.int().nonnegative();
const strings = z.array(z.string());
const record = z.object({
  id: z.uuid(), updated_at: z.string().min(1), sku: z.string(), slug: z.string(),
  name: z.string(), brand: z.string(), pack: z.string(), category: z.string(), category_id: z.uuid(),
  ean: z.string().nullable(), itf14: z.string().nullable(),
  price_tzs: count, offer_price_tzs: count.nullable(),
  stock: count, reserved: count, available: count, threshold: count,
  lifecycle: z.enum(["active", "hidden", "draft", "archived"]),
  visible: z.boolean(), featured: z.boolean(), best_seller: z.boolean(),
  storage_bucket: z.string().nullable(), storage_path: z.string().nullable(),
  missing_cost: z.boolean(), lane: z.string(),
});
const envelope = z.object({
  page: z.int().positive(), total: count, context: count, size: count,
  brands: strings, categories: strings, statuses: z.record(z.string(), count),
  counts: z.record(z.string(), count), records: z.array(record),
});
type Extra = Choices & { size: number; context: number; statuses: Record<string, number> };
export type CatalogueRow = AdminProduct & { missingCost?: boolean };
export type CataloguePage = PageResult<CatalogueRow> & Extra;

function product(r: z.infer<typeof record>, costs: boolean): CatalogueRow {
  if (!!r.storage_path !== !!r.storage_bucket || r.stock - r.reserved !== r.available) {
    throw Error("Incomplete catalogue row");
  }
  const imageUrl = r.storage_path && r.storage_bucket ? publicStorageUrl(r.storage_bucket, r.storage_path) : null;
  return {
    id: r.id, sku: r.sku, name: r.name, updatedAt: r.updated_at, slug: r.slug, ean: r.ean, itf14: r.itf14,
    brandName: r.brand, categoryName: r.category, categoryId: r.category_id, packSize: r.pack,
    price: r.price_tzs, offerPrice: r.offer_price_tzs, stock: r.stock, reserved: r.reserved,
    available: r.available, lowStockThreshold: r.threshold, visible: r.visible, hidden: !r.visible,
    lifecycle: r.lifecycle, featured: r.featured, bestSeller: r.best_seller,
    imageUrl, image: imageUrl ? { src: imageUrl, width: 800, height: 800 } : null,
    missingImage: !imageUrl, suspiciousPrice: r.price_tzs > 0 && r.price_tzs < 1000,
    description: "", syncIssue: false, ...(costs ? { missingCost: r.missing_cost } : {}),
  };
}

export function catalogueLoader(kind: CatalogueKind, costs: boolean): ListLoader<CatalogueRow, Extra> {
  return async ({ q, selected, sort, per, page, view, column }) => {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_catalogue_page", {
      p_list: kind, p_q: q.toLowerCase().replace(/\s/g, ""), p_sort: sort,
      p_filters: selected.filter, p_brands: selected.brand, p_categories: selected.category ?? [],
      p_page: page, p_per: per, p_view: view, p_column: column,
    });
    if (error) throw error;
    const { total, page: actual, counts, records, context, size, brands, categories, statuses } = envelope.parse(data);
    const ids: readonly string[] = lanes[kind];
    const board = view === "board";
    const range = pageRange(column ? counts[column] : total, board && !column ? 1 : page, per);
    if (actual !== range.page || ids.reduce((n, id) => n + counts[id], 0) !== total ||
        total > context || context > size || new Set(records.map(r => r.sku)).size !== records.length ||
        records.some(r => !ids.includes(r.lane) || (column && column !== r.lane))) {
      throw Error("Inconsistent catalogue totals");
    }
    const columns: CataloguePage["columns"] = {};
    const rows: CatalogueRow[] = [];
    if (board) {
      for (const id of column ? [column] : ids) {
        const group = records.filter(r => r.lane === id);
        if (group.length !== Math.min(per, counts[id] - (actual - 1) * per)) throw Error("Incomplete column");
        columns[id] = { total: counts[id], rows: group.map(r => product(r, costs)) };
      }
    } else {
      if (records.length !== Math.min(per, total - (actual - 1) * per)) throw Error("Incomplete page");
      rows.push(...records.map(r => product(r, costs)));
    }
    if (!costs) delete statuses["no-cost"];
    return { total, page: actual, rows, columns, context, size, brands, categories, statuses };
  };
}

const headers = { "Cache-Control": "private, no-store" };
export async function catalogueRecords(request: Request, kind: CatalogueKind) {
  try {
    const access = await authorize("products.view");
    if (!access.ok) return new Response(null, { status: access.reason === "signed_out" ? 401 : 403, headers });
    const costs = kind === "products" && can(access.staff.role, "products.editPricing");
    const params = new URL(request.url).searchParams;
    const controls = catalogueControls(kind, await adminCopy(), requestedChoices(params), costs);
    const state = parseList(params, controls.facets, controls.sorts);
    const column = lanes[kind].find(id => id === params.get("column"));
    if (params.has("column") && (!column || state.view !== "board")) return new Response(null, { status: 400, headers });
    return Response.json(await catalogueLoader(kind, costs)({ ...state, column }), { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
