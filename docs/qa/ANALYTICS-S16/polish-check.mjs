// LOCAL STACK ONLY. S16 polish: the Products card's height follows the open tab, and switching
// glides the height together with the crossfade. Checked FRAME BY FRAME: every animation frame of
// every switch is recorded in the page (requestAnimationFrame) and asserted on.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187) against the
// throwaway local stack jojo-s15; same data and logins as check.mjs (fixture.mjs).
//
//   . ./tmp/s15run/Use-S15Supabase.ps1
//   node docs/qa/ANALYTICS-S16/polish-check.mjs
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LOGINS, PASSWORD, setupFixture } from "./fixture.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const COPY = {
  en: { rankings: "Top products", tab: "Opportunities", device: "Device", mobile: "Mobile", apply: "Apply" },
  sw: { rankings: "Bidhaa zinazoongoza", tab: "Fursa", device: "Kifaa", mobile: "Simu", apply: "Tumia" },
};
const results = { base, checks: [], switches: [], frames: {}, pageErrors: [] };
const save = () => writeFileSync(join(here, "polish-frames.json"), JSON.stringify(results, null, 2) + "\n");
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) { save(); throw new Error("ASSERTION FAILED: " + name); }
}

const fixture = await setupFixture();
const browser = await chromium.launch();
async function signIn(who, lang, viewport, reduced = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: viewport.width === 390 ? 2 : 1,
    isMobile: viewport.width === 390, hasTouch: viewport.width === 390, reducedMotion: reduced ? "reduce" : "no-preference" });
  context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
  await context.addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "load" });
  await page.locator("#email").fill(LOGINS[who]);
  await page.locator("#password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  return { context, page };
}
async function open(page, url = JOURNEY) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#products").waitFor({ timeout: 30000 });
  await page.waitForTimeout(2500);
  // Bring the card to the top of the screen, below the admin's sticky bar.
  await page.evaluate(() => { const card = document.getElementById("products"); scrollTo(0, card.getBoundingClientRect().top + scrollY - 90); });
  await page.waitForTimeout(300);
}
const radio = (page, c, tab) => page.locator("#products").getByRole("radio", tab === "opportunities" ? { name: new RegExp("^" + c.tab) } : { name: c.rankings, exact: true });
const openTab = page => page.evaluate(() => document.querySelector('#products [data-pane][data-active="true"]').dataset.pane);

