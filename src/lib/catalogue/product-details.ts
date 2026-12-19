import type { Locale } from "@/lib/i18n";
import type { ProductContentRow } from "@/lib/supabase/types";
import { getPublicSupabase } from "@/lib/supabase/public";

export type ProductDetails = Pick<ProductContentRow, "benefits" | "directions" | "safety">;

/** Per-product read for the detail page. Never infer safety instructions from other copy. */
export async function getProductDetails(productId: string, locale: Locale): Promise<ProductDetails | null> {
  const { data, error } = await getPublicSupabase().from("product_content")
    .select("benefits,directions,safety")
    .eq("product_id", productId).eq("locale", locale).maybeSingle();
  if (error) throw new Error("Product details unavailable");
  return data;
}
