/**
 * ADM-WEBSITE — draft isolation, publish, discard, permissions and the logo.
 *
 * LOCAL STACK ONLY. The migration (20261220110000) is not on the hosted
 * development project until the Lead applies it, so this suite runs only when
 * QA_DB_LOCAL=1 (set by `npm run test:db:local`).
 *
 * There is one real `shop_settings` row, so the whole website-and-logo part of
 * it is captured first and put back afterwards, and the restore is asserted.
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, serviceClient, signIn } from "./support";
import { EMAIL, ensureOwnerProfile } from "./fixtures";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { DRAFT_COLUMNS } from "@/lib/admin/website-draft";

const local = process.env.QA_DB_LOCAL === "1";
const db = serviceClient();

let owner: SupabaseClient<Database>;
let manager: SupabaseClient<Database>;
let staff: SupabaseClient<Database>;
let snapshot: Record<string, unknown>;
const createdMedia: string[] = [];

const RESTORE = [...DRAFT_COLUMNS, "logo_media_id"];

function draftOf(overrides: Record<string, string | boolean | null> = {}) {
  const base: Record<string, string | boolean | null> = {};
  for (const column of DRAFT_COLUMNS) {
    base[column] = column.startsWith("show_") || column === "promo_banner_visible" ? true : null;
  }
  return { ...base, ...overrides };
}

async function live() {
  const { data } = await db.from("shop_settings").select(RESTORE.join(", ")).eq("id", true).single().throwOnError();
  return data as unknown as Record<string, unknown>;
}

/** The service role may only read drafts, so clear one the way the Owner does. */
async function clearDraft() {
  const { data } = await db.from("site_content_drafts").select("edited_at").eq("id", true).maybeSingle().throwOnError();
  if (data) await owner.rpc("jojo_discard_website_draft", { p_version: data.edited_at }).throwOnError();
}

async function media(bucket: string, name: string) {
  const { data } = await db.from("media_assets").insert({
    storage_bucket: bucket, storage_path: `local-fixture/${name}-${Date.now()}.png`, mime_type: "image/png",
    width: 200, height: 80, byte_size: 1000, checksum: name + Date.now(),
  }).select("id").single().throwOnError();
  createdMedia.push(data!.id);
  return data!.id;
}

