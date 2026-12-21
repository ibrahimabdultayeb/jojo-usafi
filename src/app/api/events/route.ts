import { after } from "next/server";
import { z } from "zod";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { searchLabel } from "@/lib/analytics/search";
import { isAutomatedAgent } from "@/lib/analytics/automation";
import { campaignLabel } from "@/lib/analytics/campaign";

const path = z.enum(["/", "/shop", "/contact", "/track-order", "/checkout", "/cart", "/product"]);
const sku = z.string().regex(/^[A-Z0-9][A-Z0-9._-]{1,47}$/);
const base = z.object({ path, locale: z.enum(["en", "sw"]) }).strict();
const event = z.discriminatedUnion("event", [
  base.extend({ event: z.literal("session_start") }),
  base.extend({ event: z.literal("page_view"), sku: sku.optional() }),
  base.extend({ event: z.literal("product_view"), path: z.literal("/product"), sku }),
  base.extend({ event: z.literal("search"), path: z.literal("/shop"),
    search_query: z.string().transform(searchLabel).nullable(), search_results: z.number().int().min(0).max(1000000) }),
  base.extend({ event: z.literal("cart_add"), sku, quantity: z.number().int().min(1).max(99) }),
  base.extend({ event: z.literal("cart_remove"), sku, quantity: z.number().int().min(1).max(99) }),
  base.extend({ event: z.literal("checkout_start"), path: z.literal("/checkout") }),
  base.extend({ event: z.literal("order_placed"), path: z.literal("/checkout"), order_id: z.string().uuid() }),
]);
const batch = z.object({
  session_id: z.string().regex(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/),
  source: z.enum(["direct", "search", "social", "referral", "campaign"]),
  device: z.enum(["mobile", "tablet", "desktop"]),
  // Tagged link (S0c): only a label from the fixed list is forwarded; anything else is "other".
  campaign: z.string().max(64).transform(campaignLabel).optional(),
  events: z.array(event).min(1).max(20),
}).strict();

// Bound actual bytes even if Content-Length is missing or incorrect.
async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(4096);
  let used = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value.length > bytes.length - used) {
      void reader.cancel().catch(() => {});
      return null;
    }
    bytes.set(value, used);
    used += value.length;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used)));
}

const empty = () => new Response(null, { status: 204 });
export async function POST(request: Request) {
  const h = request.headers;
  // Next may normalise the request URL to a server-local hostname. A browser
  // sends its actual authority (including the port) in Host and Origin.
  const url = new URL(request.url);
  const origin = url.protocol + "//" + (h.get("host") ?? url.host);
  // The User-Agent only decides here. It is never stored or forwarded.
  if (isAutomatedAgent(h.get("user-agent")) ||
    h.get("dnt") === "1" || h.get("sec-gpc") === "1" || h.get("save-data") === "on" ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin") ||
    (h.has("origin") && h.get("origin") !== origin) ||
    h.get("content-type")?.split(";")[0].trim() !== "application/json" ||
    Number(h.get("content-length")) > 4096) return empty();
  try {
    const parsed = batch.safeParse(await readBody(request));
    if (!parsed.success) return empty();
    const { session_id, source, device, events, campaign } = parsed.data;
    // A visit that landed on a tagged link is a campaign visit, whatever else it says.
    const args = { p_session_id: session_id, p_source: campaign ? "campaign" : source, p_device: device, p_events: events };
    after(async () => {
      try {
        // The database enforces both quotas across all server instances.
        const db = getServiceRoleSupabase();
        const { error } = await db.rpc("jojo_ingest_web_events", campaign ? { ...args, p_campaign: campaign } : args)
          .abortSignal(AbortSignal.timeout(2500));
        // A database without the S0c migration has no p_campaign (PGRST202: no such function).
        // Keep the visit and lose only its label; nothing was written by the failed call.
        if (campaign && error?.code === "PGRST202") {
          await db.rpc("jojo_ingest_web_events", args).abortSignal(AbortSignal.timeout(2500));
        }
      } catch { /* Best effort. Never log shopper input or retry indefinitely. */ }
    });
  } catch { /* Malformed, truncated or aborted requests are dropped. */ }
  return empty();
}
