// SF-HOME-A evidence. Drives a running storefront (default http://localhost:3005).
//   node docs/qa/SF-HOME-A/capture.mjs <label> <mode>
//   label : before | after            -> prefix of the JPEG names and results file
//   mode  : frames  (saves JPEG frames, EN, motion on, 390 + 1440 [+ extra viewports for "after"])
//         | recheck (fresh page load, EN and SW, motion on and reduced, 390 + 1440, metrics only + 1 frame each)
// JPEGs are re-encoded at lower quality until they are under 150 KB.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://localhost:3005";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base)) throw new Error("BLOCKED: local app only");
const [label = "after", mode = "frames"] = process.argv.slice(2);
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (item, name, value, ok = true) => { results.push({ item, name, value, ok }); console.log(ok ? "ok  " : "FAIL", item, name, JSON.stringify(value)); };

async function shot(page, name) {
  const path = join(frames, name + ".jpg");
  for (const quality of [55, 42, 32, 24]) {
    await page.screenshot({ path, type: "jpeg", quality });
    if (statSync(path).size < 150 * 1024) return;
  }
}

async function open(browser, { width, height, locale, reduced }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  await page.goto(base + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/ : /Continue in English/ });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(500);
  return { context, page };
}

const scrollTo = async (page, y, wait = 700) => { await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), Math.max(0, Math.round(y))); await page.waitForTimeout(wait); };
const geo = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY, height: r.height, left: r.left, right: r.right };
}, selector);
const navHeight = (page) => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/* ------------------------------------------------------------ item 26 */
async function shelf(page, tag, vp, save) {
  const pinned = await page.evaluate(() => !!document.querySelector(".showroom-shelf[data-pinned]"));
  const nav = await navHeight(page);
  const sec = await geo(page, "#featured-products");
  const wrap = (await geo(page, ".showroom-shelf-pin")) ?? sec;
  const read = () => page.evaluate(() => {
    const rail = document.querySelector(".showroom-shelf-rail");
    const cards = [...document.querySelectorAll(".showroom-shelf-card")];
    const last = cards.at(-1)?.getBoundingClientRect();
    const sticky = document.querySelector(".showroom-shelf-sticky")?.getBoundingClientRect();
    const tx = new DOMMatrix(getComputedStyle(rail).transform).m41;
    const sb = getComputedStyle(rail).scrollbarWidth;
    return { tx: Math.round(tx), lastRight: Math.round(last?.right ?? 0), vw: innerWidth, stickyTop: sticky ? Math.round(sticky.top) : null, scrollbar: sb, railScrollLeft: Math.round(rail.scrollLeft) };
  });
  const stops = pinned
    ? (() => {
        const sticky = wrap.height; // wrapper = pinned panel + travel + hold
        return [["before-pin", wrap.top - nav - 220], ["pinned-start", wrap.top - nav + 2], ["middle", wrap.top - nav + (sticky - wrap.height) + 0], ["end", 0], ["hold", 0], ["released", 0]];
      })()
    : [["a", sec.top - nav - 150], ["b", sec.top - nav + 150], ["c", sec.top - nav + 450]];
  if (!pinned) {
    for (const [name, y] of stops) { await scrollTo(page, y); const m = await read(); note(26, `${tag} ${name} scrollY`, { y: Math.round(y), ...m }); if (save) await shot(page, `${label}-26-${tag}-${name}`); }
    return;
  }
  const panel = await page.evaluate(() => document.querySelector(".showroom-shelf-sticky").offsetHeight);
  const travel = await page.evaluate(() => { const r = document.querySelector(".showroom-shelf-rail"); const c = document.querySelector(".showroom-shelf-clip"); return r.scrollWidth - c.clientWidth; });
  const hold = wrap.height - panel - travel;
  const start = wrap.top - nav;
  const plan = [["before-pin", start - 260], ["pinned-start", start + 2], ["middle", start + travel / 2], ["end", start + travel], ["hold", start + travel + hold / 2], ["released", start + travel + hold + 360]];
  const seen = {};
  for (const [name, y] of plan) {
    await scrollTo(page, y);
    const m = await read();
    seen[name] = m;
    note(26, `${tag} ${name}`, { scrollY: Math.round(y), ...m });
    if (save) await shot(page, `${label}-26-${tag}-${name}`);
  }
  note(26, `${tag} pinned at start`, seen["pinned-start"].stickyTop, Math.abs(seen["pinned-start"].stickyTop - nav) <= 2);
  note(26, `${tag} moves right-to-left while pinned`, [seen["pinned-start"].tx, seen.middle.tx, seen.end.tx], seen.middle.tx < seen["pinned-start"].tx && seen.end.tx <= seen.middle.tx);
  note(26, `${tag} last card fully visible at end`, seen.end.lastRight, seen.end.lastRight <= vp.width + 1);
  note(26, `${tag} holds after the end`, [seen.end.tx, seen.hold.tx, seen.hold.stickyTop], seen.hold.tx === seen.end.tx && Math.abs(seen.hold.stickyTop - nav) <= 2);
  note(26, `${tag} released afterwards`, seen.released.stickyTop, seen.released.stickyTop < nav - 40);
  note(26, `${tag} own scrollbar hidden`, seen.end.scrollbar, seen.end.scrollbar === "none");
  note(26, `${tag} no horizontal page overflow`, await overflow(page), (await overflow(page)) <= 0);
  // Keyboard: focusing the last card's link brings it into view.
  await scrollTo(page, start - 260, 400);
  await page.evaluate(() => document.querySelector(".showroom-shelf-card:last-child a")?.focus());
  await page.waitForTimeout(500);
  const kb = await read();
  note(26, `${tag} keyboard focus brings last card into view`, kb.lastRight, kb.lastRight <= vp.width + 1 && kb.lastRight > 0);
}

