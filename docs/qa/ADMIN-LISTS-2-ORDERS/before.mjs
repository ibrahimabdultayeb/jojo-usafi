import { session, out } from "./browser.mjs";
import { base } from "./local.mjs";
import { writeFileSync } from "node:fs";
const {browser,page} = await session("owner");
const log = {};
try {
  for (const path of ["orders","order-issues"]) {
    const response = await page.goto(base + "/admin/" + path,{timeout:120000});
    await page.locator("[data-admin-toolbar]").waitFor({timeout:60000});
    await page.waitForTimeout(900);
    const body = await response.text();
    log[path] = {bytes:Buffer.byteLength(body),distinctNumbers:new Set(body.match(/JU-\d{6}/g)).size};
    await page.screenshot({path:out("before-"+path+".jpg"),quality:80});
  }
  writeFileSync(out("before.json"),JSON.stringify(log,null,2)+"\n");
} finally { await browser.close(); }
