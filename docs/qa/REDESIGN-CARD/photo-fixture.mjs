// Offline replica for browser checks, independent of the application.
// node docs/qa/REDESIGN-CARD/photo-fixture.mjs <path to copied product-media>
// Pass http://127.0.0.1:3406 as NEXT_PUBLIC_SUPABASE_URL to the local app + checks.
// Only GETs to the four public catalogue views on the local stack are allowed.
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";

const dir = process.argv[2];
assert.ok(dir, "Missing local product-media directory");
const images = new Map();
const content = new Map();
for (const sku of await readdir(dir)) {
  assert.match(sku, /^[A-Z0-9-]+$/);
  const files = await readdir(join(dir, sku));
  assert.equal(files.length, 1, sku);
  const [name] = files;
  assert.match(name, new RegExp("^" + sku.toLowerCase() + "-primary-[a-f0-9]{8}\\.webp$"));
  const bytes = await readFile(join(dir, sku, name));
  const { width, height } = await sharp(bytes).metadata();
  const path = sku + "/" + name;
  images.set(sku, { image_path: path, image_width: width, image_height: height });
  content.set("/storage/v1/object/public/product-media/" + path, bytes);
}
assert.equal(images.size, 95);
const api = "http://127.0.0.1:54321";
const views = new Set(["product_shelf", "brands", "categories", "product_content"]);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, api);
    if (url.origin !== api || req.method !== "GET") return res.writeHead(403).end();
    const file = content.get(url.pathname);
    if (file) return res.writeHead(200, { "Content-Type": "image/webp", "Content-Length": file.length }).end(file);
    if (!url.pathname.startsWith("/rest/v1/") || !views.has(url.pathname.slice(9))) {
      return res.writeHead(404).end();
    }
    const reply = await fetch(url, {
      headers: { apikey: req.headers.apikey, authorization: req.headers.authorization },
      redirect: "error",
    });
    if (!reply.ok) return res.writeHead(reply.status).end();
    const data = await reply.json();
    if (url.pathname === "/rest/v1/product_shelf") {
      for (const row of data) {
        assert.ok(images.has(row.sku), "Unmatched SKU " + row.sku);
        Object.assign(row, images.get(row.sku));
      }
    }
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end();
  }
}).listen(3406, "127.0.0.1", () => console.log("Local photo fixture ready", images.size));
