// LOCAL STACK ONLY. JOURNEY-CALM: a screenshot of every Website Journey section, for the Owner
// and order staff, in English and Kiswahili, at 390, 1440 and 2560 px, with each section's
// visible words and an overlap/alignment measurement. Run once on the old build ("before") and
// once on the new one ("after"); REPORT.md compares the two.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187) against the
// throwaway local stack jojo-s15, with the test data in fixture.mjs (removed again at the end).
//
//   . ./tmp/s15run/Use-S15Supabase.ps1
//   node docs/qa/JOURNEY-CALM/shots.mjs before|after [owner|staff]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LOGINS, PASSWORD, setupFixture } from "./fixture.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const phase = process.argv[2];
if (!["before", "after"].includes(phase)) throw new Error("use: shots.mjs before|after [owner|staff]");
const roles = process.argv[3] ? [process.argv[3]] : ["owner", "staff"];
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
/** The page's sections in order; the ids that exist pin the order down. */
export const KEYS = ["filters", "coverage", "sources", "devices", "tagged", "share", "funnel", "exits", "abandoned",
  "pages", "searches", "misses", "products", "categories", "buyers"];
const IDS = { coverage: "coverage", sources: "sources", tagged: "campaigns", share: "share", funnel: "funnel",
  exits: "exits", abandoned: "abandoned", misses: "searches", products: "products", buyers: "buyers" };
const WIDTHS = [390, 1440, 2560];
const dir = join(here, phase);
mkdirSync(dir, { recursive: true });
const file = join(here, phase + ".json");
const results = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { base, sections: {}, layout: [], pageErrors: [] };
results.layout = results.layout.filter(row => !roles.includes(row.who));
const save = () => writeFileSync(file, JSON.stringify(results, null, 2) + "\n");

const fixture = await setupFixture();
const browser = await chromium.launch();
async function signIn(who, lang, width) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : width === 2560 ? 1440 : 1000 },
    deviceScaleFactor: width === 390 ? 2 : 1, isMobile: width === 390, hasTouch: width === 390 });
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
async function open(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#split").waitFor({ timeout: 30000 });
  await page.waitForTimeout(2800); // counters finish counting up
}

/** Each section's words and layout, measured in the page. */
const measure = () => {
  const root = document.querySelector("h1").closest("div[lang]");
  const sections = [...root.querySelectorAll("section")];
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[inert]");
  return sections.map(section => {
    const box = section.getBoundingClientRect();
    const head = section.querySelector("h2");
    const headLeft = head ? head.getBoundingClientRect().left : null;
    // Words a reader sees without opening anything: paragraphs and disclosure labels.
    const paragraphs = [...section.querySelectorAll("p")].filter(p => shown(p) && !p.closest("li, [data-split-head]"))
      .map(p => p.innerText.replace(/\s+/g, " ").trim()).filter(Boolean);
    const disclosures = [...section.querySelectorAll("[data-how]")].map(d => ({
      label: d.querySelector("[data-how-toggle]")?.innerText.trim(),
      rules: [...d.querySelectorAll("[data-how-body] li, [data-how-body] p")].map(x => x.textContent.replace(/\s+/g, " ").trim()),
    }));
    const lead = section.querySelector("[data-lead]");
    // Text boxes that overlap each other (two different elements' words drawn on top of one another).
    const rects = [];
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!node.textContent.trim() || !shown(el) || el.closest('[aria-hidden="true"]')) continue;
      const range = document.createRange(); range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) rects.push({ el, r });
    }
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (x > 1 && y > 2) overlaps.push(`${a.el.textContent.trim().slice(0, 30)} × ${b.el.textContent.trim().slice(0, 30)}`);
    }
    // Anything sticking out past the card's sides.
    const outside = [...section.querySelectorAll("*")].filter(el => shown(el) && !el.closest("ol") && (() => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > box.right + 0.5 || r.left < box.left - 0.5);
    })()).map(el => el.tagName + "." + (el.className?.baseVal ?? el.className) + " " + el.textContent.trim().slice(0, 20)).slice(0, 5);
    const leadBox = lead?.getBoundingClientRect();
    const toggle = section.querySelector("[data-how-toggle]")?.getBoundingClientRect();
    return {
      id: section.id || null, heading: head?.innerText.trim() ?? null, height: Math.round(box.height),
      paragraphs, disclosures,
      lead: lead ? { text: lead.innerText.trim(), words: lead.innerText.trim().split(/\s+/).length, lines: Math.round(leadBox.height / parseFloat(getComputedStyle(lead).lineHeight)),
        left: Math.round((leadBox.left - headLeft) * 10) / 10 } : null,
      toggleLeft: toggle && headLeft != null ? Math.round((toggle.left - headLeft) * 10) / 10 : null,
      toggleHeight: toggle ? Math.round(toggle.height) : null,
      overlaps: overlaps.slice(0, 5), outside,
      sideScroll: section.scrollWidth > section.clientWidth + 1,
    };
  });
};

