// ANALYTICS-S3 screenshots. LOCAL ONLY: drives `next start -p 3017` against the
// local Supabase stack, signed in through the real sign-in form as the
// disposable Owner (docs/qa/ADM-WEBSITE/seed-local-staff.mjs) and Order staff
// (./seed-order-staff.mjs). Passwords are throwaways for the local database.
//
//   node docs/qa/ANALYTICS-S3/capture.mjs <set> [filter]
//
// <set> names the data state, used as a file-name prefix ("empty", "early").
// Writes JPEGs next to this file and a JSON summary of what each page showed.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// S10, S11 and S12 shots and results go to their own folders; S3's stay where they were.
const [setArg = "early"] = process.argv.slice(2);
const slice = setArg.match(/^s(10|11|12)/)?.[1];
const here = slice
  ? join(dirname(fileURLToPath(import.meta.url)), "..", `ANALYTICS-S${slice}`)
  : dirname(fileURLToPath(import.meta.url));
mkdirSync(here, { recursive: true });
// S11 and S12 sign in afresh rather than reuse earlier slices' saved sessions;
// a "fixture" set runs against S12's disposable stack, so its sessions are separate.
const work = join(here, "..", "..", "..", "tmp", slice === "11" || slice === "12" ? "analytics-s" + slice : "analytics-s3",
  setArg.includes("fixture") ? "fixture" : "");
mkdirSync(work, { recursive: true });
// CAPTURE_BASE points the S12 fixture set at the app built for the disposable stack.
const base = process.env.CAPTURE_BASE ?? "http://127.0.0.1:3017";
const PATH = "/admin/more/analytics/progress";
const PASSWORD = "Local-Proof-2026-x!";
const ACCOUNTS = { owner: "proof.owner@example.test", staff: "proof.staff@example.test" };
const [set = "early", filter = ""] = process.argv.slice(2);

const browser = await chromium.launch();
const results = [];
// Re-shooting some images replaces their entries and keeps the rest of the record.
const resultsFile = join(here, `${set}-results.json`);
function save() {
  const earlier = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, "utf8")) : [];
  const fresh = new Set(results.map(r => r.id));
  writeFileSync(resultsFile, JSON.stringify([...earlier.filter(r => !fresh.has(r.id)), ...results], null, 2));
}

async function session(who) {
  const state = join(work, `${who}-state.json`);
  if (existsSync(state)) return state;
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in?lang=en");
  await page.locator('input[type="email"]').fill(ACCOUNTS[who]);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  await context.storageState({ path: state });
  await context.close();
  return state;
}

