// Scratch: WebKit 1024x768 Kiswahili, Shop scrolled down: what happens when Menu is tapped?
import { webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
const OUT = "docs/qa/REDESIGN-JOURNEY/evidence-fixes/scratch";
const lang = process.argv[2] ?? "sw";
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, serviceWorkers: "block" });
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
await ctx.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
await ctx.addInitScript(() => {
  const t0 = performance.now(), log = window.__trace = [];
  const at = () => Math.round(performance.now() - t0);
  addEventListener("popstate", () => log.push(`${at()} popstate`));
  for (const m of ["pushState", "replaceState", "back"]) { const o = history[m].bind(history); history[m] = (...a) => { log.push(`${at()} history.${m}`); return o(...a); }; }
  new MutationObserver(ms => { for (const m of ms) for (const n of [...m.addedNodes, ...m.removedNodes]) if (n.nodeType === 1 && (n.matches?.(".slide-over-panel, [role=dialog]") || n.querySelector?.(".slide-over-panel"))) log.push(`${at()} ${m.addedNodes.length ? "added" : "removed"} panel · width<1024=${matchMedia("(width < 1024px)").matches} html="${document.documentElement.getAttribute("style") ?? ""}"`); })
    .observe(document, { subtree: true, childList: true });
});
const page = await ctx.newPage();
await page.goto(`${BASE}${lang === "sw" ? "/sw" : ""}/shop`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
await page.waitForTimeout(700);
const menu = page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).first();
const box = await menu.boundingBox();
const hit = await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return `${e?.tagName}.${(e?.className?.toString() ?? "").split(" ")[0]} ${e?.closest("[data-qa-anchor]")?.getAttribute("data-qa-anchor")}`; }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
console.log(lang, "menu box", JSON.stringify(box), "element at its centre:", hit, "before: width<1024", await page.evaluate(() => matchMedia("(width < 1024px)").matches));
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
for (const t of [150, 400, 900, 1600]) {
  await page.waitForTimeout(t === 150 ? 150 : t - [150, 400, 900, 1600][[150, 400, 900, 1600].indexOf(t) - 1]);
  console.log(`  ${t}ms: panels=${await page.locator(".slide-over-panel").count()} settled=${await page.locator(".slide-over-panel[data-settled]").count()} width<1024=${await page.evaluate(() => matchMedia("(width < 1024px)").matches)} y=${await page.evaluate(() => Math.round(scrollY))}`);
  if (t === 400) await page.screenshot({ path: `${OUT}/menu-1024-${lang}-400ms.jpg`, type: "jpeg", quality: 70 });
}
console.log("  trace:", (await page.evaluate(() => window.__trace.slice(-10))).join(" | "));
await b.close();
