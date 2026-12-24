// Watches every frame while the menu, cart, filters and dropdowns open and close. Fails when the page scrollbar
// blinks, anything pinned to the screen shifts, the page moves, or a scrollbar appears late inside a panel.
// Usage: node docs/qa/SCROLLBAR/check.mjs <site> [chromium|webkit]. No orders; statistics are blocked.
import { chromium, webkit } from "playwright";
import { prepare } from "./local.mjs";

const site = process.argv[2] ?? "http://127.0.0.1:3000", engine = process.argv[3] ?? "chromium";
// Playwright hides classic scrollbars in headless Chromium by default. Shoppers on Windows see them.
const browser = await (engine === "webkit" ? webkit.launch() : chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] }));
const visible = { visible: true };
const cases = [
  ["menu", "/shop", p => p.getByRole("button", { name: /menu/i }).filter(visible).last()],
  ["cart", "/shop", p => p.locator('header button, [data-qa="mobile-dock"] button').filter(visible).and(p.getByRole("button", { name: /cart/i })).last()],
  ["per page dropdown", "/shop", p => p.locator("main [role=combobox]").filter(visible).first()],
  ["card size dropdown", "/shop", p => p.locator("main article [role=combobox]").filter(visible).first()],
  ["filter", "/shop", p => p.getByRole("button", { name: /^filter/i }).filter(visible).first()],
  ["menu on home", "/", p => p.getByRole("button", { name: /menu/i }).filter(visible).last()],
];
let bad = 0, ran = 0;
for (const [width, height] of [[345, 700], [345, 560], [820, 1000], [1440, 900]]) for (const [name, path, find] of cases) {
  if (name === "filter" && width >= 1024) continue;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await prepare(page, site, engine);
  await page.goto(site + path, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(2000);
  const gate = page.locator("dialog[open], [role=dialog]").getByRole("button", { name: /English/ }).first();
  if (await gate.isVisible().catch(() => false)) { await gate.click(); await page.waitForTimeout(1200); }
  if (name === "cart") {
    // Enough lines for the cart to scroll.
    const add = page.getByRole("button", { name: /^Add .* cart/i });
    for (let i = 0, added = 0; i < 12 && added < 6; i++) if (await add.nth(i).isEnabled({ timeout: 500 }).catch(() => false)) { await add.nth(i).click(); added++; await page.waitForTimeout(350); }
  }
  const target = find(page);
  // Bring a card's own picker into view; leave pinned controls where they are.
  await page.evaluate(() => window.scrollTo({ top: 60, behavior: "instant" }));
  if (name === "card size dropdown") await target.evaluate(e => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(800);
  const box = await target.boundingBox();
  await page.evaluate(() => {
    const root = document.documentElement, watch = { dock: '[data-qa="mobile-dock"]', header: "header", main: "main" };
    window.__f = []; window.__on = true;
    const tick = () => {
      const f = { bar: innerWidth - root.clientWidth, hidden: getComputedStyle(root).overflowY === "hidden", y: scrollY };
      for (const [k, s] of Object.entries(watch)) { const e = document.querySelector(s); if (e?.getClientRects().length) { const r = e.getBoundingClientRect(); f[k] = `${r.left.toFixed(1)} to ${r.right.toFixed(1)}`; } }
      const inner = [];
      for (const e of document.querySelectorAll("dialog[open], dialog[open] *, .glide-select__menu, .glide-select__menu *")) {
        if (e.offsetWidth - e.clientWidth <= 2 || e.scrollHeight <= e.clientHeight + 1) continue;
        if (/auto|scroll/.test(getComputedStyle(e).overflowY)) inner.push(e.getAttribute("role") ?? (e.className || e.tagName).toString().slice(0, 28));
      }
      f.inner = inner.join(" | ");
      window.__f.push(f);
      if (window.__on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.waitForTimeout(150);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1700);
  const opened = await page.locator("dialog[open], .glide-select__menu").count();
  await page.screenshot({ path: `tmp/bars-${engine}-${width}x${height}-${name.replace(/ /g, "-")}.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1300);
  const frames = await page.evaluate(() => { window.__on = false; return window.__f; });
  const set = k => [...new Set(frames.map(f => f[k]).filter(v => v !== undefined))];
  const changes = frames.reduce((n, f, i) => n + (i && f.inner !== frames[i - 1].inner ? 1 : 0), 0);
  const problems = [
    !opened && "did not open", set("bar").length > 1 && `page scrollbar ${set("bar").join("/")}px`,
    ...["dock", "header", "main"].map(k => set(k).length > 1 && `${k} moved: ${set(k).join(" / ")}`),
    set("y").length > 1 && `page scrolled: ${set("y").slice(0, 5).join("/")}`,
    changes > 2 && `inner scrollbar blinked ${changes} times (${set("inner").join(", ")})`,
  ].filter(Boolean);
  ran++; if (problems.length) bad++;
  console.log(problems.length ? "BAD " : "ok  ", engine, `${width}x${height}`, name, `${frames.length} frames, bar ${set("bar").join("/")}px`, set("inner").filter(Boolean).join(", ") && `inner bar: ${set("inner").filter(Boolean).join(", ")}`, problems.join("; "));
  await context.close();
}
console.log(bad ? `${bad} of ${ran} BAD` : `ALL ${ran} STEADY`);
await browser.close();
process.exit(bad ? 1 : 0);