async function shot(page, index, name) {
  const section = page.locator("h1").locator("xpath=ancestor::div[@lang][1]").locator("section").nth(index);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  await section.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.evaluate(() => { for (const el of document.querySelectorAll("body *")) if (["fixed", "sticky"].includes(getComputedStyle(el).position)) { el.dataset.shotV = el.style.visibility; el.style.visibility = "hidden"; } });
  await section.screenshot({ path: join(dir, name + ".jpg"), type: "jpeg", quality: 62 });
  await page.evaluate(() => { for (const el of document.querySelectorAll("[data-shot-v]")) { el.style.visibility = el.dataset.shotV; delete el.dataset.shotV; } });
}

try {
  for (const who of roles) for (const lang of ["en", "sw"]) for (const width of WIDTHS) {
    const where = `${who}-${lang}-${width}`;
    const { context, page } = await signIn(who, lang, width);
    await open(page, JOURNEY);
    const sections = await page.evaluate(measure);
    if (sections.length !== KEYS.length) throw new Error(`${where}: ${sections.length} sections, expected ${KEYS.length}`);
    for (const [key, id] of Object.entries(IDS)) if (sections[KEYS.indexOf(key)].id !== id) throw new Error(`${where}: section order changed at ${key}`);
    const docWidth = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    sections.forEach((s, i) => {
      results.layout.push({ who, lang, width, key: KEYS[i], height: s.height, lead: s.lead, toggleLeft: s.toggleLeft, toggleHeight: s.toggleHeight,
        overlaps: s.overlaps, outside: s.outside, sideScroll: s.sideScroll, pageSideScroll: docWidth > 0 });
      // Words are the same at every width; keep one copy per role and language.
      if (width === 1440) results.sections[`${who}-${lang}`] = Object.fromEntries(sections.map((x, n) => [KEYS[n],
        { heading: x.heading, paragraphs: x.paragraphs, disclosures: x.disclosures, lead: x.lead?.text ?? null }]));
    });
    for (const [i, key] of KEYS.entries()) await shot(page, i, `${where}-${String(i + 1).padStart(2, "0")}-${key}`);
    // The filter card's note about linked orders appears once a source, device, link or zone is chosen.
    await open(page, JOURNEY + "&device=mobile");
    const filtered = (await page.evaluate(measure))[0];
    if (width === 1440) results.sections[`${who}-${lang}`].filtersWithDevice = { paragraphs: filtered.paragraphs, disclosures: filtered.disclosures, lead: filtered.lead?.text ?? null };
    results.layout.push({ who, lang, width, key: "filters (device chosen)", height: filtered.height, lead: filtered.lead, toggleLeft: filtered.toggleLeft,
      toggleHeight: filtered.toggleHeight, overlaps: filtered.overlaps, outside: filtered.outside, sideScroll: filtered.sideScroll });
    await shot(page, 0, `${where}-01-filters-device`);
    console.log(`${phase} ${where}: ${KEYS.length + 1} sections`);
    await context.close();
    save();
  }
  results.passed = true;
} finally {
  fixture.cleanup();
  results.cleanedUp = fixture.cleanedUp();
  console.log(results.cleanedUp ? "cleaned up: 0 test visits or orders remain; stock, price and settings restored" : "CLEANUP INCOMPLETE");
  save();
  await browser.close();
}
