// MOB-HOME-B audit + rating. Server on :3005.
//   node docs/qa/MOB-HOME-B/audit.mjs <before|after> [shots]     (env PART=a|b to split the matrix)
// Rates five sections per device with the shared rubric (start 10, subtract) from MEASURED findings.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [label = "after", shots = ""] = process.argv.slice(2);
const PART = process.env.PART ?? "all";
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });

const PHONES = [[320, 568, 3], [360, 640, 3], [375, 667, 3], [390, 844, 3], [412, 915, 3], [430, 932, 3]];
const DEVICES = [
  ...PHONES.map(([w, h, d]) => ({ w, h, d, name: `${w}x${h}` })),
  { w: 844, h: 390, d: 3, name: "844x390-landscape" },
  { w: 768, h: 1024, d: 2, name: "768x1024" },
  { w: 820, h: 1180, d: 2, name: "820x1180" },
  ...PHONES.map(([w, h, d]) => ({ w, h: h - 110, d, name: `${w}x${h - 110}-bar` })),
  { w: 768, h: 914, d: 2, name: "768x914-bar" },
  { w: 820, h: 1070, d: 2, name: "820x1070-bar" },
];
const SECTIONS = ["shelf", "surfex", "ordering", "closing", "footer"];

async function jpeg(page, name, clip) {
  const path = join(frames, name + ".jpg");
  for (const quality of [55, 42, 32, 24]) { await page.screenshot({ path, type: "jpeg", quality, clip }); if (statSync(path).size < 150 * 1024) return; }
}

