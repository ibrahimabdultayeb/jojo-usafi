// UX-06b: axe colour-contrast on shop/product/home, counting nodes inside product cards. Port 3017.
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const b = await chromium.launch(); const res = {};
for (const loc of ["en", "sw"]) for (const w of [390, 1440]) for (const path of ["/shop", "/product/multix-multipurpose-detergent-lemon-fresh-750ml", "/"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await ctx.addInitScript((l) => localStorage.setItem("jojo-usafi.locale.v1", l), loc);
  const p = await ctx.newPage(); await p.goto(`http://localhost:3017${loc === "sw" ? "/sw" : ""}${path === "/" ? "" : path}`, { waitUntil: "networkidle" });
  await p.evaluate((s) => { window.eval(s); }, axeSrc).catch(() => {});
  const r = await p.evaluate(async () => { const x = await axe.run(document, { runOnly: ["color-contrast"] }); const nodes = x.violations.flatMap((v) => v.nodes); return { all: nodes.length, inCards: nodes.filter((n) => /article/.test(n.target.join(" "))).length }; });
  res[`${loc}-${w}-${path.slice(0, 8)}`] = r; await ctx.close();
}
await b.close(); writeFileSync(new URL("axe-card.json", import.meta.url), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