describe.runIf(local)("ADM-WEBSITE website draft", () => {
  beforeAll(async () => {
    await ensureOwnerProfile();
    owner = await signIn(EMAIL.owner);
    manager = await signIn(EMAIL.manager);
    staff = await signIn(EMAIL.staff);
    snapshot = await live();
    await clearDraft();
    // Live starts identical to the base draft, so a publish changes only what a test edits.
    await db.from("shop_settings").update({ ...draftOf({ announcement_en: "LIVE-BASELINE" }), logo_media_id: null }).eq("id", true).throwOnError();
  });

  afterAll(async () => {
    await clearDraft();
    await db.from("shop_settings").update(snapshot as never).eq("id", true);
    expect(await live(), "shop_settings was not restored").toEqual(snapshot);
    if (createdMedia.length) await db.from("media_assets").delete().in("id", createdMedia);
  });

  it("keeps a saved draft away from customers, the storefront row, managers and order staff", async () => {
    const stamp = await owner.rpc("jojo_save_website_draft", { p_content: draftOf({ announcement_en: "SECRET-DRAFT" }), p_version: null }).throwOnError();
    expect(stamp.data).toBeTruthy();

    expect((await anonClient().from("shop_settings").select("announcement_en").single().throwOnError()).data?.announcement_en).toBe("LIVE-BASELINE");
    expect((await anonClient().from("site_content_drafts").select("content")).data ?? []).toEqual([]);
    expect((await manager.from("site_content_drafts").select("content").throwOnError()).data).toEqual([]);
    expect((await staff.from("site_content_drafts").select("content").throwOnError()).data).toEqual([]);
    const seen = await owner.from("site_content_drafts").select("content, edited_by_label").single().throwOnError();
    expect((seen.data!.content as Record<string, unknown>).announcement_en).toBe("SECRET-DRAFT");
    expect(seen.data!.edited_by_label).toBeTruthy();
    await clearDraft();
  });

  it("allows no direct writes to the draft table from any signed-in role", async () => {
    for (const client of [owner, manager, staff]) {
      expect((await client.from("site_content_drafts").insert({ content: {} })).error).toBeTruthy();
    }
    expect((await anonClient().from("site_content_drafts").insert({ content: {} })).error).toBeTruthy();
  });

  it("refuses draft, publish and discard to everybody except the Owner", async () => {
    for (const client of [manager, staff, anonClient()]) {
      expect((await client.rpc("jojo_save_website_draft", { p_content: draftOf(), p_version: null })).error).toBeTruthy();
      expect((await client.rpc("jojo_publish_website_draft", { p_version: new Date().toISOString() })).error).toBeTruthy();
      expect((await client.rpc("jojo_discard_website_draft", { p_version: new Date().toISOString() })).error).toBeTruthy();
    }
    const rows = await db.from("site_content_drafts").select("id");
    expect(rows.data).toEqual([]);
  });

  it("rejects an invalid draft", async () => {
    const missing = draftOf();
    delete (missing as Record<string, unknown>).show_brands;
    for (const bad of [
      missing,
      draftOf({ hero_cta_href: "//evil.example" }),
      draftOf({ hero_cta_href: "https://evil.example" }),
      draftOf({ show_brands: "yes" as unknown as boolean }),
      draftOf({ announcement_en: "x".repeat(1001) }),
      { ...draftOf(), category_order: ["a"] },
    ]) {
      expect((await owner.rpc("jojo_save_website_draft", { p_content: bad, p_version: null })).error?.code).toBe("22023");
    }
  });

  it("detects a stale version when saving", async () => {
    const first = (await owner.rpc("jojo_save_website_draft", { p_content: draftOf({ announcement_en: "One" }), p_version: null }).throwOnError()).data!;
    expect((await owner.rpc("jojo_save_website_draft", { p_content: draftOf(), p_version: null }).throwOnError()).data).toBeNull();
    expect((await owner.rpc("jojo_save_website_draft", { p_content: draftOf(), p_version: "2020-01-01T00:00:00Z" }).throwOnError()).data).toBeNull();
    const second = (await owner.rpc("jojo_save_website_draft", { p_content: draftOf({ announcement_en: "Two" }), p_version: first }).throwOnError()).data!;
    expect(second).not.toBe(first);
    expect((await owner.rpc("jojo_save_website_draft", { p_content: draftOf(), p_version: first }).throwOnError()).data).toBeNull();
    await clearDraft();
  });

  it("discards a draft without touching the live row, and audits it", async () => {
    const version = (await owner.rpc("jojo_save_website_draft", { p_content: draftOf({ announcement_en: "TO-DISCARD" }), p_version: null }).throwOnError()).data!;
    expect((await owner.rpc("jojo_discard_website_draft", { p_version: "2020-01-01T00:00:00Z" }).throwOnError()).data).toBe(false);
    expect((await owner.rpc("jojo_discard_website_draft", { p_version: version }).throwOnError()).data).toBe(true);
    expect((await db.from("site_content_drafts").select("id")).data).toEqual([]);
    expect((await live()).announcement_en).toBe("LIVE-BASELINE");
    const audit = await db.from("audit_events").select("action, actor_label").eq("action", "website.draft.discard").order("occurred_at", { ascending: false }).limit(1).throwOnError();
    expect(audit.data?.[0]?.actor_label).toBeTruthy();
  });

  it("publishes only the previewed version, once, and records who changed what", async () => {
    const version = (await owner.rpc("jojo_save_website_draft", {
      p_content: draftOf({ announcement_en: "  PUBLISHED  ", show_brands: false, hero_heading_en: "   " }), p_version: null,
    }).throwOnError()).data!;

    const stale = await owner.rpc("jojo_publish_website_draft", { p_version: "2020-01-01T00:00:00Z" }).throwOnError();
    expect(stale.data).toBeNull();
    expect((await live()).announcement_en).toBe("LIVE-BASELINE");

    const published = await owner.rpc("jojo_publish_website_draft", { p_version: version }).throwOnError();
    expect(published.data).toEqual(["announcement_en", "show_brands"]);

    const now = await live();
    expect(now.announcement_en).toBe("PUBLISHED");
    expect(now.show_brands).toBe(false);
    expect(now.hero_heading_en).toBeNull();
    expect((await anonClient().from("shop_settings").select("announcement_en, show_brands").single().throwOnError()).data)
      .toEqual({ announcement_en: "PUBLISHED", show_brands: false });
    expect((await db.from("site_content_drafts").select("id")).data).toEqual([]);

    const audit = await db.from("audit_events").select("*").eq("action", "website.publish").order("occurred_at", { ascending: false }).limit(1).single().throwOnError();
    expect(audit.data.actor_type).toBe("staff");
    expect(audit.data.actor_label).toBeTruthy();
    expect(audit.data.actor_admin_id).toBeTruthy();
    expect(audit.data.changed_fields).toEqual(["announcement_en", "show_brands"]);
    expect(audit.data.before_data).toEqual({ announcement_en: "LIVE-BASELINE", show_brands: true });
    expect(audit.data.after_data).toEqual({ announcement_en: "PUBLISHED", show_brands: false });

    expect((await owner.rpc("jojo_publish_website_draft", { p_version: version }).throwOnError()).data).toBeNull();
  });
});

