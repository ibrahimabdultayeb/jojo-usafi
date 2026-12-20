// LOCAL ONLY probe: what happens over time after an order status action.
// Logs scrollY, the current step, the primary button label/busy state and the
// toast every 100 ms for 4 s. Writes results/probe-status.json.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const base = "http://127.0.0.1:3006";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, storageState: join(here, "_work", "owner-state.json") });
const page = await context.newPage();
const out = [];
for (const stage of ["new", "confirmed", "awaiting_confirmation"]) {
  await page.goto(base + "/admin/orders?stage=" + stage, { waitUntil: "networkidle" });
  const href = await page.locator('a[href^="/admin/orders/"]').first().getAttribute("href");
  await page.goto(base + href, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const label = await page.locator(".admin-primary-action").innerText();
  const samples = [];
  const t0 = Date.now();
  await page.locator(".admin-primary-action").click();
  while (Date.now() - t0 < 4000) {
    samples.push(await page.evaluate((t) => ({
      t,
      scrollY: Math.round(scrollY),
      step: document.querySelector(".admin-order-steps [aria-current=step]")?.textContent ?? null,
      busy: document.querySelector(".admin-primary-action")?.getAttribute("aria-busy"),
      button: document.querySelector(".admin-primary-action")?.textContent ?? null,
      toast: document.querySelector(".admin-feedback-toast")?.textContent ?? null,
      focus: document.activeElement?.tagName + "." + (document.activeElement?.className || "").toString().slice(0, 30),
    }), Date.now() - t0));
    await page.waitForTimeout(100);
  }
  // keep only rows where something changed
  const changes = samples.filter((s, i) => i === 0 || JSON.stringify({ ...s, t: 0 }) !== JSON.stringify({ ...samples[i - 1], t: 0 }));
  out.push({ stage, href, label, changes });
  console.log(stage, label, JSON.stringify(changes));
}
writeFileSync(join(here, "results", "probe-status.json"), JSON.stringify(out, null, 1));
await browser.close();
