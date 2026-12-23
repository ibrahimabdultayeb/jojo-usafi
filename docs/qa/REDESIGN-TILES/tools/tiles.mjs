/**
 * Category tiles review (REDESIGN-TILES). Runs against a LOCAL production build.
 *
 *   node docs/qa/REDESIGN-TILES/tools/tiles.mjs [outDir] [--base=http://localhost:3401] [--round=N]
 *
 * 1. Photographs the real 404 tiles at 320, 390, 820, 1180 and 1440, English and Kiswahili.
 * 2. Builds a gallery on that page from its own tiles (so the production CSS is used) for all
 *    six themes: Home grids (2 columns on phones, 3 on tablets, 6 on wide screens) and menu /
 *    search panels (compact, two columns, down to a 276 px panel). Vehicle Care is not on the
 *    404, so its drawing is rendered from NeedMotif.tsx and placed in a cloned tile.
 * 3. Measures every tile: white name against the brightest pixel behind it (text hidden),
 *    the arrow's accent against the brightest pixel behind it, overlaps and clipping.
 * 4. Puts the owner's four desktop screenshots beside the matching tiles.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const require = createRequire(path.join(root, "package.json"));
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const out = args.find(a => !a.startsWith("--")) || path.join(here, "..", "shots");
const base = opt("base") || "http://localhost:3401";
const round = opt("round") || "final";
fs.mkdirSync(out, { recursive: true });

/* NeedMotif markup (with the tile crops) rendered from the source, for the Vehicle Care clone. */
const motifSrc = fs.readFileSync(path.join(root, "src/components/home/NeedMotif.tsx"), "utf8");
const motifJs = ts.transpileModule(motifSrc, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const motifMod = {}; new Function("require", "exports", "React", motifJs)(id => { throw new Error("NeedMotif imports " + id); }, motifMod, React);
const tileSrc = fs.readFileSync(path.join(root, "src/components/ui/CategoryTile.tsx"), "utf8");
const crops = Object.fromEntries([...tileSrc.matchAll(/^\s+(\w+): "([\d. ]+)",/gm)].map(m => [m[1], m[2]]));
const motifInner = theme => renderToStaticMarkup(React.createElement(motifMod.NeedMotif, { theme, viewBox: crops[theme] })).replace(/^<svg[^>]*>|<\/svg>$/g, "");

const LABELS = {
  en: { "laundry-care": "Laundry Care", kitchen: "Kitchen", "washroom-and-surface-care": "Washroom", housekeeping: "Housekeeping", "personal-care": "Personal Care", "vehicle-care": "Vehicle Care" },
  sw: { "laundry-care": "Kufulia", kitchen: "Jikoni", "washroom-and-surface-care": "Bafuni", housekeeping: "Usafi Wa Nyumba", "personal-care": "Kujitunza", "vehicle-care": "Usafi Wa Magari" },
};
const THEME = { "laundry-care": "laundry", kitchen: "kitchen", "washroom-and-surface-care": "washroom", housekeeping: "housekeeping", "personal-care": "personal", "vehicle-care": "vehicle" };
const SIZES = [[320, 568], [390, 844], [820, 1180], [1180, 820], [1440, 900]];

const browser = await chromium.launch();
const report = [];

/* Brightest pixel in a region (sRGB), and WCAG contrast. */
const lum = ([r, g, b]) => { const c = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
async function brightest(buf) {
  const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let best = [0, 0, 0], bl = -1;
  for (let i = 0; i < data.length; i += info.channels) { const p = [data[i], data[i + 1], data[i + 2]]; const l = lum(p); if (l > bl) { bl = l; best = p; } }
  return best;
}
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const parseColor = s => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);

/* Measure every [data-category-tile] inside `scope` on the page. */
async function measure(page, scope, where) {
  // While a tile is measured its name and arrow are hidden, so only what is BEHIND them is sampled.
  await page.evaluate(() => {
    if (document.querySelector("#tile-measure")) return;
    const s = document.createElement("style"); s.id = "tile-measure";
    s.textContent = "[data-measuring] span:last-child{color:transparent!important;text-shadow:none!important}[data-measuring] [data-arrow-swap]{visibility:hidden}";
    document.head.append(s);
  });
  const tiles = await page.$$(`${scope} [data-category-tile]`);
  for (const [i, tile] of tiles.entries()) {
    await tile.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const info = await tile.evaluate(el => {
      const r = el.getBoundingClientRect(), label = el.querySelector("span:last-child"), arrow = el.querySelector("[data-arrow-swap]");
      const rg = document.createRange(); rg.selectNodeContents(label); const lines = [...rg.getClientRects()];
      const lr = label.getBoundingClientRect(), ar = arrow.getBoundingClientRect();
      const gap = Math.max(lr.top - ar.bottom, ar.top - lr.bottom, lr.left - ar.right, ar.left - lr.right);
      return { theme: el.dataset.theme, size: el.dataset.size, w: Math.round(r.width), h: Math.round(r.height), text: label.textContent,
        // Clipped: a line of the name runs past its own box or the tile's padding (the soft shadow
        // behind the name spills out on purpose, so the box's scrollWidth is not used).
        lines: lines.length, clipped: lines.some(l => l.right > lr.right + 1 || l.right > r.right - 8 || l.left < r.left + 8 || l.bottom > r.bottom - 8),
        arrowGap: Math.round(gap), accent: getComputedStyle(arrow).color };
    });
    // Brightest pixel behind the name and behind the arrow, with both hidden.
    const boxes = await tile.evaluate(el => {
      const label = el.querySelector("span:last-child"), arrow = el.querySelector("[data-arrow-swap]");
      const rg = document.createRange(); rg.selectNodeContents(label);
      return { text: [...rg.getClientRects()].map(r => ({ x: r.left, y: r.top, width: r.width, height: r.height })), arrow: (r => ({ x: r.left, y: r.top, width: r.width, height: r.height }))(arrow.getBoundingClientRect()) };
    });
    // Hide, then wait two frames so the samples never catch the name before it is hidden.
    await tile.evaluate(el => new Promise(r => { el.setAttribute("data-measuring", ""); requestAnimationFrame(() => requestAnimationFrame(r)); }));
    let textBg = [0, 0, 0], patch = null;
    for (const b of boxes.text) { const shot = await page.screenshot({ clip: b }); const c = await brightest(shot); if (lum(c) > lum(textBg)) { textBg = c; patch = shot; } }
    const arrowBg = await brightest(await page.screenshot({ clip: boxes.arrow }));
    if (lum(textBg) > 0.9 && patch) { fs.mkdirSync(path.join(out, "debug"), { recursive: true }); fs.writeFileSync(path.join(out, "debug", `${where.replace(/\W+/g, "-")}-${i}.png`), patch); fs.writeFileSync(path.join(out, "debug", `${where.replace(/\W+/g, "-")}-${i}-full.png`), await page.screenshot()); }
    await tile.evaluate(el => el.removeAttribute("data-measuring"));
    const textC = contrast([255, 255, 255], textBg), arrowC = contrast(parseColor(info.accent), arrowBg);
    report.push({ where, i, ...info, textBg: hex(textBg), textContrast: +textC.toFixed(2), arrowBg: hex(arrowBg), arrowContrast: +arrowC.toFixed(2) });
  }
}

/* Clone a real tile into any category, size and label (the drawing follows the category). */
const buildGallery = (page, spec) => page.evaluate(({ spec, motifs, labels, themes }) => {
  document.querySelector("#tile-gallery")?.remove();
  const src = document.querySelector("[data-category-tile]");
  const g = document.createElement("div"); g.id = "tile-gallery";
  g.style.cssText = "position:absolute;left:0;top:0;z-index:99999;width:100%;min-height:100%;padding:16px 0 24px;background:#e9edf3;font:600 13px/1.3 system-ui;color:#0f1b33";
  const make = (cat, size) => {
    const t = src.cloneNode(true); t.dataset.theme = themes[cat]; t.dataset.size = size; t.removeAttribute("href");
    t.querySelector("span:last-child").textContent = labels[cat];
    const svg = t.querySelector("span[aria-hidden] > svg"); const crop = motifs[cat];
    svg.setAttribute("viewBox", crop.viewBox); svg.innerHTML = crop.inner;
    const a = t.querySelector("[data-arrow-swap] svg"); a.setAttribute("width", size === "compact" ? 16 : 20); a.setAttribute("height", size === "compact" ? 16 : 20);
    return t;
  };
  for (const block of spec) {
    const h = document.createElement("p"); h.textContent = block.title; h.style.cssText = "margin:12px 16px 6px"; g.append(h);
    const box = document.createElement("div");
    box.style.cssText = `display:grid;grid-template-columns:repeat(${block.cols},minmax(0,1fr));gap:${block.gap}px;width:${block.width}px;max-width:100%;padding:${block.pad}px;margin-left:${block.ml || 0}px;background:${block.bg};box-sizing:border-box`;
    for (const cat of block.cats) box.append(make(cat, block.size));
    g.append(box);
  }
  document.body.append(g);
  return g.getBoundingClientRect().height;
}, spec);

const CATS = Object.keys(THEME);
const shots = {};
for (const [w, h] of SIZES) {
  for (const lang of ["en", "sw"]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, ...(w < 1280 ? { isMobile: true, hasTouch: true } : {}), reducedMotion: "reduce" });
    // A returning visitor: the first-visit language pop-up (LanguageGate) would cover the page.
    await ctx.addInitScript(l => localStorage.setItem("jojo-usafi.locale.v1", l), lang);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e)));
    const res = await page.goto(`${base}${lang === "sw" ? "/sw" : ""}/no-such-page-${round}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // The real 404 tiles.
    const paths = await page.$(".recovery-paths");
    await paths.scrollIntoViewIfNeeded();
    const real = `${w}x${h}_${lang}_404-tiles.png`;
    await paths.screenshot({ path: path.join(out, real) });
    await page.screenshot({ path: path.join(out, `${w}x${h}_${lang}_404-page.png`), fullPage: true });
    await measure(page, ".recovery-tiles", `404 ${w}x${h} ${lang}`);
    // The gallery: Home grids and menu panels, all six themes.
    const motifs = Object.fromEntries(CATS.map(c => [c, { viewBox: crops[THEME[c]], inner: motifInner(THEME[c]) }]));
    const phone = w < 600, wide = w >= 1180;
    const content = Math.min(w, 1320) - 2 * (phone ? 16 : w < 1024 ? 24 : 32);
    const drawer = phone ? w - Math.max(40, Math.min(64, w * 0.12)) : 464;
    const spec = [
      { title: `Home · regular · ${phone ? 2 : wide ? 6 : 3} per row (${content}px)`, size: "regular", cols: phone ? 2 : wide ? 6 : 3, gap: phone ? 12 : 16, width: content + 2 * (phone ? 16 : 24), pad: phone ? 16 : 24, bg: "#f3f6fa", cats: CATS },
      { title: `Menu / search · compact · 2 per row in the ${Math.round(drawer)}px drawer`, size: "compact", cols: 2, gap: 8, width: drawer, pad: 16, bg: "#fff", cats: CATS },
      { title: "Menu / search · compact · narrowest panel (276px)", size: "compact", cols: 2, gap: 8, width: 276, pad: 16, bg: "#fff", cats: CATS },
    ];
    await page.evaluate(() => scrollTo(0, 0));
    const gh = await buildGallery(page, { spec, motifs, labels: LABELS[lang], themes: THEME });
    const gal = `${w}x${h}_${lang}_gallery.png`;
    await page.screenshot({ path: path.join(out, gal), clip: { x: 0, y: 0, width: w, height: Math.ceil(gh) } });
    await measure(page, "#tile-gallery", `gallery ${w}x${h} ${lang}`);
    shots[`${w}x${h}_${lang}`] = { real, gal };
    if (errors.length || res.status() !== 404) report.push({ where: `${w}x${h} ${lang}`, error: `status ${res.status()} ${errors.join("; ")}` });
    await ctx.close();
  }
}

/* The desktop Shop By Need slides must look as before: each slide's computed colours must be the
   values it had before the colours moved to need-themes.css, and the section is photographed. */
{
  const before = {
    laundry: ["#0a1b3d", "#224f92", "#7aeaff", "#c4f5ff"], kitchen: ["#0c2147", "#25579e", "#ff9514", "#ffcf80"],
    washroom: ["#0f2752", "#2b5fae", "#ffe488", "#fff1b9"], housekeeping: ["#0e244d", "#2959a5", "#e0cfff", "#e9dfff"],
    personal: ["#0b1f44", "#245296", "#ffbada", "#ffdaec"],
  };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en"));
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const seen = await page.evaluate(() => [...document.querySelectorAll(".need-card")].map(card => {
    const cs = getComputedStyle(card); const theme = [...card.classList].find(c => /^need-(?!card)/.test(c)).slice(5);
    return [theme, ["--sea", "--light", "--accent", "--brand"].map(v => cs.getPropertyValue(v).trim().toLowerCase())];
  }));
  const same = seen.length === 5 && seen.every(([theme, vals]) => JSON.stringify(vals) === JSON.stringify(before[theme]));
  report.push({ where: "desktop slides 1440", desktopColoursUnchanged: same, seen, ...(same ? {} : { error: "desktop slide colours changed" }) });
  await page.evaluate(() => document.querySelector("#shop-by-need")?.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, "desktop-shop-by-need-1440.png") });
  await ctx.close();
}

/* Owner's screenshots beside the tiles: each slide's drawing next to its regular and compact tile. */
const pairs = [["kitchen", "kitchen.png"], ["washroom-and-surface-care", "washroom.png"], ["housekeeping", "housekeeping.png"], ["personal-care", "personal-care.png"]];
const ownerDir = path.join(root, "docs/design/mobile-redesign/review/owner-patterns");
const crop = async f => (await sharp(path.join(ownerDir, f)).extract({ left: 1180, top: 190, width: 960, height: 840 }).resize(420).png().toBuffer()).toString("base64");
const tileShots = {};
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await ctx.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en"));
  const page = await ctx.newPage();
  await page.goto(`${base}/no-such-page-compare`, { waitUntil: "networkidle" }); await page.evaluate(() => document.fonts.ready);
  const motifs = Object.fromEntries(CATS.map(c => [c, { viewBox: crops[THEME[c]], inner: motifInner(THEME[c]) }]));
  await buildGallery(page, { spec: [
    { title: "regular", size: "regular", cols: 2, gap: 12, width: 390, pad: 16, bg: "#f3f6fa", cats: CATS },
    { title: "compact", size: "compact", cols: 2, gap: 8, width: 276, pad: 16, bg: "#fff", cats: CATS },
  ], motifs, labels: LABELS.en, themes: THEME });
  const tiles = await page.$$("#tile-gallery [data-category-tile]");
  for (const [i, t] of tiles.entries()) tileShots[`${i < 6 ? "regular" : "compact"}-${CATS[i % 6]}`] = (await t.screenshot()).toString("base64");
  await ctx.close();
}
const sheet = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const rows = await Promise.all(pairs.map(async ([cat, f]) => `<tr><td><img src="data:image/png;base64,${await crop(f)}" width="420"><br>Owner: live desktop slide (${f})</td><td><img src="data:image/png;base64,${tileShots["regular-" + cat]}" width="173"><br>regular (390 phone, 2 per row)</td><td><img src="data:image/png;base64,${tileShots["compact-" + cat]}" width="114"><br>compact (276 px panel)</td></tr>`));
const extra = ["laundry-care", "vehicle-care"].map(cat => `<td><img src="data:image/png;base64,${tileShots["regular-" + cat]}" width="173"><br>regular · ${LABELS.en[cat]}</td><td><img src="data:image/png;base64,${tileShots["compact-" + cat]}" width="114"><br>compact</td>`).join("");
await sheet.setContent(`<style>body{margin:0;padding:16px;font:13px/1.4 system-ui;background:#e9edf3;color:#0f1b33;display:inline-block}h1{font-size:16px;margin:0 0 10px}td{padding:8px 16px 14px 0;vertical-align:middle}img{display:block;border-radius:8px}</style><h1>Category tiles beside the owner's desktop Shop By Need slides · round ${round}</h1><table>${rows.join("")}<tr><td>No owner screenshot for Laundry Care (slide 1) or Vehicle Care (no slide).</td>${extra}</tr></table>`);
const sz = await sheet.evaluate(() => ({ w: document.body.scrollWidth + 32, h: document.body.scrollHeight + 32 }));
await sheet.setViewportSize({ width: sz.w, height: sz.h });
await sheet.screenshot({ path: path.join(out, `compare-owner_round-${round}.jpg`), type: "jpeg", quality: 88 });
await browser.close();

fs.writeFileSync(path.join(out, `measure_round-${round}.json`), JSON.stringify(report, null, 1));
const worstText = report.filter(r => r.textContrast).sort((a, b) => a.textContrast - b.textContrast)[0];
const worstArrow = report.filter(r => r.arrowContrast).sort((a, b) => a.arrowContrast - b.arrowContrast)[0];
const bad = report.filter(r => r.error || r.clipped || r.textContrast < 4.5 || r.arrowContrast < 3 || r.arrowGap < 6);
console.log(`${report.length} tiles measured. Lowest name contrast ${worstText.textContrast}:1 (${worstText.where} ${worstText.theme} ${worstText.size}, behind ${worstText.textBg}); lowest arrow contrast ${worstArrow.arrowContrast}:1 (${worstArrow.where} ${worstArrow.theme}).`);
for (const b of bad) console.log("CHECK", JSON.stringify(b));
console.log(`${bad.length} to look at. Shots: ${out}`);
