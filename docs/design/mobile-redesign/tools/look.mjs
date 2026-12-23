/**
 * Review sheets: photographs one part of a screen at several sizes and in both languages,
 * and lays the shots side by side in one image (one sheet per shot), so a person can compare.
 *
 *   node docs/design/mobile-redesign/tools/look.mjs [outDir] --shots=home@#categories,menu,shop
 *        [--sizes=320x568,390x844,820x1180,1180x820] [--langs=en,sw] [--top=a|b] [--scale=0.5]
 *        [--dens=lo|mid|hi] [--cart=EP01-A02:2,EP05-A03:1]
 *
 * A shot is SCREEN[@SELECTOR][~DOWN]: the screen as named in the viewer, optionally scrolled so
 * SELECTOR sits near the top, then DOWN extra pixels. Screens: those of tools/check.mjs.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.resolve(here, "../index.html")).href + "?app";
const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const out = args.find(a => !a.startsWith("--")) || path.join(os.tmpdir(), "jojo-look");
const shots = opt("shots").split(",").filter(Boolean);
const sizes = (opt("sizes") || "320x568,390x844,820x1180,1180x820").split(",");
const langs = (opt("langs") || "en,sw").split(",");
const top = opt("top") || "a";
const scale = +(opt("scale") || 0.5);
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const sheets = new Map(shots.map(s => [s, []]));
for (const size of sizes) {
  const [w, h] = size.split("x").map(Number);
  for (const lang of langs) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 1280, hasTouch: w < 1280, userAgent: w >= 1280 ? undefined : w >= 600 ? devices["iPad Pro 11"].userAgent : devices["iPhone 14 Pro"].userAgent });
    // --cart=SKU:QTY,... starts with those lines in the cart (to photograph open quantity pills).
    const cart = opt("cart").split(",").filter(Boolean).map(x => { const [sku, qty] = x.split(":"); return { sku, qty: +qty || 1 }; });
    await ctx.addInitScript(([l, tp, c]) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: c, top: tp, reduce: true })); sessionStorage.setItem("seeded", "1"); } }, [lang, top, cart]);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e)));
    await page.goto(url + "#/home"); await page.waitForTimeout(400);
    for (const shot of shots) {
      const [, screen, sel, down] = /^([a-zA-Z0-9]+)(?:@([^~]+))?(?:~(-?\d+))?$/.exec(shot) || [];
      await page.evaluate(m => window.postMessage(m, "*"), { jojo: "cmd", screen, top });
      await page.waitForTimeout(500);
      if (opt("dens")) { await page.evaluate(hi => { const b = [...document.querySelectorAll(".ptools [data-act=dens]")]; (hi === "hi" ? b.at(-1) : hi === "lo" ? b[0] : b[1])?.click(); }, opt("dens")); await page.waitForTimeout(350); }
      if (sel) await page.evaluate(([s, d]) => { const el = document.querySelector(s); if (el) { const y = el.getBoundingClientRect().top + scrollY - (innerWidth < 600 ? 8 : 120); scrollTo({ top: y + d, behavior: "instant" }); } }, [sel, +(down || 0)]);
      else if (down) await page.evaluate(d => scrollTo({ top: d, behavior: "instant" }), +down);
      await page.waitForTimeout(250);
      await page.evaluate(() => Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 800); }))));
      const ox = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const buf = await page.screenshot({ type: "png" });
      fs.writeFileSync(path.join(out, `${size}_${lang}_${shot.replace(/[^a-z0-9]+/gi, "-")}.png`), buf);
      sheets.get(shot).push({ label: `${size} ${lang.toUpperCase()}${ox > 0 ? ` · SIDEWAYS SCROLL ${ox}px` : ""}${errors.length ? " · ERROR" : ""}`, buf, w, h });
    }
    if (errors.length) console.log(size, lang, errors.join("; "));
    await ctx.close();
  }
}
const sheetPage = await browser.newPage({ viewport: { width: 1600, height: 600 } });
for (const [shot, list] of sheets) {
  const cells = list.map(f => `<figure><img src="data:image/png;base64,${f.buf.toString("base64")}" style="width:${Math.round(f.w * scale)}px"><figcaption>${f.label}</figcaption></figure>`).join("");
  await sheetPage.setContent(`<style>body{display:inline-block;margin:0;padding:10px;font:12px system-ui;background:#e9edf3;color:#0f1b33}h1{font-size:13px;margin:0 0 8px}div{display:flex;gap:10px;align-items:flex-start}figure{margin:0}img{display:block;border:1px solid #c9d4e3}figcaption{margin-top:3px}</style><h1>${shot} · version ${top.toUpperCase()}</h1><div>${cells}</div>`);
  await sheetPage.waitForTimeout(100);
  const s = await sheetPage.evaluate(() => ({ w: document.body.scrollWidth + 20, h: document.body.scrollHeight + 20 }));
  await sheetPage.setViewportSize({ width: Math.min(s.w, 6000), height: Math.min(s.h, 4000) });
  const file = path.join(out, `sheet_${shot.replace(/[^a-z0-9]+/gi, "-")}${top === "b" ? "_B" : ""}${opt("dens") ? "_" + opt("dens") : ""}.jpg`);
  await sheetPage.screenshot({ path: file, type: "jpeg", quality: 80 });
  console.log(file);
}
await browser.close();
