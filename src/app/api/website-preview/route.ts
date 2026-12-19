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
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("mode");
  const lang = request.nextUrl.searchParams.get("lang") === "sw" ? "sw" : "en";
  const to = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    return NextResponse.redirect(url);
  };

  const draft = await draftMode();

  if (mode === "off") {
    draft.disable();
    return to("/admin/more/website");
  }

  const auth = await authorize("website.manage");
  if (!auth.ok) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/sign-in";
    url.search = `?next=${encodeURIComponent("/admin/more/website")}`;
    return NextResponse.redirect(url);
  }

  draft.enable();
  return to(lang === "sw" ? "/sw" : "/");
}
