import { createHash } from "node:crypto";
import { getCatalogue } from "@/lib/catalogue/queries";
import { readShelf, readShelfRequest } from "@/lib/catalogue/shelf-request";

function failure(status: number) {
  return Response.json({ error: status === 400 ? "Invalid shelf request" : "Shelf unavailable" },
    { status, headers: { "Cache-Control": "no-store" } });
}

// getCatalogue reads the anonymous published shelf. Reuse its tagged cache,
// including immediate catalogue invalidations. Never extend its lifetime here.
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.search.length > 2048) return failure(400);
  const query = readShelfRequest(url.searchParams);
  if (!query) return failure(400);
  try {
    const body = JSON.stringify(readShelf(await getCatalogue(), query));
    const etag = 'W/"' + createHash("sha256").update(body).digest("base64url") + '"';
    const headers = {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Content-Type": "application/json; charset=utf-8",
      ETag: etag,
    };
    if (request.headers.get("if-none-match") === etag)
      return new Response(null, { status: 304, headers });
    return new Response(body, { headers });
  } catch {
    return failure(503);
  }
}
