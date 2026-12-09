// Read-only initial-HTML checks against a local production server; no database writes.
import assert from "node:assert/strict";
const base = process.env.SEO03_BASE ?? process.env.QA_BASE_URL ?? "http://localhost:3014";
const slug = "multix-multipurpose-detergent-lemon-fresh-5lt";
const nonce = Date.now();
for (const [agent, ua] of [["browser", "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36"], ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"]]) {
  for (const prefix of ["", "/sw"]) {
    for (const real of [false, true]) {
      const path = prefix + "/product/" + (real ? slug : "seo03-missing-" + nonce + "-" + agent);
      const response = await fetch(base + path, { headers: { "User-Agent": ua }, redirect: "manual" });
      const html = await response.text();
      const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      assert.equal(response.status, real ? 200 : 404, path);
      assert.equal(scripts.length, real ? 1 : 0, path);
      if (real) assert.equal(JSON.parse(scripts[0][1])["@type"], "Product");
      console.log(agent + " " + path + " " + response.status + " Product JSON-LD=" + real + " PASS");
    }
  }
}
for (const path of ["/", "/sw", "/shop", "/sw/shop"]) {
  const response = await fetch(base + path);
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.match(html, /<h1[\s>]/, path);
  console.log(path + " 200 rendered h1 PASS");
}
