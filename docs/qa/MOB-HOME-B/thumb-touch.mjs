// Finger drag on the shelf scrollbar thumb, and swipe on the shelf cards, with real touch events. Server :3005.
import { chromium } from "playwright";
const browser = await chromium.launch();
let failed = 0;
for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3005/", { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.locator(".showroom-shelf-bar").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const cdp = await ctx.newCDPSession(page);
  const rail = () => page.evaluate(() => document.querySelector(".showroom-shelf-rail").scrollLeft);
  const box = await page.evaluate(() => { const r = document.querySelector(".showroom-shelf-thumb").getBoundingClientRect(); const b = document.querySelector(".showroom-shelf-bar").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, trackRight: b.right }; });
  const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const before = await rail();
  await send("touchStart", box.x, box.y);
  for (let i = 1; i <= 10; i++) { await send("touchMove", box.x + i * 14, box.y); await new Promise((r) => setTimeout(r, 16)); }
  await send("touchEnd", 0, 0);
  await page.waitForTimeout(400);
  const after = await rail();
  // swipe the cards horizontally
  await page.evaluate(() => document.querySelector(".showroom-shelf-rail").scrollTo({ left: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  const cardBox = await page.evaluate(() => { const r = document.querySelector(".showroom-shelf-card").getBoundingClientRect(); return { x: r.x + r.width / 2, y: Math.min(innerHeight - 60, Math.max(110, r.y + r.height / 2)) }; });
  await send("touchStart", cardBox.x + 100, cardBox.y);
  for (let i = 1; i <= 10; i++) { await send("touchMove", cardBox.x + 100 - i * 22, cardBox.y); await new Promise((r) => setTimeout(r, 16)); }
  await send("touchEnd", 0, 0);
  await page.waitForTimeout(600);
  const swiped = await rail();
  const ok = after > before + 20 && swiped > 20;
  if (!ok) failed++;
  console.log(ok ? "ok  " : "FAIL", `${w}x${h}`, JSON.stringify({ thumbDragMoved: after - before, cardSwipeMoved: swiped }));
  await ctx.close();
}
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
