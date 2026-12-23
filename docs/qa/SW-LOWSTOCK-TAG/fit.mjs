/**
 * Kiswahili low-stock tag on the REDESIGNED compact FamilyCard (merged 23 Dec): the tag sits in the
 * photo's top-left corner, in its own column; the pack is fitted into the space beside it; size and
 * price share one row and the quantity bar is full width underneath. Read only.
 *
 * Needs `next dev -p 3407 -H 127.0.0.1` started after `. ./scripts/dev/Use-LocalSupabase.ps1`
 * (local database only). Uses /dev/family-card?lang=sw&stock=1 in an isolated Chromium; the cart
 * exists only in that browser's localStorage. Nothing is written to the database.
 *
 *   node docs/qa/SW-LOWSTOCK-TAG/fit.mjs --live "Zipo {count}" "Imeisha"
 *   node docs/qa/SW-LOWSTOCK-TAG/fit.mjs --live --shots
 *
 * --live adds the wording now in the dictionaries (product.leftShort) and checks that every real
 * low-stock card renders it with its own count. Other arguments are extra wordings to compare
 * (one without {count} is measured once, e.g. the sold-out tag).
 *
 * For each of the 48 compact cards (every pack shape) at 360, 375, 390 and 430px (three per row),
 * every count 1-19, with the quantity bar closed (empty cart) and open (one of everything in the
 * cart), the tag must:
 *  - stay on one line, with its text inside its own pill (no wrap, no overflow);
 *  - stay in the photo's top-left corner (inside the photo, above the name and the quantity bar);
 *  - not touch the bottle: the measured pack outline (card-frames.json), cap included;
 *  - leave the bottle whole: the pack stays inside its frame (not cropped).
 * It also reports how much the tag column shrinks each pack compared with no tag, so a wording can
 * be compared with the tags the card was designed and checked with ("Zipo {count}", "Imeisha").
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { loadDictionaries } from "../../content/sw-review/dictionaries.mjs";

const PORT = process.env.FIT_PORT ?? "3407";
const ROOT = `http://127.0.0.1:${PORT}/dev/family-card?lang=sw&stock=1`;
const OUT = path.join("docs", "qa", "SW-LOWSTOCK-TAG");
const WIDTHS = [360, 375, 390, 430];
const COUNTS = Array.from({ length: 19 }, (_, i) => i + 1);
const args = process.argv.slice(2);
const live = args.includes("--live");
const shots = args.includes("--shots");
const liveText = loadDictionaries().sw.get("product.leftShort");
const candidates = [...new Set([...(live ? [liveText] : []), ...args.filter(a => !a.startsWith("--"))])];
assert.ok(candidates.length, "Give at least one wording, e.g. \"{count} tu\", or --live");
const frames = JSON.parse(fs.readFileSync("src/components/product/card-frames.json", "utf8"));

/** In the page: every compact card, wording and count, at the current width and cart state. */
async function measure({ candidates, counts, frames }) {
  const box = e => e.getBoundingClientRect();
  const gap = (a, b) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
  const inside = (outer, inner) => inner.left >= outer.left - .5 && inner.right <= outer.right + .5 &&
    inner.top >= outer.top - .5 && inner.bottom <= outer.bottom + .5;
  const cards = [...document.querySelectorAll('[data-grid="compact"] > article')];
  const result = Object.fromEntries(candidates.map(c => [c, {
    widest: 0, widestCount: 0, packGap: Infinity, barGap: Infinity, packShrink: 0, failures: [],
  }]));
  const packOf = card => {
    const img = card.querySelector("a img");
    const frame = frames[card.dataset.sku];
    if (!img) return null;
    const r = box(img);
    if (!frame) return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width };
    const [w, h, x, y, pw, ph] = frame;
    return { left: r.x + r.width * x / w, top: r.y + r.height * y / h, right: r.x + r.width * (x + pw) / w,
      bottom: r.y + r.height * (y + ph) / h, width: r.width * pw / w };
  };
  let open = 0;
  for (const card of cards) {
    const [photo, name] = card.querySelectorAll("a");
    const tag = card.querySelector("[data-note]");
    const frame = tag.nextElementSibling;
    const slot = card.querySelector("[data-open]").parentElement;
    if (card.querySelector('[data-open="true"]')) open++;
    const before = { note: tag.dataset.note, text: tag.textContent };
    // The pack with no tag at all, to see how much a tag column shrinks it.
    tag.dataset.note = "empty";
    tag.textContent = "";
    const bare = packOf(card);
    tag.dataset.note = "low";
    for (const candidate of candidates) {
      const sum = result[candidate];
      for (const count of candidate.includes("{count}") ? counts : [0]) {
        tag.textContent = candidate.replace("{count}", String(count));
        const r = box(tag), p = box(photo);
        const style = getComputedStyle(tag);
        const oneLine = parseFloat(style.lineHeight) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const range = document.createRange();
        range.selectNodeContents(tag);
        const text = range.getBoundingClientRect();
        const fail = reason => sum.failures.push(`${card.dataset.sku} ${count} ${reason}`);
        if (r.width > sum.widest) { sum.widest = r.width; sum.widestCount = count; }
        if (range.getClientRects().length !== 1 || Math.abs(r.height - oneLine) > .5) fail("wraps");
        if (tag.scrollWidth > tag.clientWidth + .5 || text.right > r.right + .5 || text.left < r.left - .5) fail("text overflows its pill");
        if (!inside(p, r) || !inside(box(card), r)) fail("leaves the photo corner");
        if (r.bottom > box(name).top + .5) fail("reaches the name");
        sum.barGap = Math.min(sum.barGap, box(slot).top - r.bottom);
        if (box(slot).top < r.bottom + .5) fail("reaches the quantity bar");
        const pack = packOf(card);
        if (pack) {
          sum.packGap = Math.min(sum.packGap, gap(r, pack));
          if (gap(r, pack) <= 0) fail("touches the bottle");
          if (!inside(box(frame), pack)) fail("bottle cropped");
          if (bare) sum.packShrink = Math.max(sum.packShrink, 1 - pack.width / bare.width);
        }
      }
    }
    tag.dataset.note = before.note;
    tag.textContent = before.text;
  }
  return { cards: cards.length, open, columns: getComputedStyle(cards[0].parentElement).gridTemplateColumns.split(" ").length,
    cardWidth: cards[0].getBoundingClientRect().width, photoHeight: cards[0].querySelector("a").getBoundingClientRect().height, result };
}

