import { chromium } from "playwright";
import fs from "node:fs";
const browser=await chromium.launch();
const page=await browser.newPage();
const rows=[];
for (const path of ["/this-does-not-exist","/sw/haipo","/a/b/c","/product/","/product/no-such-thing"]) {
 const response=await page.goto("http://localhost:3016"+path);
 rows.push({path,status:response.status(),title:await page.title(),heading:await page.locator("h1").allTextContents()});
}
await page.goto("http://localhost:3016/this-does-not-exist");
await page.screenshot({path:"docs/qa/UI-16/before.jpg",type:"jpeg",quality:65});
await browser.close();
fs.writeFileSync("docs/qa/UI-16/before.json",JSON.stringify(rows,null,2)+"\n");
console.log(rows);
