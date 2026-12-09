import type { MetadataRoute } from "next";
import { getPublicSupabase } from "@/lib/supabase/public";
import { isStaging } from "@/lib/environment";
import { siteOrigin } from "@/lib/seo/origin";
import { resolveSitemap, type SitemapMemo, type SlugsResult } from "@/lib/seo/sitemap";

/**
 * What a search engine should look at, once there is a shop to look at.
 *
 * WHAT IS IN IT: the homepage, the shop, the contact page, and one page per
 * PUBLISHED product — in both languages, each entry listing every language
 * version plus `x-default`, using the same hreflang codes as the HTML
 * (`hreflangAlternates` in `src/lib/i18n/config.ts`).
 *
 * WHAT IS DELIBERATELY NOT IN IT, and why each one:
 *
 *   /admin            the back office; also carries an `X-Robots-Tag`
 *   /cart /checkout   utility shells, `noindex` (src/lib/seo/robots-policy.ts)
 *   /track-order      a lookup form whose results are private by construction
 *   /api/*            machines only
 *   withheld products `product_shelf` IS the definition of public, so a product
 *                     that is not on it is not in here either. There is no
 *                     second list to drift.
 *
 * ON STAGING IT IS EMPTY, and the database is not read. A sitemap is a positive
 * invitation; a staging host must not hand out the addresses of a shop that is
 * not open. Empty, rather than absent, so the route is exercised by the same
 * code path production will use.
 *
 * ON CATALOGUE FAILURE it is never a healthy-looking partial list — see
 * `resolveSitemap` in `src/lib/seo/sitemap.ts` (last complete result, else fail).
 */

/** Ten minutes. The shelf itself is cached for five. */
export const revalidate = 600;

/** This instance's last complete sitemap. ISR keeps the durable copy. */
const memo: SitemapMemo = { value: null, base: null };

async function loadPublishedSlugs(): Promise<SlugsResult> {
  // `product_shelf` decides what is public. Reading anything else here would be
  // a second definition of "published" that could disagree with the storefront.
  const { data, error } = await getPublicSupabase()
    .from("product_shelf")
    .select("slug")
    .order("sku");

  if (error) return { ok: false, reason: error.message || "query error" };
  if (!Array.isArray(data)) return { ok: false, reason: "no rows array returned" };
  return { ok: true, slugs: data.map((row) => row.slug).filter((slug): slug is string => Boolean(slug)) };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staging = isStaging();
  return resolveSitemap({
    staging,
    // Only resolved off staging: staging never needs (or has) a chosen domain.
    base: staging ? "" : siteOrigin().base,
    loadSlugs: loadPublishedSlugs,
    memo,
  });
}
