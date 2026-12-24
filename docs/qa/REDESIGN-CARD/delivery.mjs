// Local Next image optimization enabled. Measure image response bodies only.
import { chromium, webkit } from "playwright";
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { db, origin, localOnly } from "./loopback.mjs";

const [engineName, stage] = process.argv.slice(2);
assert.equal(db, "http://127.0.0.1:3406");
assert.ok(["before", "after"].includes(stage));
const engine = { chromium, webkit }[engineName];
const browser = await engine.launch();
const results = [];
try {
  for (const dpr of [1, 2, 3]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: dpr,
      serviceWorkers: "block", reducedMotion: "reduce",
    });
    await localOnly(page, engine);
    await page.addInitScript(() => {
      localStorage.setItem("jojo-usafi.locale.v1", "en");
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    });
    const requests = [];
    page.on("response", r => {
      const u = new URL(r.url());
      const src = u.searchParams.get("url");
      if (u.pathname !== "/_next/image" || !src?.startsWith(db + "/storage/v1/object/public/product-media/")) return;
      requests.push((async () => {
        const bytes = await r.body();
        const { width, format } = await sharp(bytes).metadata();
        return { url: r.url(), sku: src.split("/").at(-2), width, format, bytes: bytes.length };
      })().catch(error => ({ error: error.message })));
    });
    await page.goto(origin + "/shop?per=12", { waitUntil: "domcontentloaded", timeout: 90000 });
    const cards = page.locator("article[data-family]:visible");
    await cards.nth(11).waitFor();
    await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await cards.count(), 12);
    for (let i = 0; i < 12; i += 2) {
      const card = cards.nth(i);
      await card.evaluate(n => n.scrollIntoView({ block: "center", behavior: "instant" }));
      await cards.nth(i + 1).locator("img").waitFor();
      await page.waitForFunction(index => {
        const row = [...document.querySelectorAll("article[data-family]")].filter(c => c.offsetWidth).slice(index, index + 2);
        return row.every(c => {
          const img = c.querySelector("img");
          return img?.complete && img.naturalWidth > 0;
        });
      }, i);
    }
    const displayed = await cards.evaluateAll(async nodes => Promise.all(nodes.map(async node => {
      const img = node.querySelector("img");
      await img.decode();
      const box = img.getBoundingClientRect();
      const rendered = getComputedStyle(img).objectFit === "contain" ? Math.min(box.width, box.height) : box.width;
      const candidates = img.srcset.split(",").map(src => parseInt(src.trim().split(" ").at(-1), 10));
      return { sku: node.dataset.sku, url: img.currentSrc, rendered, original: +img.getAttribute("width"), candidates };
    })));
    const responses = await Promise.all(requests);
    const rows = displayed.map(({ sku, url, rendered, original, candidates }) => {
      const actual = responses.find(r => r.url === url);
      assert.equal(actual?.sku, sku, "Missing image " + sku);
      const required = Math.min(original, Math.ceil(rendered * dpr));
      if (stage === "after") {
        const smallest = Math.min(original, ...candidates.filter(width => width >= required));
        assert.equal(actual.width, smallest, sku + " should receive the smallest adequate copy");
      }
      return { sku, required, width: actual.width, bytes: actual.bytes, format: actual.format };
    });
    assert.equal(responses.length, 12, "Expected one download per product");
    if (stage === "after") {
      const before = JSON.parse(await readFile(new URL("./published/before-" + engineName + ".json", import.meta.url)));
      assert.deepEqual(rows.map(r => r.sku), before.find(b => b.dpr === dpr).rows.map(r => r.sku));
    }
    const bytes = responses.reduce((n, r) => n + r.bytes, 0);
    assert.ok(bytes > 0 && new Set(rows.map(r => r.sku)).size === 12);
    const undersized = rows.filter(r => r.width < r.required);
    console.log(engineName, stage, dpr, "requests", responses.length, "bytes", bytes, "undersized", undersized);
    results.push({ dpr, requests: responses.length, bytes, rows });
    if (stage === "after" && undersized.length) process.exitCode = 1;
    await page.close();
  }
  await writeFile(new URL("./published/" + stage + "-" + engineName + ".json", import.meta.url),
    JSON.stringify(results, null, 2) + "\n");
} finally { await browser.close(); }
