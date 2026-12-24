// Main buttons on laptops: rest, hover, pressed, keyboard focus and disabled, with WCAG contrast of
// the label in each state. Local only. No orders.
//   node docs/qa/LAPTOP-STYLE/tools/states.mjs [out.json]
import { chromium, webkit } from "playwright";
import { writeFileSync } from "node:fs";
const BASE = "http://127.0.0.1:3403", DB = "http://127.0.0.1:54321";
const OUT = process.argv[2] ?? "docs/qa/LAPTOP-STYLE/logs/states.json";
const CART = [{ sku: "EP01-A02", quantity: 2 }, { sku: "EP05-A03", quantity: 1 }];
const cases = [
  ["cart Checkout", "/cart", CART, "main a.storefront-action"],
  ["product Add To Cart", "/product/multix-multipurpose-detergent-lemon-fresh-750ml", [], ".pdp-add-row > button.main-action"],
  ["product View Cart", "/product/multix-multipurpose-detergent-lemon-fresh-5lt", CART, ".pdp-add-row > button.main-action"],
  ["Track Order", "/track-order", CART, "form button.storefront-action"],
  ["empty cart Start Shopping", "/cart", [], "main a.storefront-action"],
  ["checkout Place Order", "/checkout", CART, "#checkout-form button.storefront-action, [data-qa-anchor=checkout-place-order]"],
];
const measure = (page, sel) => page.evaluate(sel => {
  const el = [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 1);
  if (!el) return null;
  const cs = getComputedStyle(el);
  const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bg = cs.backgroundColor, fg = cs.color;
  const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
  return { bg, fg, contrast: +ratio.toFixed(2), opacity: cs.opacity, outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, offset: cs.outlineOffset, font: `${cs.fontWeight} ${cs.fontFamily.split(",")[0]}`, shadow: cs.boxShadow, disabled: el.disabled === true || el.getAttribute("aria-disabled") === "true" };
}, sel);
const rows = [];
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const b = await engine.launch();
  for (const [label, path, cart, sel] of cases) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    await ctx.route("**/*", async r => {
      const u = new URL(r.request().url());
      if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
      if (![BASE, DB].includes(u.origin) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
      if (name === "webkit" && r.request().resourceType() === "document") {
        const res = await r.fetch(); const hd = { ...res.headers() };
        for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
        return r.fulfill({ response: res, headers: hd });
      }
      return r.continue();
    });
    await ctx.addInitScript(cart => { if (sessionStorage.getItem("qa")) return; sessionStorage.setItem("qa", "1"); localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart)); }, cart);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    const el = page.locator(sel).filter({ visible: true }).first();
    const row = { browser: name, button: label };
    try {
      await el.scrollIntoViewIfNeeded();
      row.rest = await measure(page, sel);
      const box = await el.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(400);
      row.hover = await measure(page, sel);
      await page.mouse.down(); await page.waitForTimeout(150);
      row.pressed = await measure(page, sel);
      await page.mouse.move(2, 2); await page.mouse.up(); await page.waitForTimeout(300); // released away: no click
      // Reach it with the keyboard (Safari does not show a ring for focus moved by script).
      await el.focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); await page.waitForTimeout(250);
      row.focus = await measure(page, sel);
      row.focusIsOnButton = await page.evaluate(sel => document.activeElement === [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 1), sel);
      // Disabled: switch this button off, as the page does when it cannot act.
      await el.evaluate(e => { if ("disabled" in e && e.tagName === "BUTTON") e.disabled = true; else e.setAttribute("aria-disabled", "true"); e.blur(); });
      await page.waitForTimeout(250);
      row.disabledState = await measure(page, sel);
    } catch (e) { row.error = e.message.split("\n")[0].slice(0, 120); }
    rows.push(row);
    console.log(`${name} ${label}: rest ${row.rest?.bg} ${row.rest?.contrast}:1${row.rest?.disabled ? " (disabled, opacity " + row.rest.opacity + ")" : ""} · hover ${row.hover?.bg} ${row.hover?.contrast}:1 · pressed ${row.pressed?.bg} · focus ${row.focus?.outline} offset ${row.focus?.offset}${row.focusIsOnButton ? "" : " (focus elsewhere)"} · disabled opacity ${row.disabledState?.opacity}${row.error ? " · " + row.error : ""}`);
    await ctx.close();
  }
  await b.close();
}
writeFileSync(OUT, JSON.stringify(rows, null, 1));
