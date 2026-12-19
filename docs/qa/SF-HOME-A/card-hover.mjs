// Item 3: featured shelf card hover = glow only, no lift. Local server on :3005.
//   node docs/qa/SF-HOME-A/card-hover.mjs <frames|recheck>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = "http://localhost:3005";
const mode = process.argv[2] ?? "frames";
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (name, value, ok) => { results.push({ name, value, ok }); console.log(ok ? "ok  " : "FAIL", name, JSON.stringify(value)); };

async function jpeg(page, name, clip) {
  const path = join(frames, name + ".jpg");
  for (const quality of [70, 55, 40, 28]) {
    await page.screenshot({ path, type: "jpeg", quality, clip });
    if (statSync(path).size < 150 * 1024) return;
  }
}

const browser = await chromium.launch();
for (const locale of ["en", "sw"]) for (const width of [1440, 390]) {
  const height = width === 1440 ? 900 : 844;
  const tag = `${width}-${locale}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(base + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.locator("#featured-products").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  // Pin the panel so the first cards are on screen.
  const pinY = await page.evaluate(() => { const o = document.querySelector(".showroom-shelf-pin") ?? document.querySelector("#featured-products"); const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78; return o.getBoundingClientRect().top + scrollY - nav + 2; });
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), pinY);
  await page.waitForTimeout(700);
  await page.waitForTimeout(1200);
  const idx = await page.evaluate(() => [...document.querySelectorAll(".showroom-shelf-card")].findIndex((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }));
  note(`${tag} a fully visible card exists at pin start`, idx, idx >= 0);
  const card = page.locator(".showroom-shelf-card").nth(Math.max(0, idx));
  const read = () => card.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { top: Math.round(r.top * 10) / 10, left: Math.round(r.left * 10) / 10, w: Math.round(r.width), h: Math.round(r.height), transform: cs.transform, shadow: cs.boxShadow, transition: cs.transitionProperty }; });
  const rest = await read();
  const box = await card.boundingBox();
  const clip = { x: Math.max(0, box.x - 30), y: Math.max(0, box.y - 30), width: Math.min(width - Math.max(0, box.x - 30), box.width + 60), height: box.height + 60 };
  await jpeg(page, `item3-${tag}-rest`, clip);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.waitForTimeout(500);
  const hit = await card.evaluate((el) => el.matches(":hover"));
  const chain = await page.evaluate(([x, y]) => { const out = []; for (let n = document.elementFromPoint(x, y); n && n !== document.body; n = n.parentElement) out.push(n.tagName + "." + String(n.className).slice(0, 40)); return out.slice(0, 6); }, [box.x + box.width / 2, box.y + box.height / 3]);
  note(`${tag} pointer really is over the card`, { hit, box, chain }, hit);
  const hover = await read();
  await jpeg(page, `item3-${tag}-hover`, clip);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(400);
  await card.locator("a").first().focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  const focus = await read();
  const box2 = await card.boundingBox();
  await jpeg(page, `item3-${tag}-focus`, { x: Math.max(0, box2.x - 30), y: Math.max(0, box2.y - 30), width: Math.min(width - Math.max(0, box2.x - 30), box2.width + 60), height: box2.height + 60 });
  note(`${tag} no lift on hover`, { rest: rest.top, hover: hover.top, transform: hover.transform }, hover.top === rest.top && hover.left === rest.left && (hover.transform === "none" || hover.transform === "matrix(1, 0, 0, 1, 0, 0)"));
  note(`${tag} no layout shift (size unchanged)`, [rest.w, rest.h, hover.w, hover.h], rest.w === hover.w && rest.h === hover.h);
  note(`${tag} glow appears on hover`, hover.shadow, hover.shadow !== rest.shadow && /36, 99, 196/.test(hover.shadow));
  note(`${tag} glow on keyboard focus, still no movement`, { top: focus.top, shadow: focus.shadow }, focus.top === rest.top && /36, 99, 196/.test(focus.shadow));
  note(`${tag} only the shadow transitions`, rest.transition, rest.transition === "box-shadow");
  note(`${tag} no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  await context.close();
}
writeFileSync(join(here, `results-item3-${mode}.json`), JSON.stringify({ base, results }, null, 2));
await browser.close();
console.log(`\n${results.length} checks, ${results.filter((r) => !r.ok).length} failed`);
