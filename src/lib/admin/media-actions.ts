"use server";

import { createHash } from "node:crypto";
import { allRows } from "./pagination";
import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "./authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { inspectImage, productMediaPath } from "./media";
import { adminCopy } from "./locale";
import { fill } from "@/lib/i18n";

/**
 * Putting a photograph on a product.
 *
 * THE BYTES NEVER GO STRAIGHT TO STORAGE FROM A BROWSER. A signed upload URL
 * would be simpler and is the wrong shape here: it hands the browser the right
 * to write a file this server has not seen, so every rule in `media.ts` — the
 * format, the size, the shape, the path — would be advice rather than a
 * boundary. The file comes here first, is read, and is refused or stored.
 *
 * FOUR THINGS HAPPEN, IN THIS ORDER, AND THE ORDER IS THE POINT
 *
 *   1. authorize()      — is this person allowed to touch products at all
 *   2. inspectImage()   — is this actually a product photograph
 *   3. Storage          — write the bytes at a path this server decided
 *   4. the database     — record the asset and point the product at it
 *
 * If step 4 fails the file is removed again, so a failed upload cannot leave a
 * photograph in the bucket that no product knows about.
 *
 * WHAT IT DELIBERATELY DOES NOT DO
 *
 * It does not publish anything. `product_shelf` decides what a shopper sees —
 * active, storefront_visible, and a primary image — and this only ever supplies
 * the third. A product whose price is still blocked, or whose lifecycle is
 * draft, gains a photograph and stays exactly as invisible as it was.
 */

export interface MediaResult {
  readonly ok: boolean;
  readonly message: string;
}

const failed = (message: string): MediaResult => ({ ok: false, message });
const done = (message: string): MediaResult => ({ ok: true, message });

/** The bucket every product photograph lives in. Never taken from a caller. */
const BUCKET = "product-media";

/**
 * Refresh everything that could be showing this product.
 *
 * The shelf is cached for five minutes under the `catalogue` tag, so without
 * this a photograph uploaded now appears up to five minutes later — which reads
 * as "the upload did not work" and produces a second upload.
 */
function refresh(slug: string | null) {
  revalidateTag("catalogue");
  revalidatePath("/admin/products", "page");
  revalidatePath("/", "layout");
  if (slug) {
    revalidatePath(`/product/${slug}`);
    revalidatePath(`/sw/product/${slug}`);
  }
}

