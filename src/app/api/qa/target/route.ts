import { NextResponse, type NextRequest } from "next/server";
import { targetAttestation } from "@/lib/qa/target-attestation";

/**
 * `GET /api/qa/target` — the server states which database it is configured for.
 *
 * Consumed only by the shared-data test gates before they are allowed to write
 * (see `scripts/lib/target-verify.mjs`). Staging only: anywhere else the route
 * answers 404 and reveals nothing. Never cached and never redirected — the
 * verifier compares the final URL byte for byte.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

export function GET(request: NextRequest) {
  const attestation = targetAttestation(
    {
      APP_ENV: process.env.APP_ENV,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    },
    new URL(request.url).origin,
  );
  if (!attestation) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json(attestation, { headers: NO_STORE });
}
