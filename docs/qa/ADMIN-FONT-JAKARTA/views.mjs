import assert from "node:assert/strict";
import { writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { base, signIn, load } from "../local-admin.mjs";

export { base, signIn };
export const output = file => fileURLToPath(new URL(file, import.meta.url));
export const save = (file, data) => writeFile(output(file), JSON.stringify(data,null,2)+"\n");
export const publicPaths = { "sign-in":"/admin/sign-in", forgot:"/admin/forgot-password", reset:"/admin/set-password", setup:"/admin/setup" };
const analytics = "/admin/more/analytics";
export const views = {
  customer:"/admin/customers/d3e00100-0001-4000-8000-000000000007", overview:"/admin", orders:"/admin/orders",
  order:null, progress:analytics+"/progress", journey:analytics+"/website-journey", reports:analytics,
  products:"/admin/products", settings:"/admin/more/settings", customers:"/admin/customers",
  issues:"/admin/order-issues", inventory:"/admin/inventory", product:null, cost:"/admin/products/cost-prices",
  regular:analytics+"/regular-customers", reorder:analytics+"/reorder", more:"/admin/more",
  activity:"/admin/more/activity", sync:"/admin/more/catalogue-sync", zones:"/admin/more/delivery-zones",
  media:"/admin/more/media", staff:"/admin/more/staff", website:"/admin/more/website", kit:"/admin/kit",
  missing:"/admin/qa-missing-route",
};
export async function routes() {
  return { ...views,...JSON.parse(await readFile(output("demo.json"),"utf8")), ...publicPaths };
}
export const size = width => ({ width, height: width === 390 ? 844 : width >= 1920 ? 1440 : 960 });
export async function stable(page) {
  await page.waitForFunction(() => {
    const main=document.querySelector("main");
    if (!main || document.querySelector(".admin-boot-state,main .admin-fallback,main .admin-route-loading")) return false;
    if (main.innerText.trim().length<4 || !main.checkVisibility({opacityProperty:true,visibilityProperty:true})) return false;
    return [...main.querySelectorAll(".rubber-segment")].every(track=>{
      if (!track.offsetWidth || track.querySelectorAll("button").length<2) return true;
      const clip=getComputedStyle(track.querySelector(".rubber-segment__thumb")).clipPath;
      return !/^inset\(0px round/.test(clip);
    });
  },null,{timeout:12000});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.waitForTimeout(220);
}
export async function open(page, lang, path) {
  if (Object.values(publicPaths).includes(path) || path === views.missing) {
    const response = await page.goto(base+path+"?lang="+lang,{waitUntil:"domcontentloaded"});
    assert(response.ok() || (path === views.missing && response.status() === 404));
    await page.locator(path === views.missing ? ".admin-state" : "main h1").first().waitFor({state:"visible"});
  } else await load(page,lang,path);
  await page.waitForLoadState("load");
  await stable(page);
}
export async function anonymous(browser) {
  const context = await browser.newContext();
  await context.route("**/*",r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
  return context;
}
