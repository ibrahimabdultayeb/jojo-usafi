// With the page scrollbar left visible, the page behind an open panel must still never move: wheel, keys and a real
// drag on the scrollbar. The panel itself must scroll, and the page must scroll again once it has closed.
import { chromium, webkit } from "playwright";
import { prepare } from "./local.mjs";
const site = process.argv[2] ?? "http://127.0.0.1:3000";
let bad = 0;
const say = (ok, text) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", text); };
for (const engine of ["chromium", "webkit"]) {
  const browser = await (engine === "webkit" ? webkit.launch() : chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] }));
  for (const [width, height] of [[345, 560], [1440, 700]]) for (const name of ["menu", "cart", "dropdown"]) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    await prepare(page, site, engine);
    await page.goto(site + "/shop", { waitUntil: "load" });
    await page.waitForTimeout(2000);
    const gate = page.locator("dialog[open], [role=dialog]").getByRole("button", { name: /English/ }).first();
    if (await gate.isVisible().catch(() => false)) { await gate.click(); await page.waitForTimeout(1200); }
    if (name === "cart") {
      const add = page.getByRole("button", { name: /^Add .* cart/i });
      for (let i = 0, n = 0; i < 12 && n < 7; i++) if (await add.nth(i).isEnabled({ timeout: 500 }).catch(() => false)) { await add.nth(i).click(); n++; await page.waitForTimeout(350); }
    }
    await page.evaluate(() => window.scrollTo({ top: 50, behavior: "instant" }));
    await page.waitForTimeout(600);
    const y = await page.evaluate(() => scrollY);
    const target = name === "dropdown" ? page.locator("main [role=combobox]").filter({ visible: true }).first()
      : name === "menu" ? page.getByRole("button", { name: /menu/i }).filter({ visible: true }).last()
      : page.locator('header button, [data-qa="mobile-dock"] button').filter({ visible: true }).and(page.getByRole("button", { name: /cart/i })).last();
    const box = await target.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(1500);
    const moved = [];
    const see = async how => { const now = await page.evaluate(() => scrollY); if (now !== y) moved.push(`${how} ${y} to ${now}`); };
    await page.mouse.move(8, height / 2); await page.mouse.wheel(0, 400); await page.waitForTimeout(300); await see("wheel");
    if (name !== "dropdown") for (const key of ["PageDown", "End"]) { await page.keyboard.press(key); await page.waitForTimeout(150); await see(key); }
    let panel = "";
    if (name !== "dropdown") {
      const read = () => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll("dialog[open] *")].map(e => e.scrollTop)));
      const room = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll("dialog[open] .slide-over-panel, dialog[open] .slide-over-panel *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => e.scrollHeight - e.clientHeight)));
      await page.evaluate(() => document.querySelectorAll("dialog[open] *").forEach(e => { if (e.scrollTop) e.scrollTop = 0; }));
      await page.mouse.move(width - 90, height / 2); await page.mouse.wheel(0, 200); await page.waitForTimeout(400);
      const top = await read();
      say(room < 2 || top > 0, `${engine} ${width} ${name}: panel scrolls (room ${room}, moved ${top})`);
      await see("wheel over panel");
    }
    // Pressing the scrollbar is a press outside a dropdown, which closes it. Panels must stay and hold.
    if (name !== "dropdown") { await page.mouse.move(width - 4, 20); await page.mouse.down(); await page.mouse.move(width - 4, 200, { steps: 8 }); await page.waitForTimeout(200); await see("scrollbar drag"); await page.mouse.up();
      say(await page.locator("dialog[open]").count() === 1, `${engine} ${width} ${name}: still open`); }
    say(!moved.length, `${engine} ${width} ${name}: page behind holds still ${moved.join("; ")}${panel}`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(1200);
    await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, 300); await page.waitForTimeout(700);
    say(await page.evaluate(() => scrollY) > y, `${engine} ${width} ${name}: page scrolls again after closing`);
    await page.context().close();
  }
  await browser.close();
}
console.log(bad ? `${bad} BAD` : "ALL HELD");
process.exit(bad ? 1 : 0);
