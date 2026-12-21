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

// S10 and S11 shots and results go to their own folders; S3's stay where they were.
const [setArg = "early"] = process.argv.slice(2);
const slice = setArg.match(/^s(10|11)/)?.[1];
const here = slice
  ? join(dirname(fileURLToPath(import.meta.url)), "..", `ANALYTICS-S${slice}`)
  : dirname(fileURLToPath(import.meta.url));
mkdirSync(here, { recursive: true });
// S11 signs in afresh rather than reuse earlier slices' saved sessions.
const work = join(here, "..", "..", "..", "tmp", slice === "11" ? "analytics-s11" : "analytics-s3");
mkdirSync(work, { recursive: true });
const base = "http://127.0.0.1:3017";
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

async function shot({ who, lang, width, week = "", open = [], all = false, name }) {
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
  const facts = await page.evaluate(() => {
    const text = (sel) => [...document.querySelectorAll(sel)].map(n => n.textContent.trim());
    const doc = document.documentElement;
    return {
      title: document.querySelector("h1")?.textContent,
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
  await page.screenshot({ path: join(here, id + ".jpg"), fullPage: true, type: "jpeg", quality: 82 });
  results.push({ id, url: page.url().replace(base, ""), loadMs, errors, ...facts });
  console.log(id, facts.overflowX ? "OVERFLOW" : "ok", facts.money ? "money" : "no-money",
    `align:${facts.alignIssues.length}`, `columns:${facts.columnIssues.length}`, `badges:${facts.badgeOverlaps}`,
    facts.recordsMoney ? "records-money" : "", facts.zeroStreak ? "ZERO-STREAK" : "", errors.length ? errors : "");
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

for (const who of ["owner", "staff"]) {
  for (const lang of ["en", "sw"]) {
    for (const width of [390, 1440, 2560]) await shot({ who, lang, width });
  }
}
// "s10…" / "s11…": What changed, Records and streaks. The full grid above is all they need.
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