async function shelfReduced(page, tag, vp, save) {
  const m = await page.evaluate(() => ({ pinned: !!document.querySelector(".showroom-shelf[data-pinned]"), buttons: document.querySelectorAll(".showroom-shelf-buttons button").length, sb: getComputedStyle(document.querySelector(".showroom-shelf-rail")).scrollbarWidth, overflowX: getComputedStyle(document.querySelector(".showroom-shelf-rail")).overflowX }));
  note(26, `${tag} reduced: no pinning, buttons visible, row scrolls`, m, !m.pinned && m.buttons === 2 && m.overflowX === "auto" && m.sb === "none");
  await page.locator("#featured-products").scrollIntoViewIfNeeded();
  if (save) await shot(page, `${label}-26-${tag}-reduced`);
  note(26, `${tag} no horizontal page overflow`, await overflow(page), (await overflow(page)) <= 0);
}

/* ------------------------------------------------------------ item 27 */
async function surfex(page, tag, vp, save) {
  const nav = await navHeight(page);
  const sec = await geo(page, ".showroom-surfex");
  if (!(await page.evaluate(() => !!document.querySelector(".showroom-surfex-copy")))) {
    for (const [name, f] of [["start", 0.02], ["middle", 0.5], ["end", 0.95]]) { await scrollTo(page, sec.top - nav + f * (sec.height - page.viewportSize().height + nav), 1100); note(27, `${tag} legacy ${name}`, await page.evaluate(() => scrollY)); if (save) await shot(page, `${label}-27-${tag}-${name}`); }
    return;
  }
  const scrubbing = await page.evaluate(() => document.querySelector(".showroom-surfex")?.hasAttribute("data-scroll-video"));
  const state = () => page.evaluate(() => {
    const s = document.querySelector(".showroom-surfex");
    const copy = s.querySelector(".showroom-surfex-copy");
    const v = s.querySelector("video");
    const cs = getComputedStyle(copy);
    const r = copy.getBoundingClientRect(), sr = s.getBoundingClientRect(), vr = v.getBoundingClientRect();
    const stage = s.querySelector(".showroom-surfex-stage").getBoundingClientRect();
    return { textOpacity: +cs.opacity, textVisibility: cs.visibility, time: +v.currentTime.toFixed(2), duration: +(v.duration || 0).toFixed(2), videoW: Math.round(vr.width), videoH: Math.round(vr.height), stageTop: Math.round(stage.top), expanded: s.hasAttribute("data-expanded"), copyCentreX: Math.round(r.left + r.width / 2), vwCentre: Math.round(innerWidth / 2), controls: v.controls, paused: v.paused };
  });
  if (!scrubbing) {
    await scrollTo(page, sec.top - nav + 20);
    const s = await state();
    note(27, `${tag} static: text visible, video has controls`, s, s.textOpacity === 1 && s.textVisibility === "visible" && s.controls);
    if (save) await shot(page, `${label}-27-${tag}-static`);
    note(27, `${tag} no horizontal page overflow`, await overflow(page), (await overflow(page)) <= 0);
    return;
  }
  const total = sec.height;
  const plan = [["start", sec.top - nav + 2], ["early", sec.top - nav + 0.25 * innerHeightOf(vp)], ["middle", sec.top - nav + 0.55 * innerHeightOf(vp)], ["end", sec.top - nav + 0.92 * innerHeightOf(vp)], ["text-hold", sec.top - nav + (0.85 + 0.3) * innerHeightOf(vp)], ["hold-late", sec.top - nav + (0.85 + 0.5) * innerHeightOf(vp)], ["released", sec.top - nav + total - innerHeightOf(vp) * 0 + 200]];
  const seen = {};
  for (const [name, y] of plan) {
    await scrollTo(page, y, 1100);
    const s = await state();
    seen[name] = s;
    note(27, `${tag} ${name}`, { scrollY: Math.round(y), ...s });
    if (save) await shot(page, `${label}-27-${tag}-${name}`);
  }
  note(27, `${tag} video is large`, [seen.start.videoW, seen.start.videoH], seen.start.videoW >= Math.min(vp.width - 60, 900));
  note(27, `${tag} text hidden before the end`, seen.middle.textOpacity, seen.middle.textOpacity < 0.05);
  note(27, `${tag} text centred and visible at the end`, [seen.end.textOpacity, seen.end.copyCentreX, seen.end.vwCentre], seen.end.textOpacity > 0.95 && Math.abs(seen.end.copyCentreX - seen.end.vwCentre) <= 12);
  note(27, `${tag} text still visible during the hold`, [seen["text-hold"].textOpacity, seen["hold-late"].textOpacity, seen["hold-late"].stageTop], seen["hold-late"].textOpacity > 0.95 && Math.abs(seen["hold-late"].stageTop - nav) <= 2);
  note(27, `${tag} section released afterwards`, seen.released.stageTop, seen.released.stageTop < nav - 20);
  // Expand by click, collapse with Escape; expand with Enter, collapse with the button.
  await scrollTo(page, sec.top - nav + 0.3 * innerHeightOf(vp), 700);
  await page.locator(".showroom-surfex-media").click();
  await page.waitForTimeout(700);
  const ex = await state();
  note(27, `${tag} click expands to fill the section`, ex, ex.expanded && ex.videoW >= vp.width - 2 && ex.controls);
  if (save) await shot(page, `${label}-27-${tag}-expanded`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  note(27, `${tag} Escape collapses`, (await state()).expanded, !(await state()).expanded);
  await page.locator(".showroom-surfex-media").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(500);
  const en = (await state()).expanded;
  await page.getByRole("button", { name: /Close Video|Funga Video/ }).click();
  await page.waitForTimeout(400);
  note(27, `${tag} Enter expands, Close button collapses`, en, en && !(await state()).expanded);
  note(27, `${tag} no horizontal page overflow`, await overflow(page), (await overflow(page)) <= 0);
}
const innerHeightOf = (vp) => vp.height;

/* ------------------------------------------------------------ item 28 + 30 */
async function removed(page, tag, vp, save) {
  const r = await page.evaluate(() => ({ proof: document.querySelectorAll(".showroom-proof").length, moments: /Three moments|Hatua tatu/.test(document.body.innerText), body: /No account or card details needed|Huhitaji akaunti wala kadi/.test(document.body.innerText), why: !!document.querySelector(".showroom-why"), benefits: document.querySelectorAll(".showroom-benefits li").length, ordering: !!document.querySelector("#how-ordering-works") }));
  note(28, `${tag} Three moments gone, Why Jojo kept`, r, r.proof === 0 && !r.moments && r.why && r.benefits === 3);
  note(30, `${tag} ordering body sentence gone`, r, !r.body && r.ordering);
  const sec = await geo(page, "#how-ordering-works");
  const nav = await navHeight(page);
  await scrollTo(page, sec.top - nav - 10, 600);
  if (save) await shot(page, `${label}-30-${tag}-heading`);
}

/* ------------------------------------------------------------ item 29 */
async function ordering(page, tag, vp, save) {
  const nav = await navHeight(page);
  const q = () => page.evaluate(() => {
    const list = document.querySelector(".showroom-order-steps");
    const steps = [...list.querySelectorAll("li")];
    const line = list.querySelector(".showroom-step-line").getBoundingClientRect();
    const sec = document.querySelector("#how-ordering-works").getBoundingClientRect();
    const closing = document.querySelector(".showroom-closing")?.getBoundingClientRect();
    const filled = steps.map((s) => +(s.style.getPropertyValue("--fill") || "1"));
    return { progress: +(list.style.getPropertyValue("--order-progress") || "n/a"), upcoming: steps.filter((s) => s.hasAttribute("data-upcoming")).length, filled, lineTop: Math.round(line.top), vh: innerHeight, sectionBottom: Math.round(sec.bottom), closingTop: closing ? Math.round(closing.top) : null };
  });
  const lineDoc = await page.evaluate(() => document.querySelector(".showroom-order-steps .showroom-step-line").getBoundingClientRect().top + scrollY);
  const secBottom = await page.evaluate(() => document.querySelector("#how-ordering-works").getBoundingClientRect().bottom + scrollY);
  const vh = vp.height;
  const plan = [["well-before", lineDoc - vh - 160], ["line-enters-viewport", lineDoc - vh + 1], ["a-quarter", lineDoc - vh + 0.25 * (secBottom - lineDoc)], ["half", lineDoc - vh + 0.5 * (secBottom - lineDoc)], ["section-fully-in-view", secBottom - vh]];
  const seen = {};
  for (const [name, y] of plan) {
    await scrollTo(page, y, 600);
    const s = await q();
    seen[name] = s;
    note(29, `${tag} ${name}`, { scrollY: Math.round(y), ...s });
    if (save) await shot(page, `${label}-29-${tag}-${name}`);
  }
  const reducedMode = await page.evaluate(() => document.documentElement.hasAttribute("data-showroom-reduced"));
  if (reducedMode) { note(29, `${tag} reduced: all steps shown complete`, seen["section-fully-in-view"], seen["section-fully-in-view"].upcoming === 0); return; }
  const a = seen["line-enters-viewport"], z = seen["section-fully-in-view"];
  note(29, `${tag} 0% when the line enters the viewport`, [a.progress, a.upcoming], a.upcoming === 5 || a.progress < 0.02);
  note(29, `${tag} 100% when the section is fully in view`, [z.progress, z.upcoming, z.closingTop, z.vh], z.progress > 0.985 && z.upcoming === 0 && z.closingTop >= z.vh - 2);
  note(29, `${tag} progress rises monotonically`, plan.map(([n]) => seen[n].progress), seen["a-quarter"].progress < seen.half.progress && seen.half.progress < z.progress);
}

/* ------------------------------------------------------------ runs */
const browser = await chromium.launch();
async function run(vp, locale, reduced, save, items = [26, 27, 28, 29]) {
  const tag = `${vp.width}x${vp.height}-${locale}${reduced ? "-reduced" : ""}`;
  const { context, page } = await open(browser, { ...vp, locale, reduced });
  const steps = [[26, reduced ? shelfReduced : shelf], [27, surfex], [28, removed], [29, ordering]];
  for (const [id, fn] of steps) { if (!items.includes(id)) continue; try { await fn(page, tag, vp, save); } catch (error) { note(id, tag + " run", String(error).slice(0, 300), false); } }
  await context.close();
}

if (mode === "frames") {
  const sizes = label === "before"
    ? [{ width: 390, height: 844 }, { width: 1440, height: 900 }]
    : [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }, { width: 1440, height: 800 }, { width: 1440, height: 1200 }];
  for (const vp of sizes) await run(vp, "en", false, true);
  if (label === "after") await run({ width: 1440, height: 900 }, "en", true, true);
} else {
  for (const locale of ["en", "sw"]) for (const reduced of [false, true]) for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) await run(vp, locale, reduced, false);
}
writeFileSync(join(here, `results-${label}-${mode}.json`), JSON.stringify({ base, label, mode, results }, null, 2));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length} checks, ${failed.length} failed`);
