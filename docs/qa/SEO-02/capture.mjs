// SEO-02b rendered-HTML capture. Read-only GET requests against a local server.
//
//   node docs/qa/SEO-02/capture.mjs http://localhost:3006 <real-slug>
//
// For one real product (EN + SW) and one bogus slug (EN + SW) it records, from
// the INITIAL server HTML (no JavaScript runs): HTTP status, robots meta, the
// extracted <script type="application/ld+json">, the visible price, and simple
// PASS/FAIL checks. Output: docs/qa/SEO-02/rendered/<route>.txt + summary.txt.
// It never posts, signs in or writes to any database.
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3006").replace(/\/+$/, "");
const slug = process.argv[3];
if (!slug) throw new Error("Pass a real, published product slug as the second argument.");
const out = fileURLToPath(new URL("./rendered/", import.meta.url));
await mkdir(out, { recursive: true });

const bogus = "seo-02b-no-such-product";
const routes = [
  { path: `/product/${slug}`, real: true },
  { path: `/sw/product/${slug}`, real: true },
  { path: `/product/${bogus}`, real: false },
  { path: `/sw/product/${bogus}`, real: false },
];

const digits = (s) => (s ?? "").replace(/\D/g, "");
// Environment values are never written to evidence: the Supabase project host
// (in image URLs) is replaced by a placeholder before anything is saved.
const redact = (text) => text.replace(/https:\/\/[a-z0-9-]+\.supabase\.co/g, "<NEXT_PUBLIC_SUPABASE_URL>");
const summary = [`SEO-02b capture — ${new Date().toISOString()} — ${base} (local; staging env, noindex)`];

for (const { path, real } of routes) {
  const response = await fetch(`${base}${path}`, { redirect: "manual" });
  const html = await response.text();
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const robots = [...html.matchAll(/<meta name="robots"[^>]*>/g)].map((m) => m[0]);
  // The product page prints the price in this element (ProductView).
  const visible = html.match(/font-display text-4xl font-black[^"]*">([^<]+)</)?.[1] ?? null;

  const checks = [];
  let jsonLd = null;
  if (real) {
    checks.push(["status 200", response.status === 200]);
    checks.push(["exactly one JSON-LD script", scripts.length === 1]);
    try { jsonLd = JSON.parse(scripts[0]); checks.push(["JSON parses", true]); } catch { checks.push(["JSON parses", false]); }
    if (jsonLd) {
      const offer = jsonLd.offers ?? {};
      checks.push(["@type Product + name + image[] + offers", jsonLd["@type"] === "Product" && !!jsonLd.name && Array.isArray(jsonLd.image) && jsonLd.image.length > 0 && !!jsonLd.offers]);
      checks.push(["offer price integer > 0, TZS", Number.isInteger(offer.price) && offer.price > 0 && offer.priceCurrency === "TZS"]);
      checks.push(["price parity: JSON-LD = visible price", visible !== null && String(offer.price) === digits(visible)]);
      checks.push(["availability InStock|OutOfStock", ["https://schema.org/InStock", "https://schema.org/OutOfStock"].includes(offer.availability)]);
      checks.push(["no description key", !("description" in jsonLd)]);
      checks.push(["no strikethrough", !("priceSpecification" in offer)]);
      checks.push(["no review/rating/shipping/returns", !/"(review|aggregateRating|shippingDetails|hasMerchantReturnPolicy)"/.test(scripts[0])]);
      checks.push(["url is this page's localised path", typeof jsonLd.url === "string" && jsonLd.url.endsWith(path)]);
      checks.push(["no raw '<' inside the script", !scripts[0].includes("<")]);
    }
  } else {
    checks.push(["no JSON-LD on a bogus slug", scripts.length === 0]);
    checks.push(["noindex present", robots.some((r) => /noindex/.test(r))]);
    checks.push(["HTTP 404 (acceptance)", response.status === 404]);
  }

  const lines = [
    `GET ${path} -> ${response.status}`,
    `x-nextjs-cache: ${response.headers.get("x-nextjs-cache") ?? "(none)"}`,
    ...robots,
    `visible price text: ${visible ?? "(none)"}`,
    `json-ld scripts: ${scripts.length}`,
    ...checks.map(([name, ok]) => `${ok ? "PASS" : "FAIL"}  ${name}`),
    "",
    jsonLd ? JSON.stringify(jsonLd, null, 2) : "(no JSON-LD)",
  ];
  const file = path.replace(/^\//, "").replace(/[/]+/g, "_");
  await writeFile(`${out}${file}.txt`, redact(`${lines.join("\n")}\n`));
  summary.push(`${path}  ${response.status}  ${checks.filter(([, ok]) => ok).length}/${checks.length} PASS${checks.some(([, ok]) => !ok) ? `  FAILED: ${checks.filter(([, ok]) => !ok).map(([n]) => n).join("; ")}` : ""}`);
}

await writeFile(`${out}summary.txt`, `${summary.join("\n")}\n`);
console.log(summary.join("\n"));
