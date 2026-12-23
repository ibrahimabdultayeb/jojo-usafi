// Where Shop lands after Next (or Previous, or a page number), and what shows a focus ring.
// Measures the header, the Shop bar, the page title, the range row and the first product, and
// saves a picture. Local only.
//   node docs/qa/REDESIGN-JOURNEY/tools/probe-page2-landing.mjs [webkit|chromium|both] [WxH,...] [en|sw|both] [--out=dir] [--keyboard]
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = "http://127.0.0.1:3403";
const arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const engines = (process.argv[2] ?? "both") === "both" ? ["chromium", "webkit"] : [process.argv[2]];
const sizes = (process.argv[3] ?? "390x844").split(",");
const langs = (process.argv[4] ?? "sw") === "both" ? ["en", "sw"] : [process.argv[4] ?? "sw"];
const OUT = arg("out", "docs/qa/REDESIGN-JOURNEY/evidence-fixes/landing");
const keyboard = process.argv.includes("--keyboard");
mkdirSync(OUT, { recursive: true });
const results = [];
for (const name of engines) {
  const b = await { chromium, webkit }[name].launch();
  for (const size of sizes) for (const lang of langs) {
    const [w, h] = size.split("x").map(Number);
    const touch = w < 1024 && !keyboard;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, serviceWorkers: "block" });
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
    await ctx.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
    const page = await ctx.newPage();
    await page.goto(`${BASE}${lang === "sw" ? "/sw" : ""}/shop`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    const next = page.locator('section nav [rel="next"]').filter({ visible: true }).first();
    if (keyboard) { await next.focus(); await page.keyboard.press("Enter"); }
    else if (touch) await next.tap(); else await next.click();
    await page.waitForFunction(() => /page=2/.test(location.search));
    await page.waitForFunction(() => !document.querySelector('.shop-results[aria-busy="true"], section [aria-busy="true"]:not(button)'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1300); // cards enter in up to 820ms
    const m = await page.evaluate(() => {
      const box = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1) }; };
      const header = box("header.showroom-header"), bar = box(".shop-bar"), title = box(".shop-title h1"), tools = box("section > [role=group]"), card = box("article[data-family]");
      const sticky = [header, bar].filter(Boolean).filter(b => b.top >= -1 && b.top < 200);
      const covered = Math.max(0, ...[...document.querySelectorAll("header.showroom-header, .shop-bar")].filter(e => ["sticky", "fixed"].includes(getComputedStyle(e).position)).map(e => e.getBoundingClientRect().bottom));
      // Anything visibly ringed: an outline or a focus-coloured shadow on the focused element or its ancestors.
      const ringed = [];
      for (let e = document.activeElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if ((cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || /rgb/.test(cs.boxShadow) && e === document.activeElement) ringed.push(`${e.tagName.toLowerCase()}.${(e.className?.toString() ?? "").split(" ")[0]} outline ${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`);
      }
      const active = document.activeElement;
      return {
        scrollY: Math.round(scrollY), covered: +covered.toFixed(1), header, bar, title, tools, card,
        titleState: !title ? "none" : title.bottom <= covered + 0.5 ? "fully hidden" : title.top >= covered - 0.5 ? "fully visible" : "HALF COVERED",
        toolsVisible: tools ? tools.top >= covered - 0.5 && tools.bottom <= innerHeight : false,
        cardVisible: card ? card.top >= covered - 0.5 && card.top < innerHeight - 100 : false,
        active: `${active?.tagName.toLowerCase()}${active?.getAttribute("role") ? "[role=" + active.getAttribute("role") + "]" : ""} ${(active?.getAttribute("aria-label") ?? "").slice(0, 40)}`,
        focusVisible: active?.matches(":focus-visible") ?? false, ringed,
      };
    });
    if (process.argv.includes("--debug")) console.log(JSON.stringify(await page.evaluate(() => {
      const chain = el => { const out = []; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (+cs.opacity < 1 || cs.filter !== "none" || cs.mixBlendMode !== "normal") out.push(`${e.tagName.toLowerCase()}.${(e.className?.toString() ?? "").split(" ")[0]} opacity=${cs.opacity} filter=${cs.filter}`); } return out; };
      const h1 = document.querySelector(".shop-title h1"), header = document.querySelector("header.showroom-header"), name = document.querySelector("article[data-family] a strong");
      const hs = getComputedStyle(header);
      const r = h1.getBoundingClientRect();
      return { h1Chain: chain(h1), nameChain: chain(name), toolsChain: chain(document.querySelector("section > [role=group]")),
        header: { opacity: hs.opacity, bg: hs.backgroundColor, backdrop: hs.backdropFilter || hs.webkitBackdropFilter, transform: hs.transform, z: hs.zIndex },
        atTitle: (e => `${e?.tagName}.${(e?.className?.toString() ?? "").split(" ")[0]}`)(document.elementFromPoint(r.left + 20, (r.top + r.bottom) / 2)),
        h1Color: getComputedStyle(h1).color, nameColor: name && getComputedStyle(name).color };
    }), null, 1));
    const file = `${OUT}/${name}-${size}-${lang}${keyboard ? "-keyboard" : ""}.jpg`;
    await page.screenshot({ path: file, type: "jpeg", quality: 75, clip: { x: 0, y: 0, width: w, height: Math.min(h, 420) } });
    results.push({ browser: name, size, lang, keyboard, ...m, picture: file });
    console.log(JSON.stringify({ browser: name, size, lang, keyboard, scrollY: m.scrollY, title: m.titleState, tools: m.toolsVisible, card: m.cardVisible, active: m.active, focusVisible: m.focusVisible, ringed: m.ringed.join("; ") }));
    await ctx.close();
  }
  await b.close();
}
(await import("node:fs")).writeFileSync(`${OUT}/landing-${keyboard ? "keyboard" : "tap"}.json`, JSON.stringify(results, null, 1));
