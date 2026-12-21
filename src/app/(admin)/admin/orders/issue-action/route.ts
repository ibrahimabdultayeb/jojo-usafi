import { resolveIssue } from "@/lib/admin/resolve-issue";

// The order page resolves an issue after a five-second Undo. Like quick-action,
// a small same-origin POST can use fetch keepalive if the page is leaving.
// Staff authorisation and the "still open" check stay in resolveIssue.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  // Next normalises loopback IPs to localhost in request.url. Preserve the actual Host.
  const expected = new URL(request.url).protocol + "//" + request.headers.get("host");
  if (!origin || expected !== origin ||
      request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id)) {
    return new Response(null, { status: 400 });
  }
  const message = await resolveIssue(body.id);
  return Response.json({ ok: !message, message }, { status: message ? 409 : 200 });
}
