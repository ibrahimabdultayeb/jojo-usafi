// Ink centring of every number, label and icon inside the product page's buttons (phones/tablets).
// Text ink comes from canvas metrics on the computed font, placed on the DOM baseline; icon ink
// from the SVG geometry. Fails anything more than 0.5px off centre. Local server only.
import { chromium } from "playwright";

const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const LIMIT = 0.5;
const sizes = (process.env.SIZES ?? "320x568,360x800,390x844,430x932,844x390,768x1024,820x1180,1023x768").split(",").map(s => s.split("x").map(Number));
const slugs = (process.env.SLUGS ?? "multix-multipurpose-detergent-lemon-fresh-5lt,zaptic-antiseptic-250ml,simba-car-wash-shampoo-5lt,ozone-liquid-laundry-detergent-ocean-breeze-5lt").split(",");

const measure = () => {
  const out = [];
  const canvas = document.createElement("canvas").getContext("2d");
  const visible = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && +cs.opacity > 0.5 && !el.closest('[aria-hidden="true"][data-pdp-bar]'); };
  const shown = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.5) return false; } return true; };
  const metrics = (el, text) => {
    const cs = getComputedStyle(el);
    canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return canvas.measureText(text);
  };
  // Numbers: the glyphs' own ink. Words: centred like type is - the advance box across, and the
  // band from the baseline to the capital height up and down (descenders such as "p" do not count).
  const textInk = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && shown(n.parentElement) ? 1 : 2 });
    const boxes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const range = document.createRange();
      const text = n.textContent.replace(/^\s+|\s+$/g, "");
      const start = n.textContent.indexOf(text);
      range.setStart(n, start); range.setEnd(n, start + text.length);
      const r = range.getClientRects()[0];
      if (!r) continue;
      const m = metrics(n.parentElement, text);
      const baseline = r.top + m.fontBoundingBoxAscent;
      if (/^[\d,.\s]+$/.test(text)) {
        boxes.push({ l: r.left - m.actualBoundingBoxLeft, r: r.left + m.actualBoundingBoxRight, t: baseline - m.actualBoundingBoxAscent, b: baseline + m.actualBoundingBoxDescent });
      } else {
        const cap = metrics(n.parentElement, "H").actualBoundingBoxAscent;
        boxes.push({ l: r.left, r: r.right, t: baseline - cap, b: baseline });
      }
    }
    return boxes;
  };
  const iconInk = svg => {
    const g = svg.getBBox(), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect();
    const sx = r.width / (vb.width || r.width), sy = r.height / (vb.height || r.height);
    return { l: r.left + (g.x - vb.x) * sx, r: r.left + (g.x - vb.x + g.width) * sx, t: r.top + (g.y - vb.y) * sy, b: r.top + (g.y - vb.y + g.height) * sy };
  };
  const union = list => list.reduce((a, b) => ({ l: Math.min(a.l, b.l), r: Math.max(a.r, b.r), t: Math.min(a.t, b.t), b: Math.max(a.b, b.b) }));
  const check = (name, ref, ink, axes = "xy") => {
    if (!ink) return;
    const R = ref.getBoundingClientRect();
    const dx = (ink.l + ink.r) / 2 - (R.left + R.width / 2), dy = (ink.t + ink.b) / 2 - (R.top + R.height / 2);
    out.push({ name, dx: axes.includes("x") ? +dx.toFixed(2) : 0, dy: axes.includes("y") ? +dy.toFixed(2) : 0 });
  };
  const icons = el => [...el.querySelectorAll("svg")].filter(s => shown(s) && visible(s)).map(iconInk);

  const row = document.querySelector(".pdp-add-row");
  if (row && shown(row)) {
    const [stepper, add] = row.children;
    const [minus, middle, plus] = stepper.children;
    for (const [n, b] of [["stepper minus/bin", minus], ["stepper plus", plus]]) { const i = icons(b); if (i.length) check(n, b, union(i)); }
    const input = middle.querySelector("input");
    const number = [...middle.querySelectorAll("span")].find(s => shown(s) && s.textContent.trim());
    if (number) check("in-cart number", middle, union(textInk(number)));
    else if (input && +getComputedStyle(input).opacity > 0.5) {
      // Centred text in an input: advance box centred; ink offset from the measured glyphs.
      const m = metrics(input, input.value), R = input.getBoundingClientRect(), cs = getComputedStyle(input);
      const cx = R.left + R.width / 2, w = m.width;
      const contentTop = R.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop), contentH = R.height - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const baseline = contentTop + (contentH - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      check("quantity number", middle, { l: cx - w / 2 - m.actualBoundingBoxLeft, r: cx - w / 2 + m.actualBoundingBoxRight, t: baseline - m.actualBoundingBoxAscent, b: baseline + m.actualBoundingBoxDescent });
    }
    const label = [...add.querySelectorAll(":scope > span")].find(s => shown(s));
    if (label) check("Add/View Cart label", add, union([...textInk(label), ...icons(label)]));
  }
  const soldOut = document.querySelector(".pdp-actions > button:disabled");
  if (soldOut && shown(soldOut)) check("sold-out button label", soldOut, union(textInk(soldOut)));
  for (const chip of document.querySelectorAll(".pdp-chip")) if (shown(chip)) check(`chip ${chip.textContent.trim().slice(0, 6)}`, chip, union(textInk(chip.querySelector(".pdp-chip-size"))));
  const zoom = document.querySelector("[data-pdp=frame] .pdp-zoom-label");
  if (zoom && shown(zoom)) check("zoom label (icon + words)", zoom, union([...textInk(zoom), ...icons(zoom)]));
  for (const c of document.querySelectorAll(".pdp-promise-icon")) if (shown(c)) check("row icon in circle", c, union(icons(c)));
  for (const b of document.querySelectorAll("[data-pdp=folds] h2 button")) if (shown(b)) check("fold chevron (vertical)", b, union(icons(b)), "y");
  const back = document.querySelector(".pdp-back");
  if (back && shown(back)) { check("back chevron (vertical)", back, union(icons(back)), "y"); check("back words (vertical)", back, union(textInk(back)), "y"); }
  const bar = document.querySelector("[data-pdp-bar][data-visible=true] button");
  if (bar) { const s = [...bar.querySelectorAll("span")].find(x => shown(x)); if (s) check("bar button label", bar, union(textInk(s))); }
  for (const t of document.querySelectorAll("[data-pdp=thumbs] a")) if (shown(t)) { const img = t.querySelector("img"); if (img) { const r = img.getBoundingClientRect(); check("thumbnail photo", t, { l: r.left, r: r.right, t: r.top, b: r.bottom }); } }
  return out;
};