/** Click a tab and record every animation frame from just before the click until all is still. */
async function record(page, c, tab, extra) {
  await page.evaluate(() => {
    const card = document.getElementById("products");
    const panes = card.querySelector("[data-pane]").parentElement;
    const head = card.querySelector("h2"), seg = card.querySelector('[role="radio"]').parentElement, next = card.nextElementSibling;
    const y = el => el.getBoundingClientRect().top + scrollY;
    const rec = window.__rec = { frames: [], on: true, clickAt: null };
    document.addEventListener("pointerdown", () => { rec.clickAt ??= performance.now(); }, { capture: true });
    document.addEventListener("click", () => { rec.clickAt ??= performance.now(); }, { capture: true });
    const frame = now => {
      if (!rec.on) return;
      const c = card.getBoundingClientRect(), p = panes.getBoundingClientRect();
      rec.frames.push({ t: now, head: y(head), seg: y(seg), cardTop: c.top + scrollY, cardBottom: c.bottom + scrollY,
        panesTop: p.top + scrollY, panesBottom: p.bottom + scrollY, next: y(next),
        views: [...panes.querySelectorAll("[data-pane]")].map(v => { const r = v.getBoundingClientRect(), s = getComputedStyle(v);
          return { pane: v.dataset.pane, opacity: Number(s.opacity), visible: s.visibility === "visible", top: r.top + scrollY, bottom: r.bottom + scrollY }; }) });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.waitForTimeout(50);
  await radio(page, c, tab).click();
  // How the switch is scheduled: each script animation's delay + duration, read straight away.
  // (The site-wide reduced-motion rule also adds instant CSS transitions; they are left out.)
  const scheduled = await page.evaluate(() => {
    const panes = document.querySelector("#products [data-pane]").parentElement;
    return [panes, ...panes.querySelectorAll("[data-pane]")].flatMap(el => el.getAnimations()
      .filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation))
      .map(a => { const t = a.effect.getTiming(); return t.delay + t.duration; }));
  });
  if (extra) await extra();
  await page.waitForTimeout(700);
  return page.evaluate(scheduled => { window.__rec.on = false; return { frames: window.__rec.frames, clickAt: window.__rec.clickAt, scheduled }; }, scheduled);
}

/** Everything a switch must satisfy, on every recorded frame. */
function analyse({ frames, clickAt, scheduled }, to, reduced) {
  const first = frames[0], last = frames.at(-1);
  const h = f => f.panesBottom - f.panesTop;
  const gap = first.next - first.cardBottom;
  const visible = f => f.views.filter(v => v.visible && v.opacity > 0.01);
  const final = last.views.find(v => v.pane === to);
  const from = h(first), end = h(last);
  const lo = Math.min(from, end), hi = Math.max(from, end);
  const between = frames.filter(f => h(f) > lo + 0.5 && h(f) < hi - 0.5).length;
  const steps = frames.slice(1).map((f, i) => h(f) - h(frames[i]));
  const gaps = frames.slice(1).map((f, i) => f.t - frames[i].t);
  const direction = Math.sign(end - from);
  // The motion is time-driven, so judge it per 1/60 s: a late frame covers more time, not a snap.
  const perSixtieth = hi - lo > 1 ? Math.max(...steps.map((s, i) => Math.abs(s) / (hi - lo) / (gaps[i] / (1000 / 60)))) : 0;
  const moving = frames.slice(1).map((f, i) => [f, gaps[i]]).filter(([f]) => f.t >= clickAt && f.t <= clickAt + 400);
  const changed = frames.filter(f => f.t >= clickAt && (Math.abs(h(f) - end) > 0.5 || f.views.some(v => v.pane === to ? v.opacity < 0.999 : v.visible && v.opacity > 0.001)));
  const jump = frames.findIndex((f, i) => i > 0 && Math.abs(h(f) - h(frames[i - 1])) > 0.5);
  return {
    frames: frames.length, from: Math.round(from * 10) / 10, to: Math.round(end * 10) / 10,
    move: { head: Math.max(...frames.map(f => Math.abs(f.head - first.head))), seg: Math.max(...frames.map(f => Math.abs(f.seg - first.seg))),
      cardTop: Math.max(...frames.map(f => Math.abs(f.cardTop - first.cardTop))) },
    // The card below follows the card's bottom edge exactly: it glides, never overlaps.
    belowDrift: Math.max(...frames.map(f => Math.abs(f.next - f.cardBottom - gap))),
    // A visible view never reaches past the moving edge (clipped) or out of the card (overlap).
    clipped: frames.flatMap(f => visible(f).filter(v => v.bottom > f.panesBottom + 0.5 || v.top < f.panesTop - 0.5 || v.bottom > f.cardBottom + 0.5)
      .map(v => `${Math.round(f.t - clickAt)}ms ${v.pane} ${Math.round(v.bottom - f.panesBottom)}px`)),
    // Two readable views at once would be content over content.
    bothVisible: Math.max(...frames.map(f => { const o = f.views.map(v => v.visible ? v.opacity : 0); return Math.min(...o); })),
    between, monotonic: steps.every(s => s * direction >= -0.5),
    biggestStep: hi - lo > 1 ? Math.round(100 * Math.max(...steps.map(Math.abs)) / (hi - lo)) : 0,
    perSixtieth: Math.round(100 * perSixtieth),
    longestFrame: Math.round(Math.max(0, ...moving.map(([, g]) => g))),
    duration: changed.length ? Math.round(changed.at(-1).t - clickAt) : 0,
    scheduled: scheduled?.length ? Math.max(...scheduled) : 0,
    fits: Math.abs(end - (final.bottom - final.top)) < 0.5 && final.opacity === 1,
    // Reduced motion: the height changes in one step, at the crossfade's low point.
    atJump: jump > 0 ? { outBefore: Math.max(...frames[jump - 1].views.filter(v => v.pane !== to).map(v => v.visible ? v.opacity : 0)),
      inAfter: Math.max(...frames[jump].views.filter(v => v.pane === to).map(v => v.visible ? v.opacity : 0)) } : null,
    fadeFrames: frames.filter(f => { const v = f.views.find(x => x.pane === to); return v.opacity > 0.01 && v.opacity < 0.99; }).length,
    reduced,
  };
}
function assertSwitch(where, a, reduced) {
  check(`(${where}) heading, tab control and card top: 0 px movement`, a.move.head === 0 && a.move.seg === 0 && a.move.cardTop === 0, a.move);
  check(`(${where}) content below follows the card's edge exactly (drift ${a.belowDrift}px)`, a.belowDrift <= 0.5);
  check(`(${where}) no frame shows content clipped or over the card's edge`, a.clipped.length === 0, a.clipped.slice(0, 5));
  check(`(${where}) the two views are never readable at once (max overlap opacity ${a.bothVisible.toFixed(2)})`, a.bothVisible < 0.1);
  check(`(${where}) the card ends exactly as tall as the open tab (${a.from} → ${a.to}px)`, a.fits);
  // A late frame (the browser busy painting) lengthens what the frames show, not the motion.
  const stall = Math.max(0, a.longestFrame - 1000 / 60);
  if (reduced) {
    check(`(${where}) reduced motion: one quick crossfade (scheduled ${a.scheduled} ms; seen ${a.duration} ms, ${Math.round(stall)} ms of it a late frame), the height changing in one step at its low point`,
      a.scheduled === 120 && a.duration - stall <= 150 && a.between === 0 && a.atJump && a.atJump.outBefore <= 0.35 && a.atJump.inAfter <= 0.35 && a.fadeFrames >= 1, a);
  } else {
    check(`(${where}) the height glides in ${a.between} in-between frames, never backwards, at most ${a.perSixtieth}% of the way per 1/60 s (scheduled ${a.scheduled} ms; seen ${a.duration} ms)`,
      a.scheduled === 320 && a.between >= 6 && a.monotonic && a.perSixtieth <= 30 && a.duration - stall <= 380, a);
  }
}

try {
  /* ---------- both roles, EN and SW, 390 / 1440 / 2560: four switches each, every frame */
  for (const who of ["owner", "staff"]) for (const lang of ["en", "sw"]) for (const width of [390, 1440, 2560]) {
    const c = COPY[lang], where = `${who} ${lang} ${width}px`;
    const { context, page } = await signIn(who, lang, { width, height: width === 390 ? 844 : width === 2560 ? 1440 : 1000 });
    await open(page);
    check(`(${where}) opens on Top products, the card as tall as that tab`, await openTab(page) === "rankings");
    for (const [n, tab] of ["opportunities", "rankings", "opportunities", "rankings"].entries()) {
      const recorded = await record(page, c, tab);
      const a = analyse(recorded, tab, false);
      results.switches.push({ who, lang, width, n: n + 1, to: tab, ...a });
      if (who === "owner" && lang === "en" && width === 1440 && n < 2) results.frames[`owner-en-1440 #${n + 1} to ${tab}`] = recorded;
      assertSwitch(`${where} #${n + 1} → ${tab}`, a, false);
      check(`(${where} #${n + 1}) the address says ${tab === "opportunities" ? "?products=opportunities" : "nothing (default)"}`,
        new URL(page.url()).searchParams.get("products") === (tab === "opportunities" ? "opportunities" : null));
      if (who === "owner" && (width === 1440 || width === 390) && n < 2) {
        await page.mouse.move(0, 0);
        // A card taller than a phone screen is stitched together; keep the fixed bars out of it.
        await page.evaluate(() => { for (const el of document.querySelectorAll("body *")) if (["fixed", "sticky"].includes(getComputedStyle(el).position)) { el.dataset.v = el.style.visibility; el.style.visibility = "hidden"; } });
        await page.locator("#products").screenshot({ path: join(here, `polish-${lang}-${width}-${tab}.jpg`), type: "jpeg", quality: 72 });
        await page.evaluate(() => { for (const el of document.querySelectorAll("[data-v]")) { el.style.visibility = el.dataset.v; delete el.dataset.v; } });
      }
    }
    await context.close();
  }

  /* -------------------------------------------- reduced motion, both languages */
  for (const lang of ["en", "sw"]) for (const width of [390, 1440]) {
    const c = COPY[lang], where = `owner ${lang} ${width}px reduced`;
    const { context, page } = await signIn("owner", lang, { width, height: width === 390 ? 844 : 1000 }, true);
    await open(page);
    for (const [n, tab] of ["opportunities", "rankings"].entries()) {
      const recorded = await record(page, c, tab);
      const a = analyse(recorded, tab, true);
      results.switches.push({ who: "owner", lang, width, reduced: true, n: n + 1, to: tab, ...a });
      if (lang === "en" && width === 1440) results.frames[`owner-en-1440 reduced #${n + 1} to ${tab}`] = recorded;
      assertSwitch(`${where} #${n + 1} → ${tab}`, a, true);
    }
    await context.close();
  }

  /* ---------------- a change of mind mid-switch, a refresh, a shared link, a filter */
  const c = COPY.en;
  const { context, page } = await signIn("owner", "en", { width: 1440, height: 1000 });
  await open(page);
  const quick = await record(page, c, "opportunities", async () => { await page.waitForTimeout(90); await radio(page, c, "rankings").click(); });
  const back = analyse(quick, "rankings", false);
  results.switches.push({ who: "owner", lang: "en", width: 1440, interrupted: true, ...back });
  check("changing your mind mid-switch: still 0 px movement above, nothing clipped, never two readable views",
    back.move.head === 0 && back.move.seg === 0 && back.move.cardTop === 0 && back.clipped.length === 0 && back.bothVisible < 0.1 && back.belowDrift <= 0.5, back);
  check("…and it settles on Top products at exactly its height", back.fits && await openTab(page) === "rankings");

  await radio(page, c, "opportunities").click();
  await page.waitForTimeout(600);
  await page.reload({ waitUntil: "load" });
  await page.locator("#products").waitFor();
  await page.waitForTimeout(2000);
  check("a refresh keeps Opportunities open", await openTab(page) === "opportunities" && new URL(page.url()).searchParams.get("products") === "opportunities");
  const fit = await page.evaluate(() => { const panes = document.querySelector("#products [data-pane]").parentElement;
    return Math.abs(panes.getBoundingClientRect().height - panes.querySelector('[data-active="true"]').getBoundingClientRect().height); });
  check("…with the card exactly as tall as it on load", fit < 0.5, fit);

  const { context: other, page: shared } = await signIn("staff", "sw", { width: 390, height: 844 });
  await open(shared, JOURNEY + "&products=opportunities");
  check("a shared link with ?products=opportunities opens that tab (order staff, Kiswahili, phone)", await openTab(shared) === "opportunities");
  await open(shared, JOURNEY + "&products=Asha");
  check("any other value opens Top products", await openTab(shared) === "rankings");
  await other.close();

  await open(page, JOURNEY + "&products=opportunities");
  const form = page.locator("form").filter({ has: page.locator('select[name="device"]') });
  await form.getByRole("combobox", { name: c.device, exact: true }).click();
  await page.getByRole("option", { name: c.mobile, exact: true }).click();
  await form.getByRole("button", { name: c.apply, exact: true }).click();
  await page.waitForURL(url => url.searchParams.get("device") === "mobile", { timeout: 20000 });
  await page.waitForTimeout(2000);
  check("applying a filter keeps the tab, in the address too", await openTab(page) === "opportunities" && new URL(page.url()).searchParams.get("products") === "opportunities");
  await context.close();

  check("no uncaught page errors in any browser", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  fixture.cleanup();
  results.cleanedUp = fixture.cleanedUp();
  console.log(results.cleanedUp ? "cleaned up: 0 test visits or orders remain; stock, price and settings restored" : "CLEANUP INCOMPLETE");
  save();
  await browser.close();
}
