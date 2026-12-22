// Probe: what is on top of an element's centre after scrolling it into view?
//   node probe.mjs <WxH> <lang> <path> <selector> [--cart]
import { launch, phone, go, shot, wait, sw } from "./lib.mjs";

const [sizeArg, lang, path, selector, flag] = process.argv.slice(2);
const [W, H] = sizeArg.split("x").map(Number);
const browser = await launch();
try {
  for (const rep of [1, 2]) {
    const page = await phone(browser, [W, H], { lang, cart: flag === "--cart" ? [{ sku: "EP20-A09", quantity: 1 }] : null });
    await go(page, sw(lang, path));
    const el = page.locator(selector).first();
    await el.scrollIntoViewIfNeeded(); await wait(700);
    const info = await el.evaluate(node => {
      const r = node.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const describe = n => n ? `${n.tagName.toLowerCase()}${n.id ? "#" + n.id : ""}.${String(n.className).split(" ").slice(0, 4).join(".")} "${(n.innerText || "").slice(0, 40).replace(/\s+/g, " ")}"` : "none";
      let bar = document.querySelector("[data-pdp-bar]");
      return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vh: innerHeight, onTop: describe(top), isSelf: top === node || node.contains(top), pdpBar: bar ? { visible: bar.getAttribute("data-visible"), top: Math.round(bar.getBoundingClientRect().top) } : null, dock: (() => { const d = document.querySelector('[data-qa="mobile-dock"]'); return d ? Math.round(d.getBoundingClientRect().top) + " " + getComputedStyle(d).display : null; })() };
    });
    console.log(`rep ${rep}`, JSON.stringify(info));
    await shot(page, `scen/probe-${lang}-${W}x${H}-r${rep}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
