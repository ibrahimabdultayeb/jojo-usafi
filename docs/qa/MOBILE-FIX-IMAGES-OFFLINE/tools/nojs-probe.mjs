// What hides the Track Order form when the page's JavaScript has not run?
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === BASE || new URL(route.request().url()).origin === "http://127.0.0.1:54321" ? route.continue() : route.abort());
  const page = await ctx.newPage();
  await page.goto(BASE + "/track-order", { waitUntil: "load" });
  const chain = await page.locator("#order-number").evaluate(el => {
    const out = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0 || n.hidden)
        out.push(`${n.tagName.toLowerCase()}${n.id ? "#" + n.id : ""}.${String(n.className).split(" ").slice(0, 3).join(".")} display=${s.display} visibility=${s.visibility} opacity=${s.opacity} hidden=${n.hidden}`);
    }
    return out;
  });
  console.log(chain.length ? chain.join("\n") : "nothing hides it");
  await ctx.close();
} finally {
  await browser.close();
}
