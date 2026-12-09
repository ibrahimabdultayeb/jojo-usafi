// SEO-01 rendered-HTML capture. Read-only GET requests against a local server.
//
//   node docs/qa/SEO-01/capture.mjs http://localhost:3006 dev
//
// Writes docs/qa/SEO-01/rendered/<label>/<route>.head.txt (status, headers and the
// SEO-relevant <head> tags of the INITIAL server HTML — no JavaScript runs),
// robots.txt, sitemap.xml and summary.json. It never posts, signs in or writes
// to any database.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3006").replace(/\/+$/, "");
const here = fileURLToPath(new URL(".", import.meta.url));
// Third argument: a label for this run (e.g. `dev`, `build`) → rendered/<label>/
const out = `${here}rendered/${process.argv[3] ?? "dev"}/`;
await mkdir(out, { recursive: true });

// A real published slug from the committed catalogue snapshot.
const catalogue = JSON.parse(await readFile(new URL("../../../src/lib/catalogue/generated/catalogue.json", import.meta.url), "utf8"));
const slug = catalogue.products.find((p) => p.publishable)?.slug;

const routes = [
  "/", "/sw", "/shop", "/sw/shop", "/shop?category=laundry-care", "/sw/shop?category=laundry-care",
  "/contact", "/sw/contact",
  "/cart", "/sw/cart", "/checkout", "/sw/checkout", "/track-order", "/sw/track-order",
  `/product/${slug}`, `/sw/product/${slug}`,
  "/product/seo-01-no-such-product", "/sw/product/seo-01-no-such-product",
  "/admin/sign-in",
];

const pick = (html, re) => [...html.matchAll(re)].map((m) => m[0]);
const name = (route) => (route === "/" ? "en-home" : route.replace(/^\//, "").replace(/[/?=&]+/g, "_"));

const summary = { base, capturedAt: new Date().toISOString(), appEnvNote: "APP_ENV injected by the Vault; value not recorded", routes: [] };

for (const route of routes) {
  const response = await fetch(`${base}${route}`, { redirect: "manual" });
  const html = await response.text();
  const tags = {
    htmlLang: html.match(/<html[^>]*\blang="([^"]*)"/)?.[1] ?? null,
    title: html.match(/<title>([^<]*)<\/title>/)?.[1] ?? null,
    robots: pick(html, /<meta[^>]+name="robots"[^>]*>/g),
    canonical: pick(html, /<link[^>]+rel="canonical"[^>]*>/g),
    alternates: pick(html, /<link[^>]+rel="alternate"[^>]*hrefLang[^>]*>/gi),
  };
  const headers = {
    "x-robots-tag": response.headers.get("x-robots-tag"),
    location: response.headers.get("location"),
    "content-type": response.headers.get("content-type"),
  };
  summary.routes.push({ route, status: response.status, headers, ...tags });
  const text = [
    `GET ${route} -> ${response.status}`,
    ...Object.entries(headers).map(([k, v]) => `${k}: ${v ?? "(none)"}`),
    `html lang: ${tags.htmlLang}`,
    `title: ${tags.title}`,
    "",
    ...tags.robots, ...tags.canonical, ...tags.alternates,
  ].join("\n");
  await writeFile(`${out}${name(route)}.head.txt`, `${text}\n`);
}

for (const file of ["robots.txt", "sitemap.xml"]) {
  const response = await fetch(`${base}/${file}`);
  const body = await response.text();
  await writeFile(`${out}${file}`, body);
  summary[file] = { status: response.status, contentType: response.headers.get("content-type"), bytes: body.length };
}

await writeFile(`${out}summary.json`, `${JSON.stringify(summary, null, 2)}\n`);
console.log(JSON.stringify(summary.routes.map((r) => [r.route, r.status, r.htmlLang, r.robots.length, r.canonical.length, r.alternates.length, r.headers["x-robots-tag"]])));
console.log(summary["robots.txt"], summary["sitemap.xml"]);
