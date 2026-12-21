import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { anonymous, signIn, routes, publicPaths, open, output, save, size, stable, base } from "./views.mjs";
import { inspect } from "./inspect.mjs";

const stage=process.argv[2];
assert(["before","after"].includes(stage));
const paths=await routes(), failed=[];
const results={};
const before=stage==="before"?{}:JSON.parse(await readFile(output("before.json"),"utf8"));
const browser=await chromium.launch();
try {
  const tasks=[];
  // Local magic links are single-use. Finish each sign-in before requesting another.
  let signing=Promise.resolve();
  for (const role of ["owner","order_staff","guest"]) {
    for (const lang of ["en","sw"]) for (const collapsed of role==="guest"?[false]:[false,true]) {
      tasks.push(async()=>{
        const next=signing.then(()=>role==="guest"?anonymous(browser):signIn(browser,role));
        signing=next.then(()=>undefined,()=>undefined);
        const context=await next;
        await context.addCookies([{name:"jojo_admin_sidebar_collapsed",value:String(collapsed),url:base+"/admin/"}]);
        await context.addInitScript(value=>localStorage.setItem("jojo.admin.sidebar.collapsed",String(value)),collapsed);
        const page=await context.newPage();
        await page.emulateMedia({reducedMotion:"reduce"});
        const errors=[];
        page.on("pageerror",err=>errors.push(err.name));
        for(const [name,path] of Object.entries(role==="guest"?publicPaths:paths)) {
          const group=[role,lang,collapsed?"collapsed":"expanded",name].join("/");
          errors.length=0;
          try {
            await page.setViewportSize(size(1440));
            await open(page,lang,path);
            assert.equal(new URL(page.url()).pathname,path);
            const rail=page.locator("[data-sidebar-collapsed]");
            if(await rail.count()) assert.equal(await rail.getAttribute("data-sidebar-collapsed"),String(collapsed));
            for(const width of [1440,390,2560]) {
              if(width!==1440) { await page.setViewportSize(size(width)); await stable(page); }
              const key=group+"/"+width;
              const result=await page.evaluate(inspect);
              assert(result.boxes>1,"No visible text");
              if(errors.length) result.issues.push(...errors);
              if(stage==="after") {
                const prev=before[key];
                if(!prev) result.issues.push("no baseline");
                else {
                  if(prev.rows!==result.rows) result.issues.push("sidebar row heights changed");
                  for (const w of result.wrapped) if(!prev.wrapped.includes(w)) result.issues.push("new wrap "+w);
                }
                if(!/^jakarta$/i.test(result.families)) result.issues.push("family "+result.families);
                if(!/^(400|500|600)(,(400|500|600))*$/.test(result.weights)) result.issues.push("weight "+result.weights);
                if(result.issues.length) failed.push(key);
              }
              results[key]=result;
            }
          } catch(err) {
            failed.push(group);
            console.error(group,err.message.slice(0,150));
          }
        }
        console.log(role,lang,collapsed,Object.keys(results).length);
        await context.close();
      });
    }
  }
  await Promise.all(Array.from({length:4},async()=>{while(tasks.length) await tasks.shift()();}));
} finally {
  await browser.close();
  await save(stage+".json",Object.fromEntries(Object.entries(results).sort()));
  console.log(Object.keys(results).length,"measurements",failed.length,"flagged");
}
assert.equal(Object.keys(results).length,24*Object.keys(paths).length+6*Object.keys(publicPaths).length);
assert.equal(failed.length,0);
