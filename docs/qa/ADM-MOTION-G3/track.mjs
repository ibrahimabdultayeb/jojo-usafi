// Per-frame card position: node docs/qa/ADM-MOTION-G3/track.mjs [label]
// Records, every animation frame, the card's on-screen top (transforms included) and its layout top
// (transforms excluded), plus layout-shift entries, for: forgot → sent, and set-password load.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const label = process.argv[2] ?? "run";
const base = process.env.G3_BASE ?? "http://127.0.0.1:3007"; // a local `next start` on the local Supabase stack
const browser = await chromium.launch();
const TRACK = `(() => {
  const t = { frames: [], shifts: [] };
  window.__track = t;
  const t0 = performance.now();
  const layoutTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y - window.scrollY; };
  const tick = () => {
    const card = document.querySelector(".admin-auth-card, .admin-setup-panel");
    const link = card?.querySelector(".admin-auth-content a[href='/admin/sign-in']");
    if (card) t.frames.push({ t: Math.round(performance.now() - t0), seen: +card.getBoundingClientRect().top.toFixed(1), layout: layoutTop(card), h: card.offsetHeight, link: link ? +link.getBoundingClientRect().top.toFixed(1) : null });
    if (t.frames.length < 2000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) t.shifts.push({ t: Math.round(e.startTime - t0), v: +e.value.toFixed(4), input: e.hadRecentInput }); }).observe({ type: "layout-shift", buffered: true });
  window.__trackReset = () => { t.frames.length = 0; t.shifts.length = 0; };
})();`;

function summarise(name, track) {
  const f = track.frames;
  let seenJump = 0, layoutJump = 0, linkJump = 0, at = null;
  // Frames before the card has a size (page still arriving) are not movement.
  const g = f.filter((x) => x.h > 0);
  for (let i = 1; i < g.length; i++) {
    const s = Math.abs(g[i].seen - g[i - 1].seen), l = Math.abs(g[i].layout - g[i - 1].layout);
    if (s > seenJump) { seenJump = s; at = g[i].t; }
    layoutJump = Math.max(layoutJump, l);
    if (g[i].link !== null && g[i - 1].link !== null) linkJump = Math.max(linkJump, Math.abs(g[i].link - g[i - 1].link));
  }
  const first = g[0], last = g[g.length - 1];
  return { name, frames: g.length, seenStart: first?.seen, seenEnd: last?.seen, hStart: first?.h, hEnd: last?.h, maxSeenStepPx: +seenJump.toFixed(1), atMs: at, maxLinkStepPx: +linkJump.toFixed(1), maxLayoutStepPx: layoutJump, cls: +track.shifts.reduce((a, e) => a + e.v, 0).toFixed(4), clsNoInput: +track.shifts.filter((e) => !e.input).reduce((a, e) => a + e.v, 0).toFixed(4) };
}

const out = [];
for (const [size, opts] of [["1440", { viewport: { width: 1440, height: 900 } }], ["390", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) for (const reduced of [false, true]) {
  const tag = `${size}-${reduced ? "reduced" : "normal"}`;
  const context = await browser.newContext({ ...opts, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route("**/*", (r) => { const u = new URL(r.request().url()); return ["127.0.0.1", "localhost"].includes(u.hostname) ? r.continue() : r.abort(); });
  await context.addInitScript(TRACK);
  const page = await context.newPage();
  await page.goto(base + "/admin/forgot-password", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.fill("#email", `nobody-track-${tag}-${Date.now()}@example.test`);
  await page.evaluate(() => window.__trackReset());
  await page.click("button[type=submit]");
  await page.waitForTimeout(1800);
  out.push({ tag, ...summarise("forgot-sent", await page.evaluate(() => window.__track)) });
  await page.evaluate(() => window.__trackReset());
  await page.getByRole("button", { name: "Use another email or request a new link" }).click();
  await page.waitForTimeout(1800);
  out.push({ tag, ...summarise("forgot-again", await page.evaluate(() => window.__track)), focus: await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName) });
  // Set password, signed in: from navigation start.
  await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await page.fill("#email", "proof.manager@example.test"); await page.fill("#password", "Local-Proof-2026-x!");
  await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("/sign-in"), { timeout: 30000 }), page.click("button[type=submit]")]);
  await page.goto(base + "/admin/set-password", { waitUntil: "commit" });
  await page.waitForSelector("#again", { timeout: 15000 });
  await page.waitForTimeout(1500);
  const track = await page.evaluate(() => window.__track);
  out.push({ tag, ...summarise("set-password-load", track) });
  if (tag === "390-normal") writeFileSync(`${process.env.G3_OUT ?? "."}/track-${label}-setpw-390.json`, JSON.stringify(track.frames));
  await context.close();
}
console.table(out);
writeFileSync(`${process.env.G3_OUT ?? "."}/track-${label}.json`, JSON.stringify(out, null, 1));
await browser.close();
