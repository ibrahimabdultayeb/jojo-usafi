import { session,out } from "./browser.mjs";
import { base } from "./local.mjs";
const {browser,page}=await session("owner");
try {
  for (const kind of ["products","inventory"]) {
    const response=await page.goto(base+"/admin/"+kind);
    await page.locator("[data-admin-toolbar]").waitFor({timeout:12000});
    await page.waitForTimeout(900);
    const html=await response.text();
    console.log(kind, "distinct fixture SKUs in initial response",new Set(html.match(/LP-\d{3}/g)).size);
    await page.screenshot({path:out("before-"+kind+".jpg"),quality:78});
  }
} finally {await browser.close()}
