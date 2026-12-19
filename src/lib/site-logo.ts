import { unstable_cache } from "next/cache";
import { getPublicSupabase, publicStorageUrl } from "@/lib/supabase/public";

/**
 * The shop logo the Owner or a Manager uploaded, as the storefront reads it.
 *
 * Null means "none uploaded", and the header and footer then draw the built-in
 * JOJO USAFI logo exactly as before. Anything unreadable is also null: a logo
 * that cannot be fetched must never take the header down with it.
 *
 * Read as an anonymous visitor, so the database's own rule decides — only the
 * asset that `shop_settings.logo_media_id` points at is publicly readable.
 * Cached under the `catalogue` tag, which uploading or removing a logo drops.
 */
export interface SiteLogo {
  readonly url: string;
  readonly width: number | null;
  readonly height: number | null;
}

const loadLogo = unstable_cache(
  async (): Promise<SiteLogo | null> => {
    const supabase = getPublicSupabase();
    const settings = await supabase.from("shop_settings").select("logo_media_id").eq("id", true).maybeSingle();
    const id = settings.data?.logo_media_id;
    if (settings.error || !id) return null;

    const asset = await supabase
      .from("media_assets")
      .select("storage_bucket, storage_path, width, height")
      .eq("id", id)
      .maybeSingle();
    if (asset.error || !asset.data) return null;

    return {
      url: publicStorageUrl(asset.data.storage_bucket, asset.data.storage_path),
      width: asset.data.width,
      height: asset.data.height,
    };
  },
  ["site-logo"],
  { revalidate: 300, tags: ["catalogue"] },
);

export async function getSiteLogo(): Promise<SiteLogo | null> {
  try {
    return await loadLogo();
  } catch {
    return null;
  }
}