const browser = await chromium.launch();
const failures = [];
let checks = 0;
try {
  for (const lang of ["en", "sw"]) for (const slug of slugs) for (const [width, height] of sizes) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); } catch {} }, lang);
    const page = await ctx.newPage();
    await page.goto(`${base}${lang === "sw" ? "/sw" : ""}/product/${slug}`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
    await page.evaluate(() => document.fonts.ready);
    const states = [["first view", null]];
    const addable = await page.locator(".pdp-add-row").count();
    if (addable) states.push(["in cart", async () => { await page.locator(".pdp-add-row > button").click(); await page.waitForTimeout(500); }]);
    if (addable && width < 640 || (addable && height <= 500)) states.push(["bar shown", async () => {
      await page.evaluate(() => { const r = document.querySelector(".pdp-add-row").getBoundingClientRect(); window.scrollTo(0, scrollY + r.bottom + 80); });
      await page.waitForTimeout(500);
    }]);
    if (addable) states.push(["zoom open", async () => {
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200);
      await page.locator("[data-pdp=frame] [data-pdp=zoom]").click(); await page.waitForTimeout(300);
    }]);
    for (const [state, act] of states) {
      if (act) await act();
      const rows = state === "zoom open"
        ? await page.evaluate(() => { const b = document.querySelector("[role=dialog] button"); const s = b.querySelector("svg"); const g = s.getBBox(), vb = s.viewBox.baseVal, r = s.getBoundingClientRect(), R = b.getBoundingClientRect(); const k = r.width / vb.width; return [{ name: "zoom close icon", dx: +((r.left + (g.x + g.width / 2 - vb.x) * k) - (R.left + R.width / 2)).toFixed(2), dy: +((r.top + (g.y + g.height / 2 - vb.y) * k) - (R.top + R.height / 2)).toFixed(2) }]; })
        : await page.evaluate(measure);
      for (const r of rows) {
        checks++;
        if (Math.abs(r.dx) > LIMIT || Math.abs(r.dy) > LIMIT) failures.push(`${lang} ${width}x${height} ${slug.split("-")[0]} [${state}] ${r.name}: dx ${r.dx}, dy ${r.dy}`);
      }
    }
    await ctx.close();
  }
} finally { await browser.close(); }
const unique = [...new Set(failures.map(f => f.replace(/^\S+ \S+ \S+ /, "")))];
console.log(`${checks} centring checks, ${failures.length} over ${LIMIT}px`);
console.log(failures.slice(0, 60).join("\n"));
if (unique.length) console.log(`\nDistinct: ${unique.length}`);
process.exitCode = failures.length ? 1 : 0;
