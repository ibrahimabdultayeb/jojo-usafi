// ADM-MOTION-R0 frame-strip helper. LOCAL ONLY.
//
// How a strip is made:
//  1. Chrome's own animation clock (CDP Animation.setPlaybackRate) is slowed
//     to `slow` (default 0.25), so CSS animations, CSS transitions and Web
//     Animations run 4x slower while the network and JavaScript run at normal
//     speed. Frames are then shot at real time = animation time / slow, which
//     makes "0, 60, 120, 200, 400 ms" frames accurate despite screenshot cost.
//     requestAnimationFrame-driven JS (e.g. the KPI number tween) is NOT
//     slowed — use slow: 1 for those and read the measured real time label.
//  2. A recorder in the page logs every animationstart / transitionrun event,
//     every running Animation's duration+easing (document.getAnimations()),
//     DOM additions/removals with real timestamps, layout-shift entries, and
//     where keyboard focus was before and after.
//  3. Frames are resized and stitched with sharp into one JPEG < 150 KB.
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const DESCRIBE = `window.__d = (el) => {
  if (!el || !el.tagName) return String(el);
  const cls = typeof el.className === "string" ? el.className.split(/\\s+/).filter(Boolean).slice(0, 2).join(".") : "";
  const label = el.getAttribute("aria-label") || el.getAttribute("role") || "";
  return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (cls ? "." + cls : "") + (label ? "[" + label.slice(0, 30) + "]" : "");
};`;

// The recorder is installed at document start on every page (so full page
// loads are measured from navigation start) and reset before each action.
const RECORDER = `(() => {
  const rec = { t0: performance.now(), events: [], added: 0, removed: 0, text: 0, firstMut: null, lastMut: null, shifts: [], anims: {} };
  window.__rec = rec;
  window.__recReset = () => { const r = window.__rec; r.t0 = performance.now(); r.events = []; r.added = 0; r.removed = 0; r.text = 0; r.firstMut = null; r.lastMut = null; r.shifts = []; r.anims = {}; r.focusBefore = window.__d(document.activeElement); };
  const now = () => Math.round(performance.now() - window.__rec.t0);
  const push = (kind) => (e) => { const r = window.__rec; if (r.events.length < 200) r.events.push({ kind, name: e.animationName || e.propertyName, el: window.__d(e.target), t: now() }); };
  for (const k of ["animationstart", "transitionrun", "animationcancel", "transitioncancel"]) document.addEventListener(k, push(k), true);
  new MutationObserver((list) => {
    const r = window.__rec;
    for (const m of list) {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (el?.closest?.(".admin-waves") || el?.tagName === "CANVAS") continue;
      r.added += m.addedNodes.length; r.removed += m.removedNodes.length; if (m.type === "characterData") r.text++;
      const t = now(); if (r.firstMut === null) r.firstMut = t; r.lastMut = t;
    }
  }).observe(document, { childList: true, subtree: true, characterData: true });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__rec.shifts.push({ v: +e.value.toFixed(4), input: e.hadRecentInput, t: now(), src: (e.sources || []).slice(0, 2).map(s => window.__d(s.node)) }); }).observe({ type: "layout-shift", buffered: false }); } catch {}
})();`;

export async function prepareContext(context) {
  await context.addInitScript(DESCRIBE + "\n" + RECORDER);
}

function installRecorder() { window.__recReset?.(); }

function snapshotAnimations() {
  const rec = window.__rec; if (!rec) return;
  for (const a of document.getAnimations()) {
    const t = a.effect?.getTiming?.() ?? {};
    const kf = a.effect?.getKeyframes?.() ?? [];
    const name = a.animationName || a.transitionProperty || a.id || "waapi";
    let easing = t.easing && t.easing !== "linear" ? t.easing : (kf.find(k => k.easing && k.easing !== "linear")?.easing ?? "linear");
    if (easing.startsWith("linear(")) easing = "linear(spring/overshoot)";
    const target = window.__d(a.effect?.target);
    const key = name + "|" + target;
    if (!rec.anims[key]) rec.anims[key] = { type: a.constructor.name, name, duration: t.duration, delay: t.delay, easing, iterations: t.iterations, target };
  }
}

