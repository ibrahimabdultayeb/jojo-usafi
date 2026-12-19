"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { columnLabel, contentToDraft, hrefProblem } from "./website-draft";
import type { WebsiteContent } from "./settings";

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
const STALE = "Someone else changed this draft — reload to see their changes.";

export async function saveWebsiteDraftAction(
  content: WebsiteContent,
  version: string | null,
): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);

  const problem = hrefProblem(content.heroCtaHref);
  if (problem) return failed(problem);

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_save_website_draft", {
    p_content: contentToDraft(content),
    p_version: version,
  });

  if (error) return failed("The draft could not be saved. Check your connection and try again.");
  if (!data) return failed(STALE);

  revalidatePath("/admin/more/website");
  return { ok: true, message: "Draft saved. The website has not changed yet.", version: data };
}

export async function discardWebsiteDraftAction(version: string | null): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);
  if (!version) return failed("There is no draft to discard.");

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_discard_website_draft", { p_version: version });
  if (error) return failed("The draft could not be discarded. Please try again.");
  if (!data) return failed(STALE);

  revalidatePath("/admin/more/website");
  return { ok: true, message: "Draft discarded. The page shows what is live.", version: null };
}

export async function publishWebsiteAction(version: string | null): Promise<WebsiteDraftResult> {
  const auth = await authorize("website.manage");
  if (!auth.ok) return failed(auth.message);
  if (!version) return failed("There is no draft to publish.");

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("jojo_publish_website_draft", { p_version: version });
  if (error) return failed("It could not be published. Nothing on the website changed. Please try again.");
  if (!data) return failed("The draft changed since you last looked. Reload, preview it again, then publish.");

  // The storefront reads these through a cache; without this the homepage
  // stays on the old words for up to five minutes after "Published".
  revalidateTag("catalogue");
  revalidatePath("/", "layout");
  revalidatePath("/admin/more/website");

  const labels = data.map(columnLabel);
  return {
    ok: true,
    message: labels.length === 0
      ? "Published. The draft matched what was already live, so nothing changed."
      : `Published. Now live: ${labels.join(", ")}.`,
    version: null,
    changed: labels,
  };
}
