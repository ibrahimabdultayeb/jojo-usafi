// Stepper behaviour on phones (EN + SW): progress 0 when it appears, complete when fully in view, tap pins a step. Server on :3005.
import { chromium } from "playwright";
const browser = await chromium.launch();
let failed = 0;
for (const [w, h] of [[360, 640], [390, 844]]) for (const locale of ["en", "sw"]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  const read = () => page.evaluate(() => { const l = document.querySelector(".showroom-order-steps"); return { p: +(l.style.getPropertyValue("--order-progress") || 0), cur: [...l.children].findIndex((li) => li.hasAttribute("data-current")) }; });
  const at = (fn) => page.evaluate(fn).then(() => page.waitForTimeout(500));
  await at(() => { const s = document.querySelector("#how-ordering-works"); scrollTo({top: s.getBoundingClientRect().top + scrollY - innerHeight + 8, behavior: "instant"}); });
  const appear = await read();
  await at(() => { const s = document.querySelector("#how-ordering-works"); const r = s.getBoundingClientRect(); scrollTo({top: r.top + scrollY + r.height - innerHeight, behavior: "instant"}); });
  const full = await read();
  await at(() => { const s = document.querySelector("#how-ordering-works"); const r = s.getBoundingClientRect(); scrollTo({top: r.top + scrollY + r.height - innerHeight - 100, behavior: "instant"}); });
  const mid = await read();
  await page.locator(".showroom-order-steps li:nth-child(2) .showroom-step-icon").tap();
  await page.waitForTimeout(250);
  const tapped = await read();
  const textVisible = await page.evaluate(() => { const li = document.querySelectorAll(".showroom-order-steps li")[1]; const t = li.querySelector(".showroom-step-text"); const r = t.getBoundingClientRect(); return getComputedStyle(t).opacity === "1" && r.left >= 0 && r.right <= innerWidth; });
  const ok = appear.p === 0 && appear.cur === 0 && full.p === 1 && full.cur === 4 && mid.p > 0 && mid.p < 1 && tapped.cur === 1 && textVisible;
  if (!ok) failed++;
  console.log(ok ? "ok  " : "FAIL", `${w}x${h}-${locale}`, JSON.stringify({ appear, mid, full, tapped, textVisible }));
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);



