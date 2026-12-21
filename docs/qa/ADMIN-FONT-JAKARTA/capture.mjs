import { chromium } from "playwright";
import assert from "node:assert/strict";
import { anonymous, signIn, views, publicPaths, open, output, save, size, routes } from "./views.mjs";

const stage = process.argv[2];
assert(["before","after"].includes(stage));
const browser = await chromium.launch();
try {
  const context = await signIn(browser,"owner");
  const page = await context.newPage();
  const guest = await (await anonymous(browser)).newPage();
  const paths = stage === "before" ? views : await routes();
  for (const [name,path] of [...Object.entries(paths).slice(0,9),["sign-in",publicPaths["sign-in"]]]) {
    const target = name === "sign-in" ? guest : page;
    await target.setViewportSize(size(1440));
    await target.emulateMedia({reducedMotion:"reduce"});
    await open(target,"en",path ?? paths[name]);
    if (name === "customer") {
      const orders = page.locator('main a[href^="/admin/orders/"]');
      assert(await orders.count() >= 3 && /DEMO/i.test(await page.locator("main").innerText()));
      if (stage === "before") paths.order = await orders.first().getAttribute("href");
    }
    if (name === "products" && stage === "before") {
      paths.product = await page.locator('main a[href^="/admin/products/"]:not([href*="cost-prices"])').first().getAttribute("href",{timeout:6000});
      await save("demo.json",{ order:paths.order, product:paths.product });
    }
    console.log(name,await target.evaluate(()=>getComputedStyle(document.body).fontFamily));
    for (const width of [1440,390]) {
      await target.setViewportSize(size(width));
      await target.waitForTimeout(450);
      await target.screenshot({path:output(stage+"-"+name+"-"+width+".jpg"),quality:90,animations:"disabled",
        fullPage:["customer","order","overview"].includes(name)});
    }
  }
} finally { await browser.close(); }