/** All measurements for one section, run inside the page. Returns { findings: {cat: [text]} }. */
const MEASURE = `(section) => {
  const vw = innerWidth, vh = innerHeight;
  const root = { shelf: "#featured-products", surfex: ".showroom-surfex", ordering: "#how-ordering-works", closing: ".showroom-closing", footer: ".showroom-footer" }[section];
  const el = document.querySelector(root);
  const f = { overflow: [], cut: [], text: [], tap: [], spacing: [], safe: [], pictures: [], motion: [], landscape: [] };
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0"; };
  const name = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "");
  const inRail = (e) => !!e.closest(".showroom-shelf-rail");
  if (!el) { f.cut.push("section missing"); return f; }
  const doc = document.documentElement.scrollWidth - vw;
  if (doc > 0) f.overflow.push("page scrolls sideways by " + doc + "px");
  const sr = el.getBoundingClientRect();
  if (sr.width > vw + 1) f.overflow.push("section wider than screen " + Math.round(sr.width));
  const all = [...el.querySelectorAll("*")].filter(vis);
  for (const e of all) {
    if (inRail(e)) continue;
    const r = e.getBoundingClientRect();
    if (e.closest(".showroom-shelf-bar")) continue;
    if (r.right > vw + 1 || r.left < -1) { if (!e.closest("video") && getComputedStyle(e).position !== "absolute") f.cut.push(name(e) + " outside screen (" + Math.round(r.left) + ".." + Math.round(r.right) + ")"); }
    if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible") f.cut.push(name(e) + " text clipped");
    if (e.children.length === 0 && (e.textContent || "").trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline") f.cut.push(name(e) + " text wider than its box");
  }
  // text size: body copy >= 14, small labels/captions >= 12
  for (const e of all) {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (inRail(e) && e.closest(".showroom-shelf-bar")) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    const tag = e.tagName;
    const isLabel = e.matches(".showroom-label, .showroom-step-number, small, figcaption, figcaption *, .showroom-shelf-product > span, .showroom-footer-bottom, .showroom-footer-bottom *");
    const min = isLabel ? 12 : 14;
    if (fs < min - 0.01) f.text.push(name(e) + " " + fs + "px (<" + min + ") \\"" + e.textContent.trim().slice(0, 24) + "\\"");
  }
  // tap targets
  for (const e of [...el.querySelectorAll("a, button, input, select, textarea, [role=button]")].filter(vis)) {
    if (e.closest(".showroom-shelf-bar")) continue;
    const r = e.getBoundingClientRect();
    if (r.bottom < 0 || r.top > document.documentElement.scrollHeight) continue;
    if (e.matches("a") && getComputedStyle(e).display === "inline" && r.height < 44) { f.tap.push(name(e) + " inline link " + Math.round(r.height) + "px"); continue; }
    if (Math.min(r.width, r.height) < 43.5) f.tap.push(name(e) + " " + Math.round(r.width) + "x" + Math.round(r.height) + " \\"" + (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 18) + "\\"");
  }
  // pictures
  for (const img of [...el.querySelectorAll("img")].filter(vis)) {
    const r = img.getBoundingClientRect();
    if (r.height < 110 && !img.closest("footer")) f.pictures.push("image only " + Math.round(r.width) + "x" + Math.round(r.height));
    const fit = getComputedStyle(img).objectFit;
    if (fit === "fill" && img.naturalWidth && Math.abs(img.naturalWidth / img.naturalHeight - r.width / r.height) > 0.06) f.pictures.push("image squashed");
  }
  const vid = el.querySelector("video");
  if (vid) {
    const r = vid.getBoundingClientRect();
    const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home") || document.body).getPropertyValue("--showroom-nav-height")) || 60;
    if (r.width > vw + 1) f.cut.push("video wider than screen");
    if (r.height > vh - nav) f.cut.push("video taller than the visible screen (" + Math.round(r.height) + " > " + Math.round(vh - nav) + ")");
    if (r.width < 200) f.pictures.push("video too small");
  }
  // section specifics
  if (section === "shelf") {
    const rail = el.querySelector(".showroom-shelf-rail"), card = el.querySelector(".showroom-shelf-card");
    const rr = rail.getBoundingClientRect(), cr = card.getBoundingClientRect();
    const shown = (Math.min(rr.right, vw) - Math.max(rr.left, 0) - 16) / (cr.width + 20);
    if (vw < 640 && (shown < 1.15 || shown > 1.6)) f.spacing.push("shows " + shown.toFixed(2) + " cards (want 1.2-1.5 so swiping is obvious)");
    const bar = el.querySelector(".showroom-shelf-bar");
    if (!bar || bar.hidden) f.spacing.push("custom scrollbar not visible");
    if (rail.scrollWidth - rail.clientWidth > 0 && getComputedStyle(rail).scrollbarWidth !== "none") f.spacing.push("native scrollbar showing");
    const img = el.querySelector(".showroom-shelf-image img"); if (img && img.getBoundingClientRect().height < 150) f.pictures.push("product picture small");
  }
  if (section === "surfex") {
    const lay = el.querySelector(".showroom-surfex-layout");
    const stage = el.querySelector(".showroom-surfex-stage");
    if (el.hasAttribute("data-scroll-video")) { const sr2 = stage.getBoundingClientRect(); if (sr2.height > vh) f.cut.push("pinned panel taller than screen"); }
    const g = [...lay.children].map((c) => c.getBoundingClientRect());
    if (vw < 900 && g[1] && g[0] && Math.abs(g[1].top - g[0].bottom) > 80) f.spacing.push("gap between text and video " + Math.round(g[1].top - g[0].bottom));
    if (vh <= 460 && vid && vid.getBoundingClientRect().height > vh * 0.9) f.landscape.push("video fills landscape screen with no room for text");
  }
  if (section === "ordering") {
    for (const li of el.querySelectorAll(".showroom-order-steps li")) {
      const lr = li.getBoundingClientRect();
      for (const t of li.querySelectorAll("h3, p")) { if (t.scrollWidth > t.clientWidth + 1) f.cut.push("step text overflows"); }
      if (vw >= 640 && vw < 900 && lr.width < 150) f.spacing.push("five steps squeezed into " + Math.round(lr.width) + "px columns on a tablet");
    }
    if (vw < 640) { const ic = el.querySelector(".showroom-step-icon").getBoundingClientRect(); const li = el.querySelector(".showroom-order-steps li").getBoundingClientRect(); if (li.width - 61 < 150) f.spacing.push("step text column only " + Math.round(li.width - 61) + "px wide"); }
  }
  if (section === "closing") {
    const h2 = el.querySelector("h2"); if (h2.scrollWidth > h2.clientWidth + 1) f.cut.push("headline overflows");
    if (vw < 380 && parseFloat(getComputedStyle(h2).fontSize) > 40) f.spacing.push("headline " + getComputedStyle(h2).fontSize + " too large for a " + vw + "px screen");
    const wrap = el.querySelector(".showroom-wrap"); const pad = parseFloat(getComputedStyle(wrap).paddingTop); if (vw < 640 && pad > vh * 0.2) f.spacing.push("top padding " + Math.round(pad) + "px is large on a small screen");
  }
  if (section === "footer") {
    const bottom = el.querySelector(".showroom-footer-bottom");
    const css = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join("\\n");
    if (!/safe-area-inset-bottom/.test(css.slice(css.indexOf(".showroom-footer"))) ) f.safe.push("footer has no safe-area-inset-bottom padding");
    const dock = document.querySelector('[data-qa="mobile-dock"]');
    if (dock && vis(dock) && bottom) {
      // measured separately at the very end of the page (see runner)
    }
    const grid = el.querySelector(".showroom-footer-grid"); const gs = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    if (vw < 640 && gs > 2) f.spacing.push("footer has " + gs + " columns on a phone");
  }
  if (section !== "footer" && vh <= 460 && f.cut.length) f.landscape.push("landscape: " + f.cut[0]);
  return f;
}`;