export async function uploadProductImageAction(
  sku: string,
  form: FormData,
): Promise<MediaResult> {
  const auth = await authorize("products.editVisibility");
  if (!auth.ok) return failed(auth.message);
  const m = (await adminCopy()).admin.media;

  const file = form.get("file");
  if (!(file instanceof File)) return failed(m.choose);

  const bytes = new Uint8Array(await file.arrayBuffer());

  // Read the file rather than believe it. `file.type` and `file.name` are both
  // supplied by the browser and neither is evidence of anything.
  const inspection = inspectImage(bytes, (await adminCopy()).admin.image);
  if (!inspection.ok) return failed(inspection.problem);
  const facts = inspection.facts;

  const db = getServiceRoleSupabase();

  const { data: product, error: productError } = await db
    .from("products")
    .select("id, sku, slug, display_name")
    .eq("sku", sku.toUpperCase())
    .maybeSingle();

  if (productError) return failed(m.loadFailed);
  if (!product) return failed(m.notInCatalogue);

  /*
   * THE SAME PICTURE TWICE IS NOT AN UPLOAD.
   *
   * A checksum of the exact bytes. Uploading a photograph that is already on
   * this product is almost always a double-click or an impatient second press,
   * and storing it again would leave two identical files and an orphan the
   * moment the product points at one of them.
   */
  const checksum = createHash("sha256").update(bytes).digest("hex");

  const { data: alreadyHere, error: mediaError } = await allRows((from, to) => db
    .from("product_media")
    .select("id, role, media_assets ( checksum )", { count: "exact" })
    .eq("product_id", product.id).order("id").range(from, to));

  if (mediaError || !alreadyHere) return failed(m.checkFailed);

  const duplicate = (alreadyHere ?? []).find((row) => {
    const asset = Array.isArray(row.media_assets) ? row.media_assets[0] : row.media_assets;
    return asset?.checksum === checksum;
  });

  if (duplicate) {
    return failed(m.same);
  }

  /* ------------------------------------------------------ 3. the bytes */

  const path = productMediaPath(product.sku, facts.format);

  const stored = await db.storage.from(BUCKET).upload(path, bytes, {
    contentType: facts.mime,
    // Never overwrite. The path carries a timestamp, so a collision would mean
    // something is wrong that silently replacing a file would hide.
    upsert: false,
    cacheControl: "31536000",
  });

  if (stored.error) return failed(fill(m.notStored, { error: stored.error.message }));

  /* --------------------------------------------------- 4. the database */

  const asset = await db
    .from("media_assets")
    .insert({
      storage_bucket: BUCKET,
      storage_path: path,
      mime_type: facts.mime,
      width: facts.width,
      height: facts.height,
      byte_size: facts.bytes,
      checksum,
      source_filename: file.name.slice(0, 200),
      alt_text: product.display_name,
    })
    .select("id")
    .single();

  if (asset.error) {
    // Put the bucket back the way it was. A file no row points at is an orphan
    // somebody has to find later.
    const cleanup = await db.storage.from(BUCKET).remove([path]).catch(() => ({ error: { message: "Cleanup unavailable" } }));
    return failed(cleanup.error ? m.recordCleanup : fill(m.notRecorded, { error: asset.error.message }));
  }

  // Repoint the existing primary in one statement: a rejected replacement
  // must leave the old photograph attached. Never delete it before inserting.
  const previous = alreadyHere.find(row => row.role === "primary");
  const link = previous
    ? await db.from("product_media").update({ media_id: asset.data.id })
        .eq("id", previous.id).select("id").single()
    : await db.from("product_media").insert({
        product_id: product.id,
        media_id: asset.data.id,
        role: "primary",
        sort_priority: 0,
      }).select("id").single();

  if (link.error) {
    const cleanup = await db.from("media_assets").delete().eq("id", asset.data.id);
    // Do not remove bytes if the database still references them.
    if (cleanup.error) return failed(m.attachAsset);
    const removed = await db.storage.from(BUCKET).remove([path]).catch(() => ({ error: { message: "Cleanup unavailable" } }));
    return failed(removed.error ? m.attachCleanup : fill(m.notAttached, { error: link.error.message }));
  }

  const { error: auditError } = await db.from("audit_events").insert({
    action: "product.media.upload",
    entity_table: "product_media",
    entity_id: product.id,
    entity_key: product.sku,
    actor_type: "staff",
    actor_admin_id: auth.staff.adminId,
    actor_label: auth.staff.name,
    after_data: {
      width: facts.width,
      height: facts.height,
      format: facts.format,
      bytes: facts.bytes,
      path,
      checksum,
    },
  });

  refresh(product.slug);
  if (auditError) return failed(m.auditSaved);

  /*
   * WHETHER IT IS NOW PUBLIC IS THE DATABASE'S ANSWER, NOT THIS FUNCTION'S.
   *
   * `product_shelf` is the single definition, and asking it is the only way to
   * be sure — recomputing the rule here would be a second opinion that could
   * drift. It also means the message is honest about EP01-A01: a photograph
   * does not unblock a price nobody has confirmed.
   */
  const { data: onShelf, error: shelfError } = await db.from("product_shelf").select("sku").eq("id", product.id);
  if (shelfError || !onShelf) return done(m.savedUnchecked);
  const isPublic = (onShelf ?? []).length > 0;

  return done(fill(isPublic ? m.savedLive : m.savedHeld, { sku: product.sku }));
}

/**
 * Take a photograph off a product.
 *
 * The link goes; the file and its `media_assets` row stay. That is deliberate:
 * a photograph removed by mistake is then put back by pointing at it again,
 * and an image that has ever been on the storefront is part of what the shop
 * showed people. The orphan report lists anything left behind, so nothing goes
 * quietly missing.
 */
export async function removeProductImageAction(sku: string): Promise<MediaResult> {
  const auth = await authorize("products.editVisibility");
  if (!auth.ok) return failed(auth.message);
  const m = (await adminCopy()).admin.media;

  const db = getServiceRoleSupabase();

  const { data: product, error: productError } = await db
    .from("products")
    .select("id, sku, slug")
    .eq("sku", sku.toUpperCase())
    .maybeSingle();

  if (productError) return failed(m.loadFailed);
  if (!product) return failed(m.notInCatalogue);

  const { data: removed, error } = await db
    .from("product_media")
    .delete()
    .eq("product_id", product.id)
    .eq("role", "primary")
    .select("id");

  if (error) return failed(fill(m.notRemoved, { error: error.message }));
  if (!removed || removed.length === 0) return failed(m.nothingToRemove);

  const { error: auditError } = await db.from("audit_events").insert({
    action: "product.media.remove",
    entity_table: "product_media",
    entity_id: product.id,
    entity_key: product.sku,
    actor_type: "staff",
    actor_admin_id: auth.staff.adminId,
    actor_label: auth.staff.name,
    after_data: { removed: removed.length },
  });

  refresh(product.slug);

  if (auditError) return failed(m.auditRemoved);

  return done(fill(m.removed, { sku: product.sku }));
}
