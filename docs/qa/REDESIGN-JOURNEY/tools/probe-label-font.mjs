// Which font draws the card's size label, and is it the site's own downloaded font (same width on
// every device) or a system fallback (width differs by platform)? Local only.
//   node docs/qa/REDESIGN-JOURNEY/tools/probe-label-font.mjs
import { chromium, webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const b = await engine.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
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
  await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const facts = await page.evaluate(() => {
    const label = [...document.querySelectorAll("article[data-family] [role=combobox] .glide-select__label")].find(l => l.getBoundingClientRect().width > 1);
    const cs = getComputedStyle(label);
    const width = family => { const s = document.createElement("span"); Object.assign(s.style, { position: "absolute", visibility: "hidden", whiteSpace: "nowrap", font: `${cs.fontWeight} ${cs.fontSize} ${family}` }); s.textContent = label.textContent; document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return +w.toFixed(2); };
    const faces = [...document.fonts].filter(f => f.status === "loaded").map(f => `${f.family} ${f.weight}`);
    return {
      text: label.textContent, fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      box: +label.getBoundingClientRect().width.toFixed(2), asRendered: width(cs.fontFamily),
      loadedFaces: [...new Set(faces)].slice(0, 12),
      firstFamilyLoaded: document.fonts.check(`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily.split(",")[0]}`) && faces.some(f => f.startsWith(cs.fontFamily.split(",")[0].replace(/["']/g, ""))),
      withSystemSansInstead: width("sans-serif"), withArial: width("Arial"), withHelveticaFallbackStack: width("Helvetica, Arial, sans-serif"),
    };
  });
  console.log(name, JSON.stringify(facts, null, 1));
  await b.close();
}