const DEDUCT = { overflow: 3, cut: 2, motion: 2, text: 1, tap: 1, spacing: 1, safe: 1, pictures: 1, landscape: 1 };
const rate = (f) => Math.max(0, 10 - Object.entries(DEDUCT).reduce((n, [k, v]) => n + (f[k]?.length ? v : 0), 0));

const browser = await chromium.launch();
const out = [];

async function auditDevice(dev, locale, reduced) {
  const ctx = await browser.newContext({ viewport: { width: dev.w, height: dev.h }, deviceScaleFactor: dev.d, isMobile: true, hasTouch: true, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(500);
  const sel = { shelf: "#featured-products", surfex: ".showroom-surfex", ordering: "#how-ordering-works", closing: ".showroom-closing", footer: ".showroom-footer" };
  for (const section of SECTIONS) {
    // Walk down to the section in wheel-sized steps so scroll-driven code runs as it would for a visitor.
    await page.evaluate((s) => { const nav = 60; const t = document.querySelector(s).getBoundingClientRect().top + scrollY - nav - 8; const start = scrollY; const steps = 6; return new Promise((res) => { let i = 0; const tick = () => { i++; window.scrollTo({ top: start + ((t - start) * i) / steps, behavior: "instant" }); if (i < steps) setTimeout(tick, 60); else res(); }; tick(); }); }, sel[section]);
    await page.waitForTimeout(900);
    const findings = await page.evaluate(`(${MEASURE})(${JSON.stringify(section)})`);
    if (section === "ordering" && !reduced) {
      // progress: 0 when the painted track first appears, 1 when the section is fully in view
      const p = await page.evaluate(async () => {
        const track = () => document.querySelector(".showroom-order-steps .showroom-step-line i").getBoundingClientRect().top;
        const place = async (which, target) => { for (let i = 0; i < 6; i++) { const cur = which === "track" ? track() : document.querySelector("#how-ordering-works").getBoundingClientRect().bottom; const d = cur - target; if (Math.abs(d) < 0.6) break; window.scrollBy({ top: d, behavior: "instant" }); await new Promise((r) => setTimeout(r, 200)); } await new Promise((r) => setTimeout(r, 250)); return +(document.querySelector(".showroom-order-steps").style.getPropertyValue("--order-progress") || NaN); };
        const first = await place("track", innerHeight - 24);
        const last = await place("section", innerHeight);
        return { first, last };
      });
      if (!(p.first === 0)) findings.motion.push("progress not 0 when track first visible (" + p.first + ")");
      if (!(p.last === 1)) findings.motion.push("progress not 100% when section fully in view (" + p.last + ")");
    }
    if (section === "footer") {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await page.waitForTimeout(500);
      const clash = await page.evaluate(() => {
        const dock = document.querySelector('[data-qa="mobile-dock"]'); const bottom = document.querySelector(".showroom-footer-bottom");
        if (!dock || !bottom) return null;
        const d = dock.getBoundingClientRect(), b = bottom.getBoundingClientRect();
        return getComputedStyle(dock).display !== "none" && d.height > 0 && b.bottom > d.top + 1 ? Math.round(b.bottom - d.top) : 0;
      });
      if (clash) findings.safe.push("fixed bottom dock covers the last " + clash + "px of the footer");
    }
    if (shots && ["390x844", "320x568", "844x390-landscape", "768x1024", "390x734-bar"].includes(dev.name) && !reduced && locale === "en") {
      await jpeg(page, `${label}-${section}-${dev.name}`);
    }
    out.push({ device: dev.name, locale, reduced, section, rating: rate(findings), findings, errors: errors.length });
  }
  await ctx.close();
}

const queue = [];
for (const dev of DEVICES.filter((d) => !process.env.DEV || process.env.DEV.split(",").includes(d.name))) for (const locale of ["en", "sw"]) for (const reduced of [false, true]) queue.push([dev, locale, reduced]);
const mine = queue.filter((_, i) => PART === "all" || (PART === "a" ? i % 2 === 0 : i % 2 === 1));
for (let i = 0; i < mine.length; i += 4) await Promise.all(mine.slice(i, i + 4).map((args) => auditDevice(...args).catch((e) => out.push({ error: String(e).slice(0, 200), args: [args[0].name, args[1], args[2]] }))));
await browser.close();

writeFileSync(join(here, `audit-${label}${PART === "all" ? "" : "-" + PART}.json`), JSON.stringify(out, null, 2));
const rated = out.filter((o) => o.section);
for (const section of SECTIONS) {
  const rows = rated.filter((o) => o.section === section);
  const min = Math.min(...rows.map((r) => r.rating));
  const avg = rows.reduce((n, r) => n + r.rating, 0) / rows.length;
  console.log(section.padEnd(9), "runs", rows.length, "min", min, "avg", avg.toFixed(2));
}
console.log("errors in run:", out.filter((o) => o.error).length);