async function shot({ who, lang, width, week = "", open = [], all = false, name, view = "" }) {
  const id = `${set}-${who}-${lang}-${width}${name ? "-" + name : ""}`;
  // "=owner-en-1440" picks exactly one shot; any other filter matches part of the name.
  if (filter && (filter.startsWith("=") ? id !== `${set}-${filter.slice(1)}` : !id.includes(filter))) return;
  const context = await browser.newContext({
    storageState: await session(who), viewport: { width, height: width === 390 ? 844 : width === 2560 ? 1440 : 900 },
    reducedMotion: "reduce", deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(String(e)));
  // ?lang= sets the admin language cookie for this and later requests.
  const started = Date.now();
  const response = await page.goto(`${base}${PATH}?lang=${lang}${week ? "&week=" + week : ""}`, { waitUntil: "networkidle", timeout: 60000 });
  const loadMs = Date.now() - started;
  if (!response?.ok()) errors.push(`HTTP ${response?.status()}`);
  if (all) await page.locator("details > summary", { hasText: lang === "sw" ? "Onyesha vipimo vyote" : "Show all" }).first().click();
  for (const label of open) await page.locator("summary", { hasText: label }).first().click();
  // Show the whole page at once and let row entrances finish, so no row is
  // photographed mid-fade and fixed bars sit at the top, not mid-page.
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height: Math.min(height, 12000) });
  await page.waitForTimeout(900);
  // S12: switch the Service section to "By reason"; its height must not change.
  let jump = null;
  if (view === "reasons") {
    const measure = () => page.evaluate(() => document.getElementById("progress-service")?.closest("section")?.getBoundingClientRect().height ?? null);
    const before = await measure();
    const radio = page.locator("#progress-service").locator("xpath=ancestor::section[1]").getByRole("radio").nth(1);
    if (await radio.count()) {
      await radio.click();
      await page.waitForTimeout(600);
      jump = (await measure()) - before;
    }
  }
  const facts = await page.evaluate(() => {
    const text = (sel) => [...document.querySelectorAll(sel)].map(n => n.textContent.trim());
    const doc = document.documentElement;
    return {
      title: document.querySelector("h1")?.textContent,
      // The page's section headings, top to bottom (the section order after merging S9 Goals).
      sections: [...document.querySelectorAll("main h2")].map(h => h.textContent.trim()),
      week: document.querySelector("nav[aria-label] p")?.textContent,
      measures: text("summary > span:nth-child(2)"),
      verdicts: text("summary > span:first-child"),
      reasons: text("summary > span:nth-child(5)"),
      // S10 rows: the icon must sit on the centre of its text's FIRST line (±1.5px),
      // and no two pieces of a row may overlap side by side.
      alignIssues: [...document.querySelectorAll("[data-align]")].flatMap(row => {
        const icon = row.querySelector(":scope > svg"), text = row.querySelector("[data-text]");
        const issues = [];
        if (icon && text) {
          const range = document.createRange();
          range.selectNodeContents(text);
          const first = range.getClientRects()[0], box = icon.getBoundingClientRect();
          const gap = first ? Math.abs((box.top + box.bottom) / 2 - (first.top + first.bottom) / 2) : 0;
          if (gap > 1.5) issues.push(`icon ${gap.toFixed(1)}px off: ${text.textContent.trim().slice(0, 40)}`);
        }
        const parts = [...row.children].map(c => c.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0)
          .sort((a, b) => a.left - b.left);
        for (let i = 1; i < parts.length; i++) {
          const a = parts[i - 1], b = parts[i];
          if (a.bottom > b.top && b.bottom > a.top && a.right > b.left + 0.5) issues.push(`overlap in: ${row.textContent.trim().slice(0, 40)}`);
        }
        return issues;
      }),
      changes: document.querySelector("#progress-changes")?.closest("section")?.innerText ?? null,
      // S11: the records section's text, and whether its columns line up. Rows are
      // separate grids, so each column's left edge must match the heading's and
      // every other row's (±0.5px) wherever the cells share a line.
      records: document.querySelector("#progress-records")?.closest("section")?.innerText ?? null,
      columnIssues: (() => {
        const section = document.querySelector("#progress-records")?.closest("section");
        if (!section) return [];
        const rows = [...section.querySelectorAll("[data-align]")].filter(r => r.children.length === 3 && !r.querySelector(":scope > svg"));
        const visible = rows.filter(r => r.getBoundingClientRect().height > 0);
        const issues = [];
        for (const col of [1, 2]) {
          const lefts = visible.map(r => r.children[col].getBoundingClientRect().left);
          if (lefts.length && Math.max(...lefts) - Math.min(...lefts) > 0.5) issues.push(`column ${col + 1} drifts ${(Math.max(...lefts) - Math.min(...lefts)).toFixed(1)}px`);
        }
        return issues;
      })(),
      // S12: the Service section's text (both views), and whether each figure column
      // lines up down its table: every cell of one kind starts at the same x (±0.5px).
      service: document.querySelector("#progress-service")?.closest("section")?.innerText ?? null,
      serviceColumns: (() => {
        const section = document.querySelector("#progress-service")?.closest("section");
        if (!section) return [];
        const issues = [];
        for (const view of section.querySelectorAll('[id^="service-"]')) {
          const groups = {};
          for (const cell of view.querySelectorAll("li [data-area]")) {
            const box = cell.getBoundingClientRect();
            if (box.width > 0) (groups[cell.dataset.area] ??= []).push(box.left);
          }
          for (const [area, lefts] of Object.entries(groups)) {
            const drift = Math.max(...lefts) - Math.min(...lefts);
            if (drift > 0.5) issues.push(`${view.id} ${area} drifts ${drift.toFixed(1)}px`);
          }
        }
        return issues;
      })(),
      // Rows where the verdict badge runs into the measure name on the same line.
      badgeOverlaps: [...document.querySelectorAll("summary")].filter(s => {
        const badge = s.querySelector(":scope > span:first-child > span"), name = s.children[1];
        if (!badge || !name) return false;
        const a = badge.getBoundingClientRect(), b = name.getBoundingClientRect();
        return a.right > b.left - 4 && a.bottom > b.top && b.bottom > a.top;
      }).length,
      onlyZero: /\b[Oo]nly 0\b| 0 tu\b|\bni 0 tu|na 0 tu/.test(document.querySelector("main")?.innerText ?? ""),
      overflowX: doc.scrollWidth > doc.clientWidth,
      money: /TZS|Product sales|Revenue|Gross profit|Average order|Mauzo|Mapato|Faida/.test(document.querySelector("main")?.innerText ?? ""),
    };
  });
  // A streak of nothing reads as words ("None right now"), never "0 weeks" / "wiki 0".
  facts.zeroStreak = /\b0 (weeks?|days?)\b|\b(wiki|siku) 0\b/i.test(facts.records ?? "");
  facts.recordsMoney = /TZS|Product sales|Mauzo ya bidhaa/.test(facts.records ?? "");
  // The Service section has no money for anyone.
  facts.serviceMoney = /TZS|Product sales|Mauzo ya bidhaa/.test(facts.service ?? "");
  facts.jump = jump;
  await page.screenshot({ path: join(here, id + ".jpg"), fullPage: true, type: "jpeg", quality: 82 });
  results.push({ id, url: page.url().replace(base, ""), loadMs, errors, ...facts });
  console.log(id, facts.overflowX ? "OVERFLOW" : "ok", facts.money ? "money" : "no-money",
    `align:${facts.alignIssues.length}`, `columns:${facts.columnIssues.length + facts.serviceColumns.length}`, `badges:${facts.badgeOverlaps}`,
    facts.recordsMoney ? "records-money" : "", facts.serviceMoney ? "SERVICE-MONEY" : "", facts.zeroStreak ? "ZERO-STREAK" : "",
    jump === null ? "" : `jump:${jump}`, errors.length ? errors : "");
  await context.close();
}

