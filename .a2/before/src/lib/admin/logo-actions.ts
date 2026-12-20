"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "./authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";
import { publicStorageUrl } from "@/lib/supabase/public";
import { inspectLogo, logoPath } from "./logo";

/**
 * Adding, replacing and removing the shop logo.
 *
 * The bytes come to the server first (never straight from a browser to
 * Storage), are read and refused or accepted by `inspectLogo`, and are stored
 * under a content-addressed path in the existing `site-content` bucket. The
 * `media_assets` row is recorded with the service role (after `authorize`); the
 * pointer on `shop_settings` is set by `jojo_set_shop_logo`, which lets an Owner
 * OR a Manager do it and writes the audit event itself.
 *
 * Removing only clears the pointer. The file and its record stay, so a logo
 * removed by mistake is put back by uploading the same picture again.
 */

const BUCKET = "site-content";

export interface LogoResult {
  readonly ok: boolean;
  readonly message: string;
  /** Present after a successful upload; null after a removal. */
  readonly logoUrl?: string | null;
  /** The settings version after the change, so the next save is not "stale". */
  readonly updatedAt?: string;
}

const failed = (message: string): LogoResult => ({ ok: false, message });

function refresh() {
  revalidateTag("catalogue");
  revalidatePath("/", "layout");
  revalidatePath("/admin/more/settings");
}

export async function uploadLogoAction(form: FormData): Promise<LogoResult> {
  const auth = await authorize("settings.logo");
  if (!auth.ok) return failed(auth.message);

  const file = form.get("file");
  if (!(file instanceof File)) return failed("Choose a picture first.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const inspection = inspectLogo(bytes);
  if (!inspection.ok) return failed(inspection.problem);
  const facts = inspection.facts;
  const path = logoPath(facts);

  const db = getServiceRoleSupabase();

  // The same picture twice is the same file: reuse its record rather than
  // storing it again.
  const existing = await db
    .from("media_assets")
    .select("id")
    .eq("storage_bucket", BUCKET)
    .eq("storage_path", path)
    .maybeSingle();
  if (existing.error) return failed("Could not check existing logos. Please try again.");

  let mediaId = existing.data?.id ?? null;
  let uploaded = false;

  if (!mediaId) {
    const stored = await db.storage.from(BUCKET).upload(path, bytes, {
      contentType: facts.mime,
      upsert: false,
      cacheControl: "31536000",
    });
    // An object already at this path with no record is the same bytes by
    // construction (the path is the hash); carry on and record it.
    const already = stored.error && /exists|duplicate/i.test(stored.error.message);
    if (stored.error && !already) return failed(`The logo could not be stored: ${stored.error.message}`);
    uploaded = !stored.error;

    const asset = await db
      .from("media_assets")
      .insert({
        storage_bucket: BUCKET,
        storage_path: path,
        mime_type: facts.mime,
        width: facts.width,
        height: facts.height,
        byte_size: facts.bytes,
        checksum: facts.checksum,
        source_filename: file.name.slice(0, 200),
        alt_text: "Jojo Usafi logo",
      })
      .select("id")
      .single();

    if (asset.error) {
      if (uploaded) await db.storage.from(BUCKET).remove([path]).catch(() => undefined);
      return failed(`The logo could not be recorded: ${asset.error.message}`);
    }
    mediaId = asset.data.id;
  }

  const supabase = await getServerSupabase();
  const { data: updatedAt, error } = await supabase.rpc("jojo_set_shop_logo", { p_media_id: mediaId });
  if (error) return failed("The logo was stored but could not be set. Please try again.");

  refresh();
  return { ok: true, message: "Logo saved. It now shows on the website.", logoUrl: publicStorageUrl(BUCKET, path), updatedAt };
}

export async function removeLogoAction(): Promise<LogoResult> {
  const auth = await authorize("settings.logo");
  if (!auth.ok) return failed(auth.message);

  const supabase = await getServerSupabase();
  const { data: updatedAt, error } = await supabase.rpc("jojo_set_shop_logo", { p_media_id: null });
  if (error) return failed("The logo could not be removed. Please try again.");

  refresh();
  return { ok: true, message: "Logo removed. The website shows the JOJO USAFI wordmark again.", logoUrl: null, updatedAt };
}
