// Speed on a slow phone link: bytes per page and how long until the shopper can tap "+".
// Network: 1.6 Mbps down, 750 kbps up, 150 ms latency ("fast 3G"), CPU 4x slower.
// Also captures the loading states shown while a filter or the checkout price check is pending.
import { launch, phone, wait, shot, sw, BASE, save } from "./lib.mjs";

const lang = process.argv[2] ?? "en";
const browser = await launch();
const out = {};
try {
  for (const [name, path, ready] of [
    ["shop", "/shop", ".product-tile button[aria-busy=false]"],
    ["pdp", "/product/ozone-liquid-laundry-detergent-white-breeze-1500ml", ".pdp-add-row button[aria-busy=false]"],
    ["cart", "/cart", "[data-checkout-bar] a"],
    ["checkout", "/checkout", "[data-checkout-bar] button"],
  ]) {
    const page = await phone(browser, [360, 640], { lang, cart: [{ sku: "EP20-A09", quantity: 1 }] });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 94000 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const bytes = { document: 0, script: 0, stylesheet: 0, image: 0, font: 0, fetch: 0, other: 0 };
    const types = {};
    cdp.on("Network.responseReceived", e => { types[e.requestId] = e.type; });
    cdp.on("Network.loadingFinished", e => {
      const t = (types[e.requestId] ?? "Other").toLowerCase();
      const k = t in bytes ? t : t === "xhr" ? "fetch" : "other";
      bytes[k] += e.encodedDataLength;
    });
    const t0 = Date.now();
    await page.goto(BASE + sw(lang, path), { waitUntil: "commit", timeout: 120000 });
    await page.waitForSelector("h1", { timeout: 120000 });
    const firstText = Date.now() - t0;
    await page.waitForSelector(ready, { timeout: 120000 }).catch(() => {});
    const usable = Date.now() - t0;
    await page.waitForLoadState("load").catch(() => {});
    await wait(1500);
    const lcp = await page.evaluate(() => window.__lcp);
    out[name] = { firstTextMs: firstText, canTapMs: usable, lcpMs: lcp, kb: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])), totalKb: Math.round(Object.values(bytes).reduce((a, b) => a + b, 0) / 1024) };
    console.log(name, JSON.stringify(out[name]));
    if (name === "shop") {
      // A filter change on the slow link: what does the shopper see while waiting?
      const tab = page.locator(".shop-filter-tabs button").nth(1);
      const tap = tab.tap();
      await wait(450); await shot(page, `speed-${lang}-shop-filter-450ms`);
      await wait(900); await shot(page, `speed-${lang}-shop-filter-1350ms`);
      await tap; await page.waitForURL(/category=/, { timeout: 60000 }).catch(() => {});
      out.filterWaitMs = Date.now() - t0 - usable;
    }
    if (name === "checkout") {
      await page.locator("#fullName").fill("Asha Juma"); await page.locator("#phone").fill("0712 884 210");
      await page.evaluate(() => document.activeElement?.blur());
      await page.locator("[data-checkout-bar] button").tap(); await wait(2500);
      if ((await page.locator("#zoneSlug").getAttribute("aria-expanded")) !== "true") await page.locator("#zoneSlug").tap();
      await wait(600);
      const t1 = Date.now();
      await page.locator("[role=option]").nth(1).tap();
      await wait(300); await shot(page, `speed-${lang}-checkout-quote-300ms`);
      await page.waitForFunction(() => !document.querySelector("aside")?.innerText.match(/Checking prices|Tunakagua bei/), null, { timeout: 60000 }).catch(() => {});
      out.quoteMs = Date.now() - t1;
      await shot(page, `speed-${lang}-checkout-quote-done`);
    }
    await page.context().close();
  }
} finally {
  save(`speed-${lang}`, out);
  console.log(JSON.stringify(out));
  await browser.close();
}