export async function strip(page, outDir, id, title, action, opts = {}) {
  const { slow = 0.25, times = [0, 60, 120, 200, 400], settle = 1500, clip: clipSel = null, pad = 24, after = null } = opts;
  const vp = page.viewportSize();
  let clip = null;
  if (clipSel && typeof clipSel === "object") clip = clipSel;
  else if (clipSel) {
    const box = await page.locator(clipSel).first().boundingBox().catch(() => null);
    if (box) {
      const x = Math.max(0, box.x - pad), y = Math.max(0, box.y - pad);
      clip = { x, y, width: Math.min(vp.width - x, box.width + pad * 2), height: Math.min(vp.height - y, box.height + pad * 2) };
      if (clip.width < 40 || clip.height < 40) clip = null;
    }
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: slow });
  await page.evaluate(installRecorder);
  const result = { id, title, viewport: `${vp.width}x${vp.height}`, slow, frames: [], error: null };
  try {
    await action();
  } catch (e) { result.error = "action: " + e.message.split("\n")[0]; }
  const t0 = Date.now();
  const bufs = [];
  for (const at of times) {
    const wait = t0 + at / slow - Date.now();
    if (wait > 0) await sleep(wait);
    const real = Date.now() - t0;
    await page.evaluate(snapshotAnimations).catch(() => {});
    const buf = await page.screenshot({ type: "jpeg", quality: 72, clip: clip ?? undefined, scale: "css", timeout: 5000 }).catch(() => null);
    bufs.push({ buf, label: slow === 1 ? `${real} ms` : `${at} ms anim · ${real} ms real` });
    result.frames.push({ at, real });
  }
  await sleep(settle);
  if (after) { try { await after(); } catch (e) { result.error = (result.error ? result.error + "; " : "") + "after: " + e.message.split("\n")[0]; } }
  await page.evaluate(snapshotAnimations).catch(() => {});
  const final = await page.screenshot({ type: "jpeg", quality: 72, clip: clip ?? undefined, scale: "css", timeout: 5000 }).catch(() => null);
  bufs.push({ buf: final, label: "settled" });
  const rec = await page.evaluate(() => { const r = window.__rec; r.focusAfter = window.__d(document.activeElement); return r; }).catch(() => null);
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 }).catch(() => {});
  await cdp.detach().catch(() => {});
  if (rec) {
    result.anims = Object.values(rec.anims).filter(a => a.iterations !== Infinity || /loader|lattice|spinner|pulse|skeleton/i.test(a.name + a.target));
    result.events = rec.events;
    result.dom = { added: rec.added, removed: rec.removed, textEdits: rec.text, firstMs: rec.firstMut, lastMs: rec.lastMut };
    result.cls = +rec.shifts.reduce((s, e) => s + e.v, 0).toFixed(4);
    result.clsNoInput = +rec.shifts.filter(e => !e.input).reduce((s, e) => s + e.v, 0).toFixed(4);
    result.shifts = rec.shifts.slice(0, 6);
    result.focus = { before: rec.focusBefore, after: rec.focusAfter };
  }
  result.url = page.url().replace(/^https?:\/\/[^/]+/, "");
  result.image = await stitch(bufs, join(outDir, id + ".jpg"), title);
  return result;
}

async function stitch(bufs, file, title) {
  const ok = bufs.filter(b => b.buf);
  if (!ok.length) return null;
  const meta = await sharp(ok[0].buf).metadata();
  const maxW = ok.length > 6 ? 300 : 360, maxH = 320;
  const scale = Math.min(maxW / meta.width, maxH / meta.height, 1);
  const w = Math.round(meta.width * scale), h = Math.round(meta.height * scale);
  const gap = 6, labelH = 18, headH = 22;
  const W = ok.length * w + (ok.length + 1) * gap, H = headH + h + labelH + gap * 2;
  const esc = (s) => s.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
  const layers = [];
  for (let i = 0; i < ok.length; i++) {
    const img = await sharp(ok[i].buf).resize(w, h).toBuffer();
    layers.push({ input: img, left: gap + i * (w + gap), top: headH });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>text{font:12px Arial,sans-serif;fill:#e8e8e8}</style>
  <text x="${gap}" y="15" style="font-weight:bold">${esc(title)}</text>
  ${ok.map((b, i) => `<text x="${gap + i * (w + gap)}" y="${headH + h + 14}">${esc(b.label)}</text>`).join("")}</svg>`;
  layers.push({ input: Buffer.from(svg), left: 0, top: 0 });
  let q = 70, out;
  do {
    out = await sharp({ create: { width: W, height: H, channels: 3, background: "#1a1a1a" } }).composite(layers).jpeg({ quality: q }).toBuffer();
    q -= 10;
  } while (out.length > 150 * 1024 && q > 20);
  writeFileSync(file, out);
  return { file: file.split(/[\\/]/).pop(), kb: Math.round(out.length / 1024) };
}
