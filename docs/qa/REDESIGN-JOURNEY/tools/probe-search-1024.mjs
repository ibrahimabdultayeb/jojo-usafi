// Scratch probe: WebKit at 1024x768 on the product page: does clicking the header search open it?
import { webkit, chromium } from "playwright";
const BASE = "http://127.0.0.1:3403";
const engine = process.argv[2] === "chromium" ? chromium : webkit;
const [w, h] = (process.argv[3] ?? "1024x768").split("x").map(Number);
const b = await engine.launch();
for (const lang of ["sw", "en"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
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
  await ctx.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
  if (process.argv[4] === "trace") await ctx.addInitScript(() => {
    const t0 = performance.now(), log = window.__trace = [];
    const at = () => Math.round(performance.now() - t0);
    for (const m of ["pushState", "replaceState", "back", "go"]) { const o = history[m].bind(history); history[m] = (...a) => { log.push(`${at()} history.${m}(${JSON.stringify(a[0] ?? "").slice(0, 60)}) ${new Error().stack.split("\n")[2]?.trim().replace(/https?:\/\/[^/]+/g, "").slice(0, 90)}`); return o(...a); }; }
    addEventListener("popstate", () => log.push(`${at()} popstate`));
    for (const t of ["pointerdown", "mousedown", "click", "focusin", "focusout"]) addEventListener(t, e => log.push(`${at()} ${t} ${e.target?.tagName}.${(e.target?.className?.toString() ?? "").split(" ")[0]}`), true);
    new MutationObserver(ms => { for (const m of ms) if (m.target.matches?.('[data-qa-anchor="search"], [data-qa-anchor="search-toggle"]')) log.push(`${at()} ${m.target.dataset.qaAnchor} ${m.attributeName}=${m.target.getAttribute(m.attributeName)} · width<1024=${matchMedia("(width < 1024px)").matches} page ${document.documentElement.clientWidth}px overflow=${document.documentElement.style.overflow}`); })
      .observe(document, { subtree: true, attributes: true, attributeFilter: ["data-open", "aria-modal", "aria-expanded"] });
  });
  const page = await ctx.newPage();
  const out = [];
  for (let i = 0; i < 5; i++) {
    await page.goto(`${BASE}${lang === "sw" ? "/sw" : ""}/product/multix-multipurpose-detergent-lemon-fresh-5lt`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000 + i * 1500);
    const before = await page.evaluate(() => ({ inner: innerWidth, client: document.documentElement.clientWidth, mq: matchMedia("(width < 1024px)").matches }));
    const trigger = page.locator('[data-qa-anchor="search-toggle"]').filter({ visible: true });
    const which = (await trigger.count()) ? "trigger" : "field";
    await (which === "trigger" ? trigger.first() : page.locator('[data-qa-anchor="search"]').filter({ visible: true }).first()).click();
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => { const f = document.querySelector('[data-qa-anchor="search"]'); return { open: f?.hasAttribute("data-open"), modal: f?.getAttribute("aria-modal"), expanded: document.querySelector('[data-qa-anchor="search-toggle"]')?.getAttribute("aria-expanded"), focus: document.activeElement?.tagName }; });
    out.push(`${which} wait ${1000 + i * 1500}ms width ${before.inner}/${before.client} mq<1024=${before.mq} → open=${after.open} modal=${after.modal} expanded=${after.expanded} focus=${after.focus}`);
    const shot = process.argv.find(a => a.startsWith("--shot="))?.split("=")[1];
    if (shot && i === 0) { await page.keyboard.type("chap", { delay: 40 }); await page.waitForTimeout(1200); await page.screenshot({ path: `${shot}-${lang}.jpg`, type: "jpeg", quality: 75 }); }
    if (process.argv[4] === "trace") { console.log((await page.evaluate(() => window.__trace.slice(-25))).join("\n")); break; }
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  }
  console.log(lang, "\n  " + out.join("\n  "));
  await ctx.close();
}
await b.close();
