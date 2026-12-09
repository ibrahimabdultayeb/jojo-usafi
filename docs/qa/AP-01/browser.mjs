import { build } from "vite";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = resolve("docs/qa/AP-01");
const before = process.argv.includes("--before");
const bundle = await build({
 define: { "process.env.NODE_ENV": JSON.stringify("development") }, configFile: false, logLevel: "error", oxc: { jsx: { runtime: "automatic" } },
 resolve: { alias: { "@": resolve("src"), "next/navigation": "virtual:navigation" } },
 plugins: [{ name: "fixture", resolveId(id) { if(id === "virtual:navigation") return id; }, load(id) { if(id === "virtual:navigation") return "export const usePathname = () => location.pathname;"; } }],
 build: { write: false, minify: false, lib: { entry: resolve(dir, "fixture.tsx"), formats: ["iife"], name: "Fixture" } }
});
const js = (Array.isArray(bundle) ? bundle[0] : bundle).output.find(x => x.type === "chunk").code;
const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:sans-serif}main{min-height:1600px}[role=dialog]{position:fixed;top:20%;left:5%;width:80%;padding:16px;background:white;border:2px solid navy}button{padding:14px}</style></head><body><div id="root"></div><script>' + js.replaceAll("</script", "<\\/script") + '</script></body></html>';
const browser = await chromium.launch();
const results = [];
try {
 for(const width of [390,1440]) for(const locale of ["en","sw"]) for(const reducedMotion of ["no-preference","reduce"]) {
  const context = await browser.newContext({viewport:{width,height:900},reducedMotion});
  await context.route("**/*", route => { assert.equal(new URL(route.request().url()).origin,"http://localhost:3004"); return route.fulfill({contentType:"text/html",body:html}); });
  if (!before && width === 390 && locale === "en" && reducedMotion === "no-preference") await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  const errors = []; page.on("pageerror", e => (errors.push(e.message), console.error(e.message)));
  const url = "http://localhost:3004/" + (locale === "sw" ? "sw/" : "") + "shop?category=cleaning";
  await page.goto(url);
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("lang") === "en");
  assert.equal(await page.evaluate(() => innerWidth),width);
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("lang") ?? document.activeElement?.tagName);
  await page.keyboard.press("Shift+Tab");
  if(before) {
   const escaped = await page.evaluate(() => !document.querySelector('[role="dialog"]').contains(document.activeElement));
   assert.equal(escaped,true);
   results.push({width,locale,reducedMotion,shiftTabEscaped:escaped,focused:await focused(),backgroundInert:await page.locator("main").evaluate(el=>Boolean(el.closest("[inert]")))});
   if(width === 390 && locale === "en" && reducedMotion === "no-preference") await page.screenshot({path:resolve(dir,"before.png")});
  } else {
   assert.equal(await focused(),"sw");
   if(width === 390 && locale === "en" && reducedMotion === "no-preference") await page.screenshot({path:resolve(dir,"after.png")});
   for(const expected of ["en","sw","en"]) { await page.keyboard.press("Tab"); assert.equal(await focused(),expected); }
   assert.equal(await page.locator("main").evaluate(el=>Boolean(el.closest("[inert]"))),true);
   await page.locator("#invoker").evaluate(el=>el.focus()); assert.equal(await focused(),"en");
   await dialog.locator("button").evaluateAll(items=>items.forEach(el=>el.disabled=true));
   await page.waitForFunction(()=>document.activeElement?.getAttribute("role")==="dialog");
   for(const key of ["Tab","Shift+Tab"]) { await page.keyboard.press(key); assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute("role")),"dialog"); }
   await dialog.locator("button").evaluateAll(items=>items.forEach(el=>el.disabled=false));
   await page.keyboard.press("Escape"); await dialog.waitFor({state:"detached"}); await page.waitForFunction(()=>document.activeElement?.id === "main");
   assert.equal(await page.evaluate(()=>document.activeElement?.id),"main");
   assert.equal(await page.locator("main").evaluate(el=>Boolean(el.closest("[inert]"))),false);
   assert.equal(await page.locator("#already-inert").evaluate(el=>el.inert),true);
   assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("jojo-usafi.locale.v1"),sessionStorage.getItem("jojo-usafi.locale.applied.v1"),document.body.style.overflow]),[locale,"1",""]);
   await page.reload(); await page.waitForFunction(()=>document.activeElement?.id === "main"); assert.equal(await dialog.count(),0);
   await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();}); await page.reload(); await dialog.waitFor();
   await dialog.locator('button[lang="'+locale+'"]').click(); await dialog.waitFor({state:"detached"});
   assert.equal(await page.evaluate(()=>document.activeElement?.id),"main");
   assert.equal(await page.evaluate(()=>localStorage.getItem("jojo-usafi.locale.v1")),locale);
   await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();}); await page.reload(); await dialog.waitFor();
   const other = locale === "en" ? "sw" : "en";
   await dialog.locator('button[lang="'+other+'"]').click();
   await page.waitForURL("http://localhost:3004/"+(other === "sw"?"sw/":"")+"shop?category=cleaning");
   await page.waitForFunction(()=>document.activeElement?.id === "main");
   assert.equal(await dialog.count(),0);
   assert.deepEqual(await page.evaluate(()=>[localStorage.getItem("jojo-usafi.locale.v1"),sessionStorage.getItem("jojo-usafi.locale.applied.v1")]),[other,"1"]);
   // Remembered preference redirects once, then an explicit shared locale wins.
   await page.evaluate(()=>sessionStorage.clear());
   await page.goto(url);
   await page.waitForURL("http://localhost:3004/"+(other === "sw"?"sw/":"")+"shop?category=cleaning");
   await page.waitForFunction(()=>document.activeElement?.id === "main");
   await page.goto(url); await page.waitForFunction(()=>document.activeElement?.id === "main");
   assert.equal(page.url(),url); assert.equal(await dialog.count(),0);
   // Explicit invoker, scroll and dynamic sibling cleanup.
   await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();});
   await page.goto(url+"&manual=1");
   await page.locator("#invoker").focus();
   await page.evaluate(()=>{scrollTo(0,400);document.body.style.overflow="auto";});
   await page.keyboard.press("Enter"); await dialog.waitFor();
   await page.waitForFunction(()=>document.activeElement?.getAttribute("lang")==="en");
   assert.equal(await page.evaluate(()=>scrollY),400);
   await page.evaluate(()=>{const b=document.createElement("button");b.id="late";b.textContent="Late sibling";document.body.append(b);});
   await page.waitForFunction(()=>document.querySelector("#late").inert);
   await page.keyboard.press("Escape");
   await page.waitForFunction(()=>document.activeElement?.id==="invoker");
   assert.equal(await page.evaluate(()=>scrollY),400);
   assert.equal(await page.evaluate(()=>document.body.style.overflow),"auto");
   assert.equal(await page.locator("#late").evaluate(el=>el.inert),false);
   // Abrupt unmount must release every background branch.
   await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();});
   await page.goto(url); await dialog.waitFor();
   await page.waitForFunction(()=>document.querySelector("main").inert);
   await page.evaluate(()=>window.unmountFixture());
   assert.equal(await page.locator("#root").evaluate(el=>el.inert),false);
   assert.equal(await page.evaluate(()=>document.body.style.overflow),"");
   results.push({width,locale,reducedMotion,invokerScrollAndUnmount:"pass",rememberedPreference:"pass",containment:"pass",inertness:"pass",escape:"pass",choiceAndNavigation:"pass"});
  }
  assert.deepEqual(errors,[]);
  if (!before && width === 390 && locale === "en" && reducedMotion === "no-preference") await context.tracing.stop({path:resolve(dir,"keyboard-trace.zip")});
  await context.close();
 }
 await writeFile(resolve(dir,before?"before.json":"results.json"),JSON.stringify({browser:browser.version(),results},null,2)+"\n");
 console.log((before?"Reproduced ":"Passed ")+results.length+" browser combinations");
} finally { await browser.close(); }
