// Scratch: which CSS rule paints the ring on Shop's results row after Next (WebKit phone)?
import { webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
await ctx.route("**/*", async r => {
  const u = new URL(r.request().url());
  if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
  if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
  if (r.request().resourceType() === "document") {
    const res = await r.fetch(); const hd = { ...res.headers() };
    for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
    return r.fulfill({ response: res, headers: hd });
  }
  return r.continue();
});
const lang = process.argv[2] ?? "sw";
await ctx.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
const page = await ctx.newPage();
await page.goto(BASE + (lang === "sw" ? "/sw" : "") + "/shop", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.locator('section nav [rel="next"]').filter({ visible: true }).first().tap();
await page.waitForFunction(() => /page=2/.test(location.search));
await page.waitForTimeout(1500);
console.log(JSON.stringify(await page.evaluate(() => {
  const el = document.activeElement, cs = getComputedStyle(el);
  const rules = [];
  const walk = list => { for (const rule of list) {
    if (rule.cssRules && !rule.selectorText) { try { walk(rule.cssRules); } catch { /* skip */ } continue; }
    if (!rule.selectorText || !/focus/.test(rule.selectorText)) continue;
    let hit = false; try { hit = el.matches(rule.selectorText); } catch { /* unsupported selector */ }
    if (hit) rules.push(`${rule.selectorText} { ${rule.style.cssText.slice(0, 140)} }`);
  } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { /* cross-origin */ } }
  return { active: `${el.tagName} ${el.className}`, focusVisible: el.matches(":focus-visible"), boxShadow: cs.boxShadow, outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, rules };
}), null, 1));
await b.close();
