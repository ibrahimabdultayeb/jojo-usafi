/**
 * HISTORY: written for the PREVIOUS compact card (tag beside the + in the photo corner), before
 * the card redesign merged on 23 Dec. Kept as the record of the first decision; the check for the
 * current card is ../fit.mjs.
 *
 * Kiswahili low-stock tag fit check for the compact FamilyCard (read only).
 *
 * Needs `next dev -p 3407 -H 127.0.0.1` started after `. ./scripts/dev/Use-LocalSupabase.ps1`
 * (local database only). Uses /dev/family-card?lang=sw&stock=1 in an isolated Chromium; the cart
 * exists only in that browser's localStorage. Nothing is written to the database.
 *
 *   node docs/qa/SW-LOWSTOCK-TAG/fit.mjs "Zimebaki {count}" "Zipo {count}"
 *   node docs/qa/SW-LOWSTOCK-TAG/fit.mjs --live            the wording now in sw.ts
 *   node docs/qa/SW-LOWSTOCK-TAG/fit.mjs --live --shots    also saves a screenshot per wording and width
 *
 * For each of the 48 compact cards (every pack shape) at 360, 375, 390 and 430px (three per row)
 * and every count 1-19, the tag shows the candidate and must:
 *  - stay on one line, 20px tall, with its text inside its own pill (no wrap, no overflow);
 *  - keep its pill and its text left of the plus's 44px button (and so of the 36px blue circle);
 *  - not overlap the bottle: the measured pack outline in card-frames.json, cap included;
 *  - not meet the open quantity control: with motion on, add one and remove it again on a real
 *    low-stock card; whenever the tag is visible, the pill's painted edge is right of the tag.
 * --live also checks that every real low-stock card renders the sw.ts wording with its own count.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { loadDictionaries } from "../../../content/sw-review/dictionaries.mjs";

const PORT = process.env.FIT_PORT ?? "3407";
const ROOT = `http://127.0.0.1:${PORT}/dev/family-card?lang=sw&stock=1`;
const OUT = path.join("docs", "qa", "SW-LOWSTOCK-TAG", "previous-card");
const WIDTHS = [360, 375, 390, 430];
const COUNTS = Array.from({ length: 19 }, (_, i) => i + 1);
const args = process.argv.slice(2);
const live = args.includes("--live");
const shots = args.includes("--shots");
const liveText = loadDictionaries().sw.get("product.leftShort");
const candidates = [...new Set([...(live ? [liveText] : []), ...args.filter(a => !a.startsWith("--"))])];
assert.ok(candidates.length, "Give at least one wording, e.g. \"Zimebaki {count}\", or --live");
assert.ok(candidates.every(c => c.includes("{count}")), "Every wording needs {count}");
const frames = JSON.parse(fs.readFileSync("src/components/product/card-frames.json", "utf8"));

/** In the page: every compact card, every candidate and count, at the current width. */
async function measureStatic({ candidates, counts, frames }) {
  const box = e => e.getBoundingClientRect();
  const gap = (a, b) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
  const cards = [...document.querySelectorAll('[data-grid="compact"] > article')];
  const result = Object.fromEntries(candidates.map(c => [c, {
    widest: 0, widestCount: 0, plusGap: Infinity, circleGap: Infinity, packGap: Infinity, failures: [],
  }]));
  for (const card of cards) {
    const tag = card.querySelector("[data-note]");
    const plus = card.querySelector("button[aria-busy]:not([inert]):not([inert] *)");
    const pill = card.querySelector("[data-open]");
    const img = card.querySelector("a img");
    const before = { note: tag.dataset.note, text: tag.textContent };
    const inset = parseFloat(getComputedStyle(pill, "::before").left) || 0;
    const frame = frames[card.dataset.sku];
    let pack = img && box(img);
    if (img && frame) {
      const [w, h, x, y, pw, ph] = frame, r = box(img);
      pack = { left: r.x + r.width * x / w, top: r.y + r.height * y / h,
        right: r.x + r.width * (x + pw) / w, bottom: r.y + r.height * (y + ph) / h };
    }
    tag.dataset.note = "low";
    for (const candidate of candidates) {
      const sum = result[candidate];
      for (const count of counts) {
        tag.textContent = candidate.replace("{count}", String(count));
        const r = box(tag), c = box(card), b = box(plus);
        const range = document.createRange();
        range.selectNodeContents(tag);
        const text = range.getBoundingClientRect();
        const right = Math.max(r.right, text.right);
        const circle = b.left + inset;
        const fail = reason => sum.failures.push(`${card.dataset.sku} ${count} ${reason}`);
        if (r.width > sum.widest) { sum.widest = r.width; sum.widestCount = count; }
        sum.plusGap = Math.min(sum.plusGap, b.left - right);
        sum.circleGap = Math.min(sum.circleGap, circle - right);
        if (range.getClientRects().length !== 1 || Math.abs(r.height - 20) > .5) fail("wraps");
        if (tag.scrollWidth > tag.clientWidth + .5 || text.right > r.right + .5) fail("text overflows its pill");
        if (right > b.left + .5) fail("touches the plus");
        if (r.left < c.left || r.bottom > c.bottom) fail("outside the card");
        if (pack) {
          const packGap = gap(r, pack);
          sum.packGap = Math.min(sum.packGap, packGap);
          if (packGap <= 0) fail("touches the bottle");
        }
      }
    }
    tag.dataset.note = before.note;
    tag.textContent = before.text;
  }
  return { cards: cards.length, columns: getComputedStyle(cards[0].parentElement).gridTemplateColumns.split(" ").length,
    cardWidth: cards[0].getBoundingClientRect().width, result };
}

