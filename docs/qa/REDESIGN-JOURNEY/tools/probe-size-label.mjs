// Size-button labels on Shop cards: is the pack size cut ("1500…")? A free copy of the text in the
// same font is measured against the label's exact box (scrollWidth hides a 0.2px overflow, and
// WebKit reports the cut width). Local only.
//   node docs/qa/REDESIGN-JOURNEY/tools/probe-size-label.mjs <webkit|chromium> sweep
//   node docs/qa/REDESIGN-JOURNEY/tools/probe-size-label.mjs <webkit|chromium> 1440x900 [rows cookie, e.g. 344]
import { webkit, chromium } from "playwright";
const BASE = "http://127.0.0.1:3403";
const engine = process.argv[2] === "chromium" ? chromium : webkit;
const b = await engine.launch();
// "sweep": every size × every per-row choice of its band × both languages.
const SIZES = ["320x568", "360x800", "390x844", "430x932", "844x390", "768x1024", "820x1180", "1024x768", "1440x900", "1920x1080"];
const jobs = process.argv[3] === "sweep"
  ? SIZES.flatMap(s => { const w = +s.split("x")[0]; return (w >= 1024 ? ["343", "344", "345"] : w >= 600 ? ["323", "333", "343"] : w < 360 ? ["134", "234"] : ["134", "234", "334"]).map(c => [s, c]); })
  : [[process.argv[3] ?? "1440x900", process.argv[4]]];
const table = [];
for (const [size, rows] of jobs) {
const [w, h] = size.split("x").map(Number);
const out = {};
for (const lang of ["en", "sw"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024, isMobile: w < 1024, serviceWorkers: "block" });
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
    if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
    if (engine === webkit && r.request().resourceType() === "document") {
      const res = await r.fetch(); const hd = { ...res.headers() };
      for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
      return r.fulfill({ response: res, headers: hd });
    }
    return r.continue();
  });
  if (rows) await ctx.addCookies([{ name: "jojo_shop_rows", value: rows, url: BASE }]);
  await ctx.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
  const page = await ctx.newPage();
  await page.goto(`${BASE}${lang === "sw" ? "/sw" : ""}/shop?per=48`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // Activate every card (they wake as they near the screen).
  for (let y = 0; y < 20000; y += 500) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(60); if (await page.evaluate(y => y > document.documentElement.scrollHeight, y)) break; }
  await page.waitForTimeout(500);
  out[lang] = await page.evaluate(() => {
    const rows = [];
    for (const a of document.querySelectorAll("article[data-family]")) {
      const label = [...a.querySelectorAll("[role=combobox] .glide-select__label")].find(l => l.getBoundingClientRect().width > 1);
      if (!label) continue;
      // A free copy of the text in the same font: its natural width (WebKit reports the cut width otherwise).
      const cs = getComputedStyle(label), copy = document.createElement("span");
      Object.assign(copy.style, { position: "absolute", visibility: "hidden", whiteSpace: "nowrap", font: cs.font, letterSpacing: cs.letterSpacing, fontFeatureSettings: cs.fontFeatureSettings, fontVariantNumeric: cs.fontVariantNumeric });
      copy.textContent = label.textContent; document.body.append(copy);
      const text = copy.getBoundingClientRect().width; copy.remove();
      const box = label.getBoundingClientRect().width;
      rows.push({ size: label.textContent.trim(), density: a.dataset.density, text: +text.toFixed(2), box: +box.toFixed(2), cut: text > box + 0.01 });
    }
    return { pickers: rows.length, cut: rows.filter(r => r.cut).length, labels: [...new Set(rows.filter(r => r.cut).map(r => `${r.size} ${r.text}/${r.box}px ${r.density}`))].slice(0, 3) };
  });
  await ctx.close();
}
table.push({ browser: process.argv[2], size, perRow: { phone: rows?.[0], tablet: rows?.[1], laptop: rows?.[2] }[+size.split("x")[0] >= 1024 ? "laptop" : +size.split("x")[0] >= 600 ? "tablet" : "phone"] ?? "default", en: `${out.en.cut}/${out.en.pickers}`, sw: `${out.sw.cut}/${out.sw.pickers}`, cut: [...new Set([...out.en.labels, ...out.sw.labels])].join("; ") });
console.log(JSON.stringify(table.at(-1)));
}
if (process.argv[3] === "sweep") (await import("node:fs")).writeFileSync(`docs/qa/REDESIGN-JOURNEY/evidence-combined/size-button-sweep-${process.argv[2]}.json`, JSON.stringify(table, null, 1));
await b.close();