// "zero": the zero-count wording fix. A counted week with no orders, payments
// or deliveries (7 Dec), every measure shown, Owner, 1440, EN and SW.
if (set === "zero") {
  for (const lang of ["en", "sw"]) await shot({ who: "owner", lang, width: 1440, week: "2026-12-07", all: true });
  await browser.close();
  save();
  process.exit(0);
}

/**
 * S12: a still image cannot prove motion. Switch the Service section to "By
 * reason" and sample both views' opacity and the section's height over time,
 * with full motion and with reduced motion.
 */
async function probe(reduced) {
  const context = await browser.newContext({
    storageState: await session("owner"), viewport: { width: 1440, height: 900 },
    reducedMotion: reduced ? "reduce" : "no-preference", deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(`${base}${PATH}?lang=en`, { waitUntil: "networkidle", timeout: 60000 });
  await page.locator("#progress-service").scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const samples = await page.evaluate(async () => {
    const section = document.getElementById("progress-service")?.closest("section");
    const zones = document.getElementById("service-zones"), reasons = document.getElementById("service-reasons");
    const radio = section?.querySelectorAll('[role="radio"]')[1];
    if (!section || !zones || !reasons || !radio) return null;
    const before = section.getBoundingClientRect().height;
    const start = performance.now();
    radio.click();
    // Every animation frame for 400ms: the timing of React's render cannot hide the fade.
    const out = [];
    await new Promise(done => {
      const frame = () => {
        out.push({
          ms: Math.round(performance.now() - start),
          reasons: Number(getComputedStyle(reasons).opacity).toFixed(2), zones: Number(getComputedStyle(zones).opacity).toFixed(2),
          heightChange: section.getBoundingClientRect().height - before,
        });
        if (performance.now() - start < 400) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
    // Keep the frames where something is changing, plus the first and last.
    return out.filter((s, i) => i === 0 || i === out.length - 1 || s.reasons !== out[i - 1].reasons);
  });
  await context.close();
  const id = `${set}-probe-${reduced ? "reduced" : "full"}`;
  console.log(id, JSON.stringify(samples));
  return { id, samples };
}

for (const who of ["owner", "staff"]) {
  for (const lang of ["en", "sw"]) {
    for (const width of [390, 1440, 2560]) await shot({ who, lang, width });
  }
}
// S12 data sets: the "By reason" view, and the motion probe.
if (slice === "12" && !set.includes("local")) {
  for (const lang of ["en", "sw"]) {
    await shot({ who: "owner", lang, width: 1440, view: "reasons", name: "reasons" });
    await shot({ who: "owner", lang, width: 390, view: "reasons", name: "reasons" });
  }
  await shot({ who: "staff", lang: "sw", width: 390, view: "reasons", name: "reasons" });
  if (!filter) for (const reduced of [false, true]) results.push(await probe(reduced));
}
// "s10…" / "s11…" / "s12…": the full grid above (plus S12's extras) is all they need.
if (slice) {
  await browser.close();
  save();
  process.exit(0);
}
// Details: opened rows with their 13-week line, the full list, and a week before tracking began.
const rows = { en: ["Completed orders", "Visits"], sw: ["Maagizo yaliyokamilika", "Vipindi vya kutembelea"] };
for (const lang of ["en", "sw"]) {
  await shot({ who: "owner", lang, width: 1440, open: rows[lang], name: "rows-open" });
  await shot({ who: "owner", lang, width: 390, open: rows[lang], name: "rows-open" });
  await shot({ who: "owner", lang, width: 1440, all: true, name: "all" });
  await shot({ who: "staff", lang, width: 390, all: true, name: "all" });
  await shot({ who: "owner", lang, width: 1440, week: "2026-11-23", name: "not-tracked" });
  await shot({ who: "staff", lang, width: 390, week: "2026-11-23", name: "not-tracked" });
}
await browser.close();
save();
