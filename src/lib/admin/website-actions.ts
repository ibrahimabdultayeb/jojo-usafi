"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { columnLabel, contentToDraft, hrefProblem } from "./website-draft";
import type { WebsiteContent } from "./settings";
import { adminCopy } from "./locale";
import { fill } from "@/lib/i18n";

/** The Website messages in the admin's language (ADMIN-I18N). */
async function websiteCopy() {
  return (await adminCopy()).admin.website;
}

/**
 * The Website page: save a draft, throw it away, publish it.
 *
 * NOTHING HERE TOUCHES WHAT CUSTOMERS SEE EXCEPT `publishWebsiteAction`.
 * Saving writes `site_content_drafts`, which the storefront cannot read; only
 * publishing copies it over `shop_settings`, in one database transaction that
 * also writes the audit event (who, when, which fields).
 *
 * Every action authorises first, then calls a database function that checks
 * the Owner role again — the website is the Owner's, by policy.
 *
 * `version` is the draft's `edited_at` as last seen by this screen (null when
 * the screen believes there is no draft). The database refuses to save,
 * discard or publish a draft that has moved on, so two people cannot silently
 * overwrite each other and nobody publishes something they did not preview.
 */

export interface WebsiteDraftResult {
  readonly ok: boolean;
  readonly message: string;
  readonly version?: string | null;
  readonly changed?: string[];
}

const failed = (message: string): WebsiteDraftResult => ({ ok: false, message });

export async function saveWebsiteDraftAction(
  content: WebsiteContent,
  version: string | null,
): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);
  const t = await websiteCopy();

  // `hrefProblem` keeps the English rule; the person reads it in their language.
  if (hrefProblem(content.heroCtaHref)) return failed(t.hrefProblem);

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_save_website_draft", {
    p_content: contentToDraft(content),
    p_version: version,
  });

  if (error) return failed(t.saveFailed);
  if (!data) return failed(t.stale);

  revalidatePath("/admin/more/website");
  return { ok: true, message: t.saved, version: data };
}

export async function discardWebsiteDraftAction(version: string | null): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);
  const t = await websiteCopy();
  if (!version) return failed(t.noDraftDiscard);

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_discard_website_draft", { p_version: version });
  if (error) return failed(t.discardFailed);
  if (!data) return failed(t.stale);

  revalidatePath("/admin/more/website");
  return { ok: true, message: t.discarded, version: null };
}

export async function publishWebsiteAction(version: string | null): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);
  const t = await websiteCopy();
  if (!version) return failed(t.noDraftPublish);

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_publish_website_draft", { p_version: version });
  if (error) return failed(t.publishFailed);
  if (!data) return failed(t.draftMoved);

  // The storefront reads these through a cache; without this the homepage
  // stays on the old words for up to five minutes after "Published".
  revalidateTag("catalogue");
  revalidatePath("/", "layout");
  revalidatePath("/admin/more/website");

  // `changed` stays the English record; the message names the fields in the admin's language.
  const labels = data.map(columnLabel);
  const shown = data.map((column: string) => t.columns[column as keyof typeof t.columns] ?? columnLabel(column));
  return {
    ok: true,
    message: labels.length === 0 ? t.publishedNothing : fill(t.publishedLive, { labels: shown.join(", ") }),
    version: null,
    changed: labels,
  };
}