describe.runIf(local)("ADM-WEBSITE shop logo", () => {
  beforeAll(async () => {
    await ensureOwnerProfile();
    owner = await signIn(EMAIL.owner);
    manager = await signIn(EMAIL.manager);
    staff = await signIn(EMAIL.staff);
    snapshot = await live();
    await db.from("shop_settings").update({ logo_media_id: null }).eq("id", true).throwOnError();
  });

  afterAll(async () => {
    await db.from("shop_settings").update(snapshot as never).eq("id", true);
    if (createdMedia.length) await db.from("media_assets").delete().in("id", createdMedia);
  });

  it("lets an Owner or Manager set and remove the logo, and nobody else", async () => {
    const logo = await media("site-content", "logo");
    for (const client of [staff, anonClient()]) {
      expect((await client.rpc("jojo_set_shop_logo", { p_media_id: logo })).error).toBeTruthy();
    }
    expect((await live()).logo_media_id).toBeNull();

    expect((await manager.rpc("jojo_set_shop_logo", { p_media_id: logo }).throwOnError()).data).toBeTruthy();
    expect((await live()).logo_media_id).toBe(logo);
    expect((await owner.rpc("jojo_set_shop_logo", { p_media_id: null }).throwOnError()).data).toBeTruthy();
    expect((await live()).logo_media_id).toBeNull();
    await owner.rpc("jojo_set_shop_logo", { p_media_id: logo }).throwOnError();
  });

  it("makes only the chosen logo readable by the public storefront", async () => {
    const logo = await media("site-content", "logo-a");
    const other = await media("site-content", "other-asset");
    await manager.rpc("jojo_set_shop_logo", { p_media_id: logo }).throwOnError();
    const anon = anonClient();
    expect((await anon.from("media_assets").select("id").eq("id", logo).throwOnError()).data).toHaveLength(1);
    expect((await anon.from("media_assets").select("id").eq("id", other).throwOnError()).data).toEqual([]);
    await manager.rpc("jojo_set_shop_logo", { p_media_id: null }).throwOnError();
    expect((await anon.from("media_assets").select("id").eq("id", logo).throwOnError()).data).toEqual([]);
  });

  it("refuses a picture from another bucket, and audits each change", async () => {
    const product = await media("product-media", "product-photo");
    expect((await manager.rpc("jojo_set_shop_logo", { p_media_id: product })).error?.code).toBe("22023");
    const logo = await media("site-content", "logo-b");
    await manager.rpc("jojo_set_shop_logo", { p_media_id: logo }).throwOnError();
    await manager.rpc("jojo_set_shop_logo", { p_media_id: null }).throwOnError();
    const audit = await db.from("audit_events").select("action, before_data, after_data, actor_label")
      .in("action", ["settings.logo.set", "settings.logo.remove"]).order("occurred_at", { ascending: false }).limit(2).throwOnError();
    expect(audit.data?.map((row) => row.action)).toEqual(["settings.logo.remove", "settings.logo.set"]);
    expect(audit.data?.[1].after_data).toEqual({ logo_media_id: logo });
    expect(audit.data?.[0].before_data).toEqual({ logo_media_id: logo });
    expect(audit.data?.[0].actor_label).toBeTruthy();
  });
});