/** In the page: record every frame of the tag and the pill until `window.__stop`. */
function startSampler(index) {
  const card = document.querySelectorAll('[data-grid="compact"] > article')[index];
  const tag = card.querySelector("[data-note]");
  const pill = card.querySelector("[data-open]");
  const inset = parseFloat(getComputedStyle(pill, "::before").left) || 0;
  const samples = [];
  const start = performance.now();
  window.__stop = false;
  window.__samples = new Promise(resolve => {
    const step = () => {
      const r = tag.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(tag);
      const right = Math.max(r.right, range.getBoundingClientRect().right);
      samples.push({ t: Math.round(performance.now() - start), visible: getComputedStyle(tag).visibility === "visible",
        open: pill.dataset.open === "true", gap: pill.getBoundingClientRect().left + inset - right });
      if (window.__stop) resolve(samples); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

async function openPage(browser, width, motion) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, reducedMotion: motion ? "no-preference" : "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(ROOT);
  await page.waitForSelector('[data-grid="compact"] button[aria-busy="false"]');
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

/** Real low-stock cards as React renders them (for --live). */
async function realLow(page, template) {
  return page.evaluate(template => {
    const pattern = new RegExp(`^${template.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{count\\}", "(\\d+)")}$`);
    const low = [...document.querySelectorAll('[data-grid="compact"] [data-note="low"]')];
    return { total: low.length, wrong: low.map(t => t.textContent).filter(text => !pattern.test(text)),
      counts: [...new Set(low.map(t => Number(pattern.exec(t.textContent)?.[1])))].sort((a, b) => a - b) };
  }, template);
}

const browser = await chromium.launch();
const report = { date: new Date().toISOString(), url: ROOT, widths: WIDTHS, counts: "1-19", candidates: {} };
for (const candidate of candidates) report.candidates[candidate] = { pass: true, widths: {} };
try {
  for (const width of WIDTHS) {
    // Static: every card, candidate and count.
    const { page, errors } = await openPage(browser, width, false);
    const data = await page.evaluate(measureStatic, { candidates, counts: COUNTS, frames });
    assert.equal(data.cards, 48, "all 48 compact cards");
    assert.equal(data.columns, 3, "three per row");
    if (live) {
      const real = await realLow(page, liveText);
      report.real ??= {};
      report.real[width] = real;
      assert.ok(real.total > 0 && real.wrong.length === 0, `real low-stock cards at ${width}: ${JSON.stringify(real)}`);
    }
    await page.close();

    // Motion: open and close the quantity control on a real low-stock card, widest count shown.
    for (const candidate of candidates) {
      const sum = data.result[candidate];
      const motion = await openPage(browser, width, true);
      const index = await motion.page.evaluate(() =>
        [...document.querySelectorAll('[data-grid="compact"] > article')].findIndex(c => c.querySelector('[data-note="low"]')));
      assert.ok(index >= 0, "a real low-stock card");
      const card = motion.page.locator('[data-grid="compact"] > article').nth(index);
      await card.scrollIntoViewIfNeeded();
      await card.evaluate((c, text) => { c.querySelector("[data-note]").textContent = text; },
        candidate.replace("{count}", String(sum.widestCount)));
      await motion.page.evaluate(startSampler, index);
      await card.locator('button[aria-busy="false"]').last().click();
      await motion.page.waitForTimeout(700);
      await motion.page.evaluate(() => { window.__stop = true; });
      const opening = await motion.page.evaluate(() => window.__samples);
      await motion.page.evaluate(startSampler, index);
      await card.locator("[data-open] > div button").click();
      await motion.page.waitForTimeout(700);
      await motion.page.evaluate(() => { window.__stop = true; });
      const closing = await motion.page.evaluate(() => window.__samples);
      const all = [...opening, ...closing];
      const shown = all.filter(s => s.visible);
      const pillGap = Math.min(...shown.map(s => s.gap));
      const hiddenWhileOpen = opening.some(s => s.open && !s.visible) && closing.at(-1).visible && !closing.at(-1).open;
      const reveal = closing.find((s, i) => i > 0 && s.visible && !closing[i - 1].visible);
      if (!(pillGap >= 0) || !hiddenWhileOpen) sum.failures.push(`motion: pill gap ${pillGap}, hidden while open ${hiddenWhileOpen}`);
      if (motion.errors.length || errors.length) sum.failures.push(`page errors: ${[...errors, ...motion.errors].join("; ")}`);
      await motion.page.close();

      const round = n => Number.isFinite(n) ? Math.round(n * 10) / 10 : n;
      report.candidates[candidate].widths[width] = {
        cardWidth: round(data.cardWidth), widestTag: round(sum.widest), widestCount: sum.widestCount,
        spareBeforePlusButton: round(sum.plusGap), spareBeforeBlueCircle: round(sum.circleGap),
        clearOfBottle: round(sum.packGap), spareBeforeOpenControl: round(pillGap),
        tagReturnsAt: reveal ? `${reveal.t}ms, ${round(reveal.gap)}px clear` : "n/a",
        failures: sum.failures.length, firstFailures: sum.failures.slice(0, 4),
      };
      if (sum.failures.length) report.candidates[candidate].pass = false;
    }
  }

  // One picture per wording and width. Named row-<wording>-<width>.png ("n" = the count).
  for (const candidate of shots ? candidates : []) {
    const slug = candidate.replace("{count}", "n").trim().toLowerCase().replace(/\s+/g, "-");
    for (const width of WIDTHS) {
      const { page } = await openPage(browser, width, false);
      const widest = report.candidates[candidate].widths[width].widestCount;
      const row = await page.evaluate(({ candidate, widest }) => {
        const cards = [...document.querySelectorAll('[data-grid="compact"] > article')];
        // The first row of three cards that can all be added (none sold out), preferring one with a
        // real low-stock card; all three show the wording at its widest count.
        const rows = [];
        for (let i = 0; i + 3 <= cards.length; i += 3) rows.push(i);
        const open = i => cards.slice(i, i + 3).every(c => !c.querySelector('[data-note="out"]'));
        const low = i => cards.slice(i, i + 3).some(c => c.querySelector('[data-note="low"]'));
        const start = rows.find(i => open(i) && low(i)) ?? rows.find(open) ?? 0;
        const three = cards.slice(start, start + 3);
        for (const card of three) {
          const tag = card.querySelector("[data-note]");
          tag.dataset.note = "low";
          tag.textContent = candidate.replace("{count}", String(widest));
        }
        three[0].scrollIntoView({ block: "center" });
        return start;
      }, { candidate, widest });
      const cards = page.locator('[data-grid="compact"] > article');
      await page.evaluate(() => Promise.all([...document.querySelectorAll('[data-grid="compact"] img')]
        .map(img => { img.loading = "eager"; return img.decode().catch(() => {}); })));
      const first = await cards.nth(row).boundingBox();
      const last = await cards.nth(row + 2).boundingBox();
      await page.screenshot({ path: path.join(OUT, `row-${slug}-${width}.png`),
        clip: { x: first.x - 6, y: first.y - 6, width: last.x + last.width - first.x + 12, height: first.height + 12 } });
      await page.close();
    }
  }
} finally {
  await browser.close();
}

fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, "results.json");
const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { candidates: {} };
fs.writeFileSync(file, JSON.stringify({ ...report, candidates: { ...previous.candidates, ...report.candidates } }, null, 2) + "\n");
for (const [candidate, { pass, widths }] of Object.entries(report.candidates)) {
  console.log(`${pass ? "PASS" : "FAIL"}  "${candidate}"`);
  for (const [width, w] of Object.entries(widths)) {
    console.log(`  ${width}px card ${w.cardWidth}: widest tag ${w.widestTag}px (count ${w.widestCount}), spare before plus ${w.spareBeforePlusButton}px, ` +
      `bottle ${w.clearOfBottle}px clear, open control ${w.spareBeforeOpenControl}px, ${w.failures} failures`);
  }
}
if (report.real) console.log("Real low-stock cards:", JSON.stringify(report.real));
