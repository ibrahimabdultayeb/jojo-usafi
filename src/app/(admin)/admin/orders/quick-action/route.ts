import { advanceOrderAction } from "@/lib/admin/actions";

// A small same-origin POST can use fetch keepalive during document teardown.
// Staff authorisation, state-machine checks and revalidation stay in the action.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  // Next normalises loopback IPs to localhost in request.url. Preserve the actual Host.
  const expected = new URL(request.url).protocol + "//" + request.headers.get("host");
  if (!origin || expected !== origin ||
      request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id) ||
      (body.target !== "preparing" && body.target !== "out_for_delivery")) {
    return new Response(null, { status: 400 });
  }
  const result = await advanceOrderAction(body.id, body.target);
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
