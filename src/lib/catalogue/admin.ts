import { allRows } from "@/lib/admin/pagination";
import "server-only";

import { getServerSupabase } from "@/lib/supabase/server";
import { getPublicSupabase, publicStorageUrl } from "@/lib/supabase/public";

/** Staff-only catalogue, read through the caller session and database RLS. */

export interface AdminCatalogueProduct {
  id: string;
  updatedAt?: string;
  sku: string;
  ean: string | null;
  itf14: string | null;
  slug: string;
  name: string;
  brandName: string;
  categoryName: string;
  packSize: string;
  price: number;
  offerPrice: number | null;
  stock: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  visible: boolean;
  lifecycle: string;
  imageUrl: string | null;
  /** The shapes the approved admin screens already read. Derived, never a second truth. */
  hidden: boolean;
  image: { src: string; width: number; height: number } | null;
  /** This catalogue reader does not load sync conflicts; use the sync workspace. */
  syncIssue: false;
  /** No approved photograph — the single largest reason a product is withheld. */
  missingImage: boolean;
  /** A price the catalogue build flagged as implausible. Never corrected here. */
  suspiciousPrice: boolean;
  featured: boolean;
  bestSeller: boolean;
  description: string;
  categoryId: string;
}

/** Below this, a TZS retail price cannot be genuine. Mirrors the catalogue build. */
const IMPLAUSIBLE_PRICE_TZS = 1000;

export interface AdminCatalogue {
  products: AdminCatalogueProduct[];
  /** True when the reader is staff and is therefore seeing withheld products too. */
  complete: boolean;
  totals: { all: number; visible: number; missingImage: number; suspicious: number };
}

export class CatalogueForbiddenError extends Error {
  constructor() { super("Staff catalogue access required"); this.name = "CatalogueForbiddenError"; }
}

export async function getAdminCatalogue(sku?: string): Promise<AdminCatalogue> {
  const supabase = await getServerSupabase();

  const { data: staffFlag, error: identityError } = await supabase.rpc("jojo_is_staff");
  if (identityError || (staffFlag !== true && staffFlag !== false)) {
    throw new Error("Could not verify catalogue access");
  }
  if (!staffFlag) throw new CatalogueForbiddenError();
  const stockColumns = "on_hand, reserved, available";

  const products = await allRows((from, to) => {
    const query = supabase
    .from("products")
    .select(
      `id, updated_at, sku, ean, itf14, slug, display_name, pack_size_label, price_tzs, offer_price_tzs,
       lifecycle, storefront_visible, low_stock_threshold, featured, best_seller, category_id,
       brands ( name ), categories ( name ),
       inventory ( ${stockColumns} ),
       product_media ( role, media_assets ( storage_bucket, storage_path ) )`,
    { count: "exact" });
    if (sku !== undefined) query.eq("sku", sku);
    return query.order("sku").order("id").range(from, to);
  });

  if (products.error) {
    throw new Error(`Could not read the catalogue: ${products.error.message}`);
  }

  // RLS can hide every row without an error. Check an independent anonymous
  // shelf and a head-only staff count before accepting an empty result.
  // Never substitute public rows or bypass the identity check above.
  if (!products.data) throw new Error("Could not read the catalogue");
  if (sku === undefined && products.data.length === 0) {
    const [shelf, total] = await Promise.all([
      getPublicSupabase().from("product_shelf").select("id", { count: "exact", head: true }),
      supabase.from("products").select("id", { count: "exact", head: true }),
    ]);
    if (shelf.error || total.error || shelf.count !== 0 || total.count !== 0) {
      throw new Error("Could not verify an empty catalogue");
    }
  }

  const rows: AdminCatalogueProduct[] = (products.data ?? []).map((row) => {
    // The relation may be returned as an array or object; its shape is stated
    // here rather than inferred from a template string.
    const stockRow = (Array.isArray(row.inventory) ? row.inventory[0] : row.inventory) as
      | { on_hand?: number; reserved?: number; available?: number | null }
      | null
      | undefined;
    const primary = (Array.isArray(row.product_media) ? row.product_media : [])
      .filter((m) => m.role === "primary")
      .map((m) => (Array.isArray(m.media_assets) ? m.media_assets[0] : m.media_assets))
      .find(Boolean);

    const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
    const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;

    return {
      id: row.id,
      updatedAt: row.updated_at,
      sku: row.sku,
      ean: row.ean,
      itf14: row.itf14,
      slug: row.slug,
      name: row.display_name,
      brandName: brand?.name ?? "",
      categoryName: category?.name ?? "",
      packSize: row.pack_size_label ?? "",
      price: row.price_tzs,
      offerPrice: row.offer_price_tzs,
      // Only verified staff reach this mapping; no public availability fallback.
      stock: stockRow?.on_hand ?? 0,
      reserved: stockRow?.reserved ?? 0,
      available: stockRow?.available ?? 0,
      lowStockThreshold: row.low_stock_threshold,
      visible: row.storefront_visible,
      lifecycle: row.lifecycle,
      imageUrl: primary ? publicStorageUrl(primary.storage_bucket, primary.storage_path) : null,
      hidden: !row.storefront_visible,
      image: primary
        ? { src: publicStorageUrl(primary.storage_bucket, primary.storage_path), width: 800, height: 800 }
        : null,
      syncIssue: false as const,
      missingImage: !primary,
      suspiciousPrice: row.price_tzs > 0 && row.price_tzs < IMPLAUSIBLE_PRICE_TZS,
      featured: row.featured,
      bestSeller: row.best_seller,
      // The Product Master carries a description for 1 of 201 rows, and the
      // column is not selected here — the editor shows an empty box, honestly.
      description: "",
      categoryId: row.category_id,
    };
  });

  return {
    products: rows,
    complete: true,
    totals: {
      all: rows.length,
      visible: rows.filter((p) => p.visible).length,
      missingImage: rows.filter((p) => p.missingImage).length,
      suspicious: rows.filter((p) => p.suspiciousPrice).length,
    },
  };
}
