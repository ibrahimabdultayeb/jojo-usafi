// ADM-MOTION-E frame strips. LOCAL ONLY: next start -p 3006 + local Supabase.
//   node docs/qa/ADM-MOTION-E/strips.mjs
// Reuses the R0 harness (../ADM-MOTION-R0/strip.mjs): CSS/WAAPI clock slowed to
// 0.25x via CDP so frames at 0/60/120/200/400 ms are animation time; every
// animation's duration/easing, DOM changes, layout shift and focus are logged.
// Note: motion/react drives the keyed rows with WAAPI where it can, so those
// are slowed too; the CountTo number tween is rAF and runs in real time.
// The one write: the local "Proof Manager" role goes Manager -> Order staff,
// then is set back to Manager.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strip, prepareContext, sleep } from "../ADM-MOTION-R0/strip.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "strips");
mkdirSync(out, { recursive: true });
const base = "http://127.0.0.1:3006";
const browser = await chromium.launch();
const results = [];

async function session(width, height, reduce) {
  const phone = width < 820;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduce ? "reduce" : "no-preference", isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  context.setDefaultTimeout(8000);
  await prepareContext(context);
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in");
  await page.locator('input[type="email"]').fill("proof.owner@example.test");
  await page.locator('input[type="password"]').fill("Local-Proof-2026-x!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin(?!\/sign-in)/, { timeout: 30000 });
  return { context, page, phone };
}
const go = async (page, path) => { await page.goto(base + path, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {}); await sleep(1200); };

const only = process.argv[2] ? Number(process.argv[2]) : null;
const saved = (() => { try { return JSON.parse(readFileSync(join(here, "results.json"), "utf8")); } catch { return []; } })();
if (only) results.push(...saved.filter(r => !String(r.config).startsWith(String(only))));
for (const [width, height] of [[1440, 900], [390, 844]].filter(([w]) => !only || w === only)) for (const reduce of [false, true]) {
  const { context, page, phone } = await session(width, height, reduce);
  const tag = `${width}${reduce ? "-reduced" : ""}`;
  const S = async (id, title, action, opts = {}) => {
    process.stdout.write(`${tag}/${id} `);
    try {
      // The "settled" frame is shot while the clock is still slowed 4x, so it
      // waits long enough for a 380 ms entrance + 200 ms exit to finish (x4).
      const r = await strip(page, out, `${id}-${tag}`, `${title} · ${width}px${reduce ? " · reduced motion" : ""}`, action, { ...opts, settle: 4000 });
      await sleep(1500);
      r.config = tag; results.push(r);
      console.log(r.error ? "ERR " + r.error : `ok anims=${r.anims?.length} ${r.image?.kb}KB`);
    } catch (e) { console.log("FAILED " + e.message.split("\n")[0]); results.push({ id, config: tag, error: e.message.split("\n")[0] }); }
  };
  const trigger = () => page.getByRole("button", { name: /^Filters and sorting/ }).first();
  const panel = () => phone ? page.getByRole("dialog", { name: "Filters and sorting" }) : page.locator("[data-admin-toolbar] [role=dialog]");

  // 1. Search typing (and typing lag: main-thread long tasks while typing).
  await go(page, "/admin/orders");
  await page.evaluate(() => { window.__long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ type: "longtask" }); });
  await S("e01-search-typing", "Orders: typing a search", () => page.getByRole("searchbox").pressSequentially("Mwinyi", { delay: 40 }));
  results.at(-1).longTasksMs = await page.evaluate(() => window.__long);
  await page.getByRole("searchbox").fill(""); await sleep(2000);

  // 2. Filter change (desktop panel / phone sheet), 3. sort "tab" switch with glide + reorder.
  await S("e02-filter-open", phone ? "Orders: filter sheet opens" : "Orders: filter panel opens", () => trigger().click(), { settle: 800 });
  await S("e03-filter-change", "Orders: tick a status filter", () => panel().locator("input[type=checkbox]").first().check(), { settle: 1500 });
  await S("e04-sort-switch", "Orders: sort Newest → Oldest (glide + reorder)", () => panel().locator("label", { hasText: /^Oldest/ }).click(), { settle: 1500 });
  await S("e05-filter-close", phone ? "Orders: filter sheet closes" : "Orders: filter panel closes", () => page.keyboard.press("Escape"), { settle: 800 });
  await S("e06-chip-remove", "Orders: remove a filter chip", () => page.getByRole("button", { name: /^Remove / }).first().click(), { settle: 1200 });

  // 4. Next page.
  await go(page, "/admin/products");
  const next = page.getByRole("button", { name: "Next", exact: true });
  await next.scrollIntoViewIfNeeded();
  await S("e07-next-page", "Products: next page (set cross-fade)", () => next.click(), { settle: 1500 });

  // 5. Empty result.
  await go(page, "/admin/inventory");
  await S("e08-empty-result", "Inventory: search with no matches", () => page.getByRole("searchbox").fill("zzzzzz"), { settle: 1500 });
  await S("e09-empty-back", "Inventory: clear search, rows return", () => page.getByRole("searchbox").fill(""), { settle: 1500 });

  // 6. Staff role change (one config only writes; restored afterwards).
  if (!reduce) {
    await go(page, "/admin/more/staff");
    const role = page.getByRole("combobox", { name: "Role for Proof Manager" });
    await role.scrollIntoViewIfNeeded();
    await S("e10-staff-role", "Staff: role Manager → Order staff (busy, toast)", async () => { await role.click(); await page.getByRole("option", { name: "Order staff" }).click(); }, { settle: 3000 });
    await sleep(1500);
    await role.click(); await page.getByRole("option", { name: "Manager" }).click(); await sleep(3000);
    console.log("role restored:", await role.innerText());
  }
  await context.close();
}
writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 1));
await browser.close();
