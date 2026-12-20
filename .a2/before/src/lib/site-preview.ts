import { draftMode } from "next/headers";

/**
 * Staff-only preview of the unpublished Website draft.
 *
 * TWO LOCKS, AND BOTH MUST OPEN.
 *
 *   1. Next's draft-mode cookie — set only by `/api/website-preview`, which
 *      first checks that the caller is signed-in staff allowed to manage the
 *      website. The cookie is httpOnly and signed by Next.
 *   2. On every read, the caller's own session must STILL be that staff member,
 *      and the draft is read through that session. `site_content_drafts` admits
 *      only an Owner under Row Level Security, so even a copied cookie in a
 *      stranger's browser reads nothing.
 *
 * A visitor without the cookie costs one cheap cookie check and nothing else,
 * so the storefront keeps its caching. The heavy imports are loaded only when
 * the cookie is present.
 */

export type PreviewState = { active: false } | { active: true; hasDraft: boolean; draft: Record<string, unknown> | null };

export async function getPreviewState(): Promise<PreviewState> {
  const mode = await draftMode();
  if (!mode.isEnabled) return { active: false };

  const [{ authorize }, { getServerSupabase }] = await Promise.all([
    import("@/lib/admin/authorize"),
    import("@/lib/supabase/server"),
  ]);

  const auth = await authorize("website.manage");
  if (!auth.ok) return { active: false };

  const supabase = await getServerSupabase();
  const { data } = await supabase.from("site_content_drafts").select("content").eq("id", true).maybeSingle();
  const draft = data && data.content && typeof data.content === "object" && !Array.isArray(data.content)
    ? (data.content as Record<string, unknown>)
    : null;
  return { active: true, hasDraft: draft !== null, draft };
}
