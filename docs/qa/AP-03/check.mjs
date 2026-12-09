// Read-only UI-09 tabs matrix, preserving route order and readiness checks.
// Usage: node docs/qa/AP-03/check.mjs <label> <start|dev> <repeats>
// Refuses browser mutations; no screenshots or authenticated sessions.
import fs from "node:fs/promises";
import net from "node:net";
import {spawn, execFileSync} from "node:child_process";
import {chromium} from "playwright";
const [label="current",mode="start",runs="5"]=process.argv.slice(2);
const port=await new Promise(r=>{const s=net.createServer();s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>r(p));});});
const base="http://localhost:"+port;
const result={label,mode,base,sourceRevision:process.env.AP03_SOURCE_REV,revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),at:new Date().toISOString(),runs:[],serverStopped:false};
const output="docs/qa/AP-03/"+label+".json";
const server=spawn(process.execPath,[process.cwd()+"/node_modules/next/dist/bin/next",mode,"-p",String(port)],{windowsHide:true,stdio:"ignore",cwd:process.env.AP03_APP_DIR||process.cwd()});
const stopped=new Promise(r=>server.once("exit",r));
let browser;
const save=()=>fs.writeFile(output,JSON.stringify(result)+"\n");
try {
 let ready=false;
 for(let i=0;i<180;i++){try{if((await fetch(base+"/robots.txt")).ok){ready=true;break;}}catch{} await new Promise(r=>setTimeout(r,500));}
 if(!ready)throw new Error("server readiness failed");
 browser=await chromium.launch();
 for(let run=1;run<=Number(runs);run++)for(const motion of ["no-preference","reduce"]){
  const batch={run,motion,cases:[]};result.runs.push(batch);
  for(const locale of ["en","sw"])for(const width of [390,430]){
   const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:motion,bypassCSP:mode==="dev"});
   await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
   const page=await context.newPage();let errors=[],consoleErrors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("console",m=>{if(m.type()==="error")consoleErrors.push(m.text());});
   await page.route("**/*",route=>["GET","HEAD"].includes(route.request().method())?route.continue():route.abort());
   const prefix=locale==="sw"?"/sw":"";
   await page.goto(base+prefix+"/shop");
   for(const params of ["category=housekeeping","category=laundry-care","category=personal-care","category=vehicle-care","category=washroom-and-surface-care","need=kitchen","brand=multix"]){
    errors=[];consoleErrors=[];
    const response=await page.goto(base+prefix+"/shop?"+params);
    await page.waitForFunction(()=>document.querySelectorAll(".filter-tabs-scroll").length===1);
    const box=await page.locator(".filter-tabs-scroll").evaluate(strip=>{
     const active=strip.querySelector("[aria-checked=true]");const a=active.getBoundingClientRect(),s=strip.getBoundingClientRect();
     return {text:active.textContent,left:a.left,right:a.right,stripLeft:s.left,stripRight:s.right,scrollLeft:strip.scrollLeft,pageY:scrollY};
    });
    await page.waitForLoadState("networkidle");
    batch.cases.push({locale,width,params,status:response.status(),...box,errors:[...errors],consoleErrors:[...consoleErrors]});
    await save();
   }
   await context.close();
  }
  console.log(label,run,motion,"errors",batch.cases.filter(c=>c.errors.length).length);
 }
 if(process.env.AP03_ROUTES==="1"){
  result.routeChecks=[];
  for(const prefix of ["","/sw"]){
   const response=await fetch(base+prefix+"/product/ap03-definitely-missing-product");
   if(response.status!==404)throw new Error("Missing product did not return 404: "+prefix+" "+response.status);
   result.routeChecks.push({path:prefix+"/product/ap03-definitely-missing-product",status:response.status});
  }
  const manifest=JSON.parse(await fs.readFile(".next/prerender-manifest.json","utf8"));
  const product=Object.keys(manifest.routes).find(p=>p.startsWith("/product/"));
  if(!product)throw new Error("No real product route available for loading check");
  const {checkLoading}=await import("./check-loading.mjs");
  await checkLoading(base,product.split("/").at(-1));
  result.routeChecks.push({loading:"PASS: EN/SW cold product navigation and eight initial localized browse loaders"});
 }
} catch(e){result.failure=String(e);process.exitCode=1;}
finally {
 await browser?.close();
 if(server.exitCode===null){
  if(process.platform==="win32") { try{execFileSync("taskkill",["/PID",String(server.pid),"/T","/F"],{stdio:"ignore"});}catch{server.kill();} }
  else server.kill();
 }
 await stopped;result.serverStopped=true;await save();
}
const cases=result.runs.flatMap(r=>r.cases);
result.summary={visits:cases.length,hydration:cases.filter(c=>[...c.errors,...c.consoleErrors].some(e=>/#418|hydration|hydrated/i.test(e))).length,pageErrors:cases.filter(c=>c.errors.length).length};
await save();
if(result.summary.hydration||result.summary.pageErrors||cases.length!==Number(runs)*56||cases.some(c=>c.status!==200))process.exitCode=1;