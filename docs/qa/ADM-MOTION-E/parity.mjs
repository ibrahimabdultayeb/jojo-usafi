// ADM-MOTION-E settled parity. LOCAL ONLY (next start -p 3006, local Supabase).
//   node docs/qa/ADM-MOTION-E/parity.mjs capture <label> [repeats]
//   node docs/qa/ADM-MOTION-E/parity.mjs compare <labelA> <labelB>
// Captures full-page PNGs of the 7 list screens at 1440x900 and 390x844 after
// everything has settled (3 s). The ambient PatternWaves canvas is hidden on
// BOTH sides because it animates continuously and is not part of this work.
// Compare reports differing pixels per screen (any channel delta > 8).
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = join(here, "_work");
mkdirSync(work, { recursive: true });
const base = "http://127.0.0.1:3006";
const routes = { orders: "/admin/orders", products: "/admin/products", inventory: "/admin/inventory", media: "/admin/more/media",
  customers: "/admin/customers", staff: "/admin/more/staff", activity: "/admin/more/activity" };
const viewports = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const [mode, a, b] = process.argv.slice(2);

async function signIn(browser) {
  const state = join(work, "owner-state.json");
  if (existsSync(state)) return state;
  const page = await (await browser.newContext()).newPage();
  await page.goto(base + "/admin/sign-in");
  await page.locator('input[type="email"]').fill("proof.owner@example.test");
  await page.locator('input[type="password"]').fill("Local-Proof-2026-x!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin(?!\/sign-in)/, { timeout: 30000 });
  await page.context().storageState({ path: state });
  return state;
}

if (mode === "capture") {
  const repeats = Number(b ?? 1);
  const browser = await chromium.launch();
  const storageState = await signIn(browser);
  for (const [vpName, viewport] of Object.entries(viewports)) {
    const context = await browser.newContext({ viewport, storageState, isMobile: vpName === "phone", hasTouch: vpName === "phone", deviceScaleFactor: 1 });
    const page = await context.newPage();
    for (let r = 1; r <= repeats; r++) for (const [name, path] of Object.entries(routes)) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
      await page.addStyleTag({ content: ".admin-waves{display:none!important}" });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: join(work, `${a}-${r}-${vpName}-${name}.png`), fullPage: true, animations: "disabled", caret: "hide" });
    }
    await context.close();
  }
  await browser.close();
  console.log("captured", a, repeats);
}

// Interleaved A/B: old build on :3006 ("main"), new build on :3007 ("e"). Each
// screen is shot on both servers back to back, so live changes to the shared
// local database (other sessions advance demo orders) land on both sides.
// The browser clock is fixed so client-side "last seen" labels can't tick.
if (mode === "pair") {
  const repeats = Number(a ?? 1);
  const browser = await chromium.launch();
  const storageState = await signIn(browser);
  const fixed = new Date("2026-12-20T09:00:00Z");
  for (let r = 1; r <= repeats; r++) for (const [vpName, viewport] of Object.entries(viewports)) {
    const context = await browser.newContext({ viewport, storageState, isMobile: vpName === "phone", hasTouch: vpName === "phone", deviceScaleFactor: 1 });
    await context.clock.setFixedTime(fixed);
    const page = await context.newPage();
    for (const [name, path] of Object.entries(routes)) for (const [label, port] of [["main", 3006], ["e", 3007]]) {
      await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
      await page.addStyleTag({ content: ".admin-waves{display:none!important}" });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: join(work, `${label}${r}-${vpName}-${name}.png`), fullPage: true, animations: "disabled", caret: "hide" });
    }
    await context.close();
  }
  await browser.close();
  console.log("paired", repeats);
}

if (mode === "compare") {
  const rows = [];
  for (const vpName of Object.keys(viewports)) for (const name of Object.keys(routes)) {
    const fa = join(work, `${a}-${vpName}-${name}.png`), fb = join(work, `${b}-${vpName}-${name}.png`);
    if (!existsSync(fa) || !existsSync(fb)) { rows.push({ vpName, name, result: "missing" }); continue; }
    const [ia, ib] = await Promise.all([fa, fb].map(f => sharp(f).raw().toBuffer({ resolveWithObject: true })));
    if (ia.info.width !== ib.info.width || ia.info.height !== ib.info.height) {
      rows.push({ vpName, name, result: `size ${ia.info.width}x${ia.info.height} vs ${ib.info.width}x${ib.info.height}` }); continue;
    }
    let diff = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    const c = ia.info.channels, w = ia.info.width;
    for (let i = 0; i < ia.data.length; i += c) {
      if (Math.abs(ia.data[i] - ib.data[i]) > 8 || Math.abs(ia.data[i + 1] - ib.data[i + 1]) > 8 || Math.abs(ia.data[i + 2] - ib.data[i + 2]) > 8) {
        diff++;
        const p = i / c, x = p % w, y = Math.floor(p / w);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
    }
    rows.push({ vpName, name, result: diff, size: `${ia.info.width}x${ia.info.height}`, box: diff ? `[${x0},${y0}]-[${x1},${y1}]` : "" });
  }
  console.log(rows.map(r => `${r.vpName.padEnd(8)} ${r.name.padEnd(10)} ${r.result} ${r.size ?? ""} ${r.box ?? ""}`).join("\n"));
  writeFileSync(join(here, `parity-${a}-vs-${b}.json`), JSON.stringify(rows, null, 1));
}
