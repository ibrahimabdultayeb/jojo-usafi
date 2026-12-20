import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/admin/authorize";

/**
 * Switch the staff-only website preview on or off.
 *
 *   /api/website-preview?mode=on&lang=sw   → preview on, open the Kiswahili homepage
 *   /api/website-preview?mode=off          → preview off, back to the Website page
 *
 * Turning it ON requires signed-in, active staff who may manage the website.
 * Anybody else is sent to sign in and no cookie is set. Turning it OFF needs
 * nothing: clearing a cookie grants no access. Drafts are protected a second
 * time on every read — see `src/lib/site-preview.ts`.
 *
 * REDIRECTS ARE RELATIVE ON PURPOSE. The preview cookie belongs to the address
 * the staff member used; an absolute redirect built from the server's own idea
 * of its host (often `localhost`) would send the browser to a different host
 * than the one holding the cookie, and the preview would silently show nothing.
 */
export const dynamic = "force-dynamic";

const go = (location: string) => new NextResponse(null, { status: 307, headers: { Location: location } });

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("mode");
  const lang = request.nextUrl.searchParams.get("lang") === "sw" ? "sw" : "en";

  const draft = await draftMode();

  if (mode === "off") {
    draft.disable();
    return go("/admin/more/website");
  }

  const auth = await authorize("website.manage");
  if (!auth.ok) return go(`/admin/sign-in?next=${encodeURIComponent("/admin/more/website")}`);

  draft.enable();
  return go(lang === "sw" ? "/sw" : "/");
}
