// Is "Track Order" really dead, or is it the way the test taps? Try tap, click and Enter,
// typing with the keyboard (not fill), and log every request the page sends.
import { launch, phone, go, shot, wait, sw, BASE } from "./lib.mjs";

const [lang = "en", sizeArg = "360x640", order = "JU-000008", mobile = "0712 884 210"] = process.argv.slice(2);
const [W, H] = sizeArg.split("x").map(Number);
const browser = await launch();
try {
  const modes = process.env.MODES ? process.env.MODES.split(",") : ["tap", "click", "enter", "tap-desktop"];
  for (const how of modes) {
    const page = how === "tap-desktop"
      ? await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
      : await phone(browser, [W, H], { lang });
    if (how === "tap-desktop") await page.addInitScript(l => localStorage.setItem("jojo-usafi.locale.v1", l), lang);
    const posts = [];
    page.on("request", r => { if (r.method() === "POST") posts.push(r.url().replace(BASE, "")); });
    const errors = [];
    page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
    await page.goto(BASE + sw(lang, "/track-order"), { waitUntil: "load" });
    const early = how.endsWith("-early");
    await wait(early ? 0 : 1500);
    const num = page.locator("#order-number");
    const tel = page.locator("#phone");
    if (how.startsWith("fill")) { await num.fill(order); await tel.fill(mobile); }
    else {
      await num.click(); await page.keyboard.type(order, { delay: 5 });
      await tel.click(); await page.keyboard.type(mobile, { delay: 5 });
    }
    await wait(300);
    console.log(`  values before submit: ${await num.inputValue()} / ${await tel.inputValue()}`);
    const button = page.locator("form:has(#order-number) button[type=submit]");
    const state = await button.evaluate(b => ({ disabled: b.disabled, text: b.innerText, form: !!b.form, action: b.form?.getAttribute("action") }));
    if (how === "enter") await page.keyboard.press("Enter");
    else if (how === "click" || how === "tap-desktop" || how.startsWith("fill-click")) await button.click();
    else { await button.scrollIntoViewIfNeeded(); await button.tap(); }
    await wait(3500);
    const result = await page.evaluate(() => {
      const main = document.querySelector("main")?.innerText.replace(/\s+/g, " ") ?? "";
      const i = main.search(/Track Order|Fuatilia Agizo/);
      return main.slice(i, i + 260);
    });
    console.log(`\n[${how}] button=${JSON.stringify(state)} posts=${JSON.stringify(posts)} errors=${JSON.stringify(errors)}\n  ${result}`);
    await shot(page, `scen/track-debug-${lang}-${how}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