async function openPage(browser, width, cart) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(ROOT);
  await page.waitForSelector('[data-grid="compact"] [data-open]');
  if (cart) {
    // One of every in-stock size, so every card's quantity bar is open. Test browser only.
    const lines = await page.evaluate(() => [...document.querySelectorAll('[data-grid="compact"] > article')]
      .filter(card => !card.querySelector('[data-note="out"]')).map(card => ({ sku: card.dataset.sku, quantity: 1 })));
    await page.evaluate(lines => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(lines)), lines);
    await page.reload();
    await page.waitForSelector('[data-grid="compact"] [data-open="true"]');
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return { page, errors };
}

const browser = await chromium.launch();
const round = n => Number.isFinite(n) ? Math.round(n * 10) / 10 : n;
const report = { date: new Date().toISOString(), card: "redesigned compact FamilyCard (setup 3e8c87bd)", url: ROOT,
  widths: WIDTHS, counts: "1-19", candidates: {} };
for (const candidate of candidates) report.candidates[candidate] = { pass: true, widths: {} };
try {
  for (const width of WIDTHS) {
    for (const cart of [false, true]) {
      const { page, errors } = await openPage(browser, width, cart);
      const data = await page.evaluate(measure, { candidates, counts: COUNTS, frames });
      assert.equal(data.cards, 48, "all 48 compact cards");
      assert.equal(data.columns, 3, "three per row");
      if (cart) assert.ok(data.open >= 40, `quantity bars open: ${data.open}`);
      if (live && !cart) {
        const real = await page.evaluate(template => {
          const pattern = new RegExp(`^${template.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{count\\}", "(\\d+)")}$`);
          const low = [...document.querySelectorAll('[data-grid="compact"] [data-note="low"]')];
          return { total: low.length, wrong: low.map(t => t.textContent).filter(text => !pattern.test(text)),
            counts: low.map(t => Number(pattern.exec(t.textContent)?.[1])).sort((a, b) => a - b) };
        }, liveText);
        (report.real ??= {})[width] = real;
        assert.ok(real.total > 0 && real.wrong.length === 0, `real low-stock cards at ${width}: ${JSON.stringify(real)}`);
      }
      for (const candidate of candidates) {
        const sum = data.result[candidate];
        const entry = report.candidates[candidate].widths[width] ??= {
          cardWidth: round(data.cardWidth), photoHeight: round(data.photoHeight), failures: 0, firstFailures: [] };
        Object.assign(entry, {
          widestTag: Math.max(entry.widestTag ?? 0, round(sum.widest)), widestCount: sum.widestCount,
          clearOfBottle: Math.min(entry.clearOfBottle ?? Infinity, round(sum.packGap)),
          clearOfQuantityBar: Math.min(entry.clearOfQuantityBar ?? Infinity, round(sum.barGap)),
          packNarrowerBy: `${Math.max(parseFloat(entry.packNarrowerBy ?? "0"), round(sum.packShrink * 100))}%`,
        });
        entry.failures += sum.failures.length + (errors.length ? 1 : 0);
        entry.firstFailures.push(...sum.failures.slice(0, 3), ...errors.slice(0, 1));
        entry.states = cart ? "bar closed and open" : "bar closed";
        if (sum.failures.length || errors.length) report.candidates[candidate].pass = false;
      }
      await page.close();
    }
  }

  // Pictures: one row of three in-stock cards per width, the first wording at its widest count.
  if (shots) {
    const candidate = candidates[0];
    const slug = candidate.replace("{count}", "n").trim().toLowerCase().replace(/\s+/g, "-");
    for (const width of WIDTHS) {
      const { page } = await openPage(browser, width, false);
      const widest = report.candidates[candidate].widths[width].widestCount;
      const start = await page.evaluate(({ candidate, widest }) => {
        const cards = [...document.querySelectorAll('[data-grid="compact"] > article')];
        const rows = [];
        for (let i = 0; i + 3 <= cards.length; i += 3) rows.push(i);
        const open = i => cards.slice(i, i + 3).every(c => !c.querySelector('[data-note="out"]'));
        const low = i => cards.slice(i, i + 3).some(c => c.querySelector('[data-note="low"]'));
        const start = rows.find(i => open(i) && low(i)) ?? rows.find(open) ?? 0;
        for (const card of cards.slice(start, start + 3)) {
          const tag = card.querySelector("[data-note]");
          tag.dataset.note = "low";
          tag.textContent = candidate.replace("{count}", String(widest));
        }
        cards[start].scrollIntoView({ block: "center" });
        return start;
      }, { candidate, widest });
      await page.evaluate(() => Promise.all([...document.querySelectorAll('[data-grid="compact"] img')]
        .map(img => { img.loading = "eager"; return img.decode().catch(() => {}); })));
      const cards = page.locator('[data-grid="compact"] > article');
      const first = await cards.nth(start).boundingBox();
      const last = await cards.nth(start + 2).boundingBox();
      await page.screenshot({ path: path.join(OUT, `new-card-${slug}-${width}.png`),
        clip: { x: first.x - 6, y: first.y - 6, width: last.x + last.width - first.x + 12, height: first.height + 12 } });
      await page.close();
    }
  }
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(report, null, 2) + "\n");
for (const [candidate, { pass, widths }] of Object.entries(report.candidates)) {
  console.log(`${pass ? "PASS" : "FAIL"}  "${candidate}"`);
  for (const [width, w] of Object.entries(widths)) {
    console.log(`  ${width}px card ${w.cardWidth}x photo ${w.photoHeight}: widest tag ${w.widestTag}px (count ${w.widestCount}), ` +
      `bottle ${w.clearOfBottle}px clear, quantity bar ${w.clearOfQuantityBar}px below, packs up to ${w.packNarrowerBy} narrower than with no tag, ` +
      `${w.failures} failures ${w.firstFailures.slice(0, 2).join("; ")}`);
  }
}
if (report.real) console.log("Real low-stock cards:", JSON.stringify(report.real));
