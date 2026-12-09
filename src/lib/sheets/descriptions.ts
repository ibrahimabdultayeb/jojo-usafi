import "server-only";

import type { getServiceRoleSupabase } from "@/lib/supabase/admin";

type Service = ReturnType<typeof getServiceRoleSupabase>;
export type DescriptionLocale = "en" | "sw";

/**
 * Both lookups and updates are scoped to product + locale. SW names are English
 * placeholders, never translations. Empty SW cells are no-ops, not deletions.
 * Errors propagate so a failed write cannot be reported as applied.
 */
export async function writeDescription(
  db: Service,
  productId: string,
  sku: string,
  description: string | null,
  locale: DescriptionLocale = "en",
  displayName?: string,
): Promise<void> {
  if (locale === "sw" && !description?.trim()) return;

  const { data: existing, error: readError } = await db
    .from("product_content")
    .select("product_id")
    .eq("product_id", productId)
    .eq("locale", locale)
    .maybeSingle();
  if (readError) throw new Error(readError.message);

  let name = displayName;
  if ((!existing || locale === "sw") && name === undefined) {
    const { data: product, error } = await db.from("products")
      .select("display_name").eq("id", productId).single();
    if (error) throw new Error(error.message);
    name = product?.display_name ?? sku;
  }

  const { error } = existing
    ? await db.from("product_content")
      .update(locale === "sw" ? { description, name } : { description })
      .eq("product_id", productId).eq("locale", locale)
    : await db.from("product_content").insert({
      product_id: productId, locale, name: name ?? sku, description,
    });
  if (error) throw new Error(error.message);
}
