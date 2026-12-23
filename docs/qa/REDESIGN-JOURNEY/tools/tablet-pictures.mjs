// Tablet pictures for the shopper review (the suite keeps pictures of phones, laptops and failures).
// Home, Shop, a product page and the cart, in both languages and both browsers. No orders. Local only.
//   node docs/qa/REDESIGN-JOURNEY/tools/tablet-pictures.mjs [out-dir]
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = "http://127.0.0.1:3403";
const OUT = process.argv[2] ?? "docs/qa/REDESIGN-JOURNEY/evidence-final/tablet";
mkdirSync(OUT, { recursive: true });
const pages = [["home", "/"], ["shop", "/shop"], ["product", "/product/multix-multipurpose-detergent-lemon-fresh-5lt"], ["cart", "/cart"]];
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const b = await engine.launch();
  for (const [w, h] of [[820, 1180], [768, 1024]]) for (const lang of ["en", "sw"]) {
    if (w === 768 && lang === "sw") continue; // one extra tablet width is enough
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
    await ctx.route("**/*", async r => {
      const u = new URL(r.request().url());
      if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
      if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
      if (name === "webkit" && r.request().resourceType() === "document") {
        const res = await r.fetch(); const hd = { ...res.headers() };
        for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
        return r.fulfill({ response: res, headers: hd });
      }
      return r.continue();
    });
    await ctx.addInitScript(lang => {
      localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
      localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-A02", quantity: 2 }, { sku: "EP05-A03", quantity: 1 }]));
    }, lang);
    const page = await ctx.newPage();
    for (const [label, path] of pages) {
      await page.goto(BASE + (lang === "sw" ? "/sw" : "") + path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/${name}-${w}x${h}-${lang}-${label}.jpg`, type: "jpeg", quality: 70 });
    }
    await ctx.close();
  }
  await b.close();
}
console.log("tablet pictures saved to", OUT);
