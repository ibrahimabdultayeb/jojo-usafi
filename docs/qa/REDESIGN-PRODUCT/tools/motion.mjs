// Motion frames: the painted screen (Chrome screencast, real time) laid out as filmstrips,
// plus every-frame samples of the moving values. Local server only.
// Usage: node motion.mjs [out-folder]   (writes motion-*.png and motion-samples.json)
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const out = path.resolve(here, "..", process.argv[2] ?? "shots/motion");
mkdirSync(out, { recursive: true });
const MULTIX = "/product/multix-multipurpose-detergent-lemon-fresh";
const samples = {};
// Written at the very end: a development server recompiles when files change mid-run.
const pending = [];

const browser = await chromium.launch();
async function open(url, { width = 390, height = 844, reduce = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
  const page = await ctx.newPage();
  await page.goto(base + url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
  await page.evaluate(() => document.querySelector("nextjs-portal")?.remove());
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}
/** Records painted frames while `act` runs, then returns those inside [0, ms] after the action. */
async function record(page, cdp, act, ms) {
  const frames = [];
  cdp.on("Page.screencastFrame", async f => { frames.push({ t: f.metadata.timestamp * 1000, data: Buffer.from(f.data, "base64") }); await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  // JPEG keeps up with the screen (PNG encoding lags behind and drops the in-between frames).
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
  await page.waitForTimeout(250);
  const t0 = Date.now();
  await act();
  await page.waitForTimeout(ms + 150);
  await cdp.send("Page.stopScreencast");
  return frames.filter(f => f.t >= t0 - 20).map(f => ({ ...f, t: Math.round(f.t - t0) })).filter(f => f.t <= ms);
}
/** Picks `n` frames spread over time and lays them side by side (cropped), each labelled with its ms. */
async function strip(name, frames, crop, n = 8, note = "") {
  if (!frames.length) { console.log(`${name}: no frames`); return; }
  const picks = [];
  const last = frames.at(-1).t;
  for (let i = 0; i < n; i++) {
    const target = (last * i) / (n - 1);
    picks.push(frames.reduce((a, b) => (Math.abs(b.t - target) < Math.abs(a.t - target) ? b : a)));
  }
  const unique = [...new Set(picks)];
  const tiles = await Promise.all(unique.map(f => sharp(f.data).extract(crop).png().toBuffer()));
  const gap = 8, head = 26, w = crop.width, h = crop.height;
  const label = t => Buffer.from(`<svg width="${w}" height="${head}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0a1b3d"/><text x="8" y="18" font-family="Arial" font-size="13" font-weight="700" fill="#fff">${t} ms</text></svg>`);
  const title = Buffer.from(`<svg width="${unique.length * (w + gap)}" height="30" xmlns="http://www.w3.org/2000/svg"><text x="4" y="20" font-family="Arial" font-size="15" font-weight="700" fill="#0a1b3d">${name}${note ? " - " + note : ""} (${frames.length} painted frames)</text></svg>`);
  const png = await sharp({ create: { width: unique.length * (w + gap), height: h + head + 30, channels: 3, background: "#ffffff" } })
    .composite([{ input: title, left: 0, top: 0 }, ...unique.flatMap((f, i) => [
      { input: label(f.t), left: i * (w + gap), top: 30 },
      { input: tiles[i], left: i * (w + gap), top: 30 + head },
    ])])
    .png().toBuffer();
  pending.push([path.join(out, `motion-${name}.png`), png]);
  console.log(`${name}: ${frames.length} frames -> motion-${name}.png`);
}
/** Samples `fn` every animation frame for `ms`. */
const sampler = (page, fn, ms) => page.evaluate(([src, ms]) => {
  const f = new Function(`return (${src})()`);
  window.__s = [];
  const t0 = performance.now();
  const tick = () => { window.__s.push({ t: Math.round(performance.now() - t0), ...f() }); if (performance.now() - t0 < ms) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}, [fn.toString(), ms]);
const rect = async (page, sel, pad = 8) => {
  const r = await page.locator(sel).boundingBox();
  const vw = page.viewportSize();
  const left = Math.max(0, Math.floor(r.x - pad)), top = Math.max(0, Math.floor(r.y - pad));
  return { left, top, width: Math.min(vw.width - left, Math.ceil(r.width + pad * 2)), height: Math.min(vw.height - top, Math.ceil(r.height + pad * 2)) };
};

try {
  // 1. Add To Cart: the quantity and the button glide their widths together (380ms); nothing below moves.
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-5lt`);
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(300);
    const crop = await rect(page, ".pdp-add-row", 12);
    const frames = await record(page, cdp, async () => {
      await sampler(page, () => { const r = document.querySelector(".pdp-add-row"); const p = document.querySelector("[data-pdp=promises]"); return { stepper: +r.children[0].getBoundingClientRect().width.toFixed(1), button: +r.children[1].getBoundingClientRect().width.toFixed(1), rowsTop: +p.getBoundingClientRect().top.toFixed(1) }; }, 600);
      await page.locator(".pdp-add-row > button").click();
    }, 520);
    samples.addGlide = await page.evaluate(() => window.__s);
    await strip("add-to-cart-glide-390", frames, crop, 8, "380ms cubic-bezier(.32,.72,0,1)");
    await ctx.close();
  }

  // 2. Swipe from 5LT to 750ML: the photo follows the finger, settles, the page becomes 750ML; no scroll.
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-5lt`);
    const box = await page.locator("[data-pdp=frame]").boundingBox();
    const crop = { left: 0, top: Math.floor(box.y), width: 390, height: Math.min(844 - Math.floor(box.y), Math.ceil(box.height + 120)) };
    const frames = await record(page, cdp, async () => {
      await sampler(page, () => { const t = document.querySelector(".pdp-track"); return { x: +(new DOMMatrix(getComputedStyle(t).transform).m41).toFixed(1), y: scrollY, url: location.pathname.slice(-5) }; }, 1400);
      const y = box.y + box.height / 2, x0 = 120;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
      for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + i * 14, y }] }); await page.waitForTimeout(16); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }, 1300);
    samples.swipe = await page.evaluate(() => window.__s).catch(() => null);
    await strip("swipe-between-sizes-390", frames, crop, 9, "finger, settle 320ms, then the 750ML page");
    await ctx.close();
  }

  // 2b. The drag itself, held still at set distances (the recorder drops frames during synthetic touches).
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-5lt`);
    const box = await page.locator("[data-pdp=frame]").boundingBox();
    const clip = { x: 0, y: Math.floor(box.y), width: 390, height: Math.ceil(box.height) };
    const y = box.y + box.height / 2, x0 = 100;
    const frames = [];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
    for (const dx of [0, 30, 60, 100, 140, 180]) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + dx + 1, y }] });
      await page.waitForTimeout(120);
      const shift = await page.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector(".pdp-track")).transform).m41 + 390));
      frames.push({ t: `finger +${dx}px, photo +${shift}px`, data: await page.screenshot({ clip }) });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const w = 390, h = clip.height, head = 26, gap = 8;
    const label = t => Buffer.from(`<svg width="${w}" height="${head}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0a1b3d"/><text x="8" y="18" font-family="Arial" font-size="13" font-weight="700" fill="#fff">${t}</text></svg>`);
    const png = await sharp({ create: { width: frames.length * (w + gap), height: h + head, channels: 3, background: "#ffffff" } })
      .composite(frames.flatMap((f, i) => [{ input: label(f.t), left: i * (w + gap), top: 0 }, { input: f.data, left: i * (w + gap), top: head }]))
      .png().toBuffer();
    pending.push([path.join(out, "motion-swipe-drag-390.png"), png]);
    console.log(`swipe-drag-390: ${frames.map(f => f.t).join(" | ")}`);
    await page.waitForTimeout(800);
    await ctx.close();
  }

  // 3. Tapping a size chip lower down: photo cross-fade (300ms) and a gentle glide up to it, never to the top.
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-750ml`);
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.waitForTimeout(300);
    const frames = await record(page, cdp, async () => {
      await page.evaluate(() => {
        window.__s = [];
        const t0 = performance.now();
        const tick = () => {
          const imgs = [...document.querySelectorAll("[data-pdp=slide][data-current=true] img")];
          window.__s.push({ t: Math.round(performance.now() - t0), y: scrollY, layers: imgs.map(i => +getComputedStyle(i).opacity).join("/") });
          if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await page.locator(".pdp-chip", { hasText: "5LT" }).click();
    }, 1400);
    samples.chip = await page.evaluate(() => window.__s);
    await strip("size-chip-crossfade-and-glide-390", frames, { left: 0, top: 0, width: 390, height: 844 }, 8, "cross-fade 300ms, glide 380-700ms");
    await ctx.close();
  }

  // 4. The bottom bar slides up once the in-page Add has scrolled away (240ms).
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-5lt`);
    const frames = await record(page, cdp, async () => {
      await page.evaluate(() => { const r = document.querySelector(".pdp-add-row").getBoundingClientRect(); window.scrollTo(0, scrollY + r.bottom + 60); });
    }, 500);
    await strip("bottom-bar-slides-in-390", frames, { left: 0, top: 844 - 150, width: 390, height: 150 }, 7, "240ms cubic-bezier(.2,.8,.2,1)");
    await ctx.close();
  }

  // 5. Reduced motion: the same swipe changes the photo without sliding.
  {
    const { ctx, page, cdp } = await open(`${MULTIX}-5lt`, { reduce: true });
    const box = await page.locator("[data-pdp=frame]").boundingBox();
    const frames = await record(page, cdp, async () => {
      const y = box.y + box.height / 2, x0 = 120;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
      for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + i * 14, y }] }); await page.waitForTimeout(16); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }, 900);
    await strip("swipe-reduced-motion-390", frames, { left: 0, top: Math.floor(box.y), width: 390, height: Math.ceil(box.height) }, 6, "no slide after release");
    await ctx.close();
  }
} finally { await browser.close(); }
for (const [file, data] of pending) writeFileSync(file, data);
writeFileSync(path.join(out, "motion-samples.json"), JSON.stringify(samples, null, 1));
console.log("samples -> motion-samples.json");
