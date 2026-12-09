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
if(!(await fs.readdir(".next/static/chunks")).some(f=>f.startsWith("4bd1b696-")))throw new Error("Pinned React chunk absent; update diagnostic before use");
const result={label,mode,revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),at:new Date().toISOString(),runs:[],serverStopped:false};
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
 for(let run=1;run<=Number(runs);run++)for(const motion of ["no-preference"]){
  const batch={run,motion,cases:[]};result.runs.push(batch);
  for(const locale of ["en"])for(const width of [390,430]){
   const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:motion,bypassCSP:mode==="dev"});
   await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
   await context.addInitScript(()=>document.addEventListener("focusin",e=>{window.__ap03Focus={tag:e.target.tagName,id:e.target.id,stack:new Error().stack};},true));
   const page=await context.newPage();let errors=[],consoleErrors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("console",m=>{if(m.type()==="error")consoleErrors.push(m.text());});
   await page.route("**/*",async route=>{
    if(!["GET","HEAD"].includes(route.request().method()))return route.abort();
    if(!route.request().url().includes("/_next/static/chunks/4bd1b696-"))return route.continue();
    const response=await route.fetch();let body=await response.text();
    const marker="function rD(e){var n=Error(i(418";
    if(!body.includes(marker))throw new Error("React instrumentation marker missing");
    body=body.replace(marker,'function rD(e){try{let chain=[];for(let f=e;f;f=f.return){chain.push({tag:f.tag,type:typeof f.type==="string"?f.type:f.type?.name,props:typeof f.pendingProps==="string"?f.pendingProps:{className:f.pendingProps?.className,children:typeof f.pendingProps?.children==="string"?f.pendingProps.children:undefined}})}console.error("AP03_MISMATCH "+JSON.stringify({stack:new Error().stack,history:window.__ap03History,focus:window.__ap03Focus,chain,next:rN?.outerHTML||rN?.textContent,parent:rN?.parentElement?.outerHTML?.slice(0,6000)}))}catch{}var n=Error(i(418');
    body=body.replace("case 5:return null===e&&rL&&(", 'case 5:return null===e&&rL&&(window.__ap03History??=[],window.__ap03History.push({type:n.type,next:rN?.nodeName,text:rN?.nodeType===8?rN.data:rN?.id,parent:rN?.parentElement?.tagName}),window.__ap03History=window.__ap03History.slice(-40)),null===e&&rL&&(');
    body=body.replace('function ow(e,n,t,r){n.child=null===e?lS(n,null,t,r):lw(n,e.child,t,r)}',()=>'function ow(e,n,t,r){try{n.child=null===e?lS(n,null,t,r):lw(n,e.child,t,r)}catch(x){if(n.type==="main"){console.error("AP03_SUSPEND "+JSON.stringify({type:n.type,childType:String(t?.$typeof),payloadStatus:t?._payload?.status,error:String(x),next:rN?.nodeName,parent:rN?.parentElement?.tagName}))}throw x}}');
    await route.fulfill({response,body});
   });
   const prefix=locale==="sw"?"/sw":"";
   await page.goto(base+prefix+"/shop");
   for(const params of ["category=housekeeping","category=laundry-care","category=personal-care","category=vehicle-care","category=washroom-and-surface-care","need=kitchen","brand=multix"]){
    errors=[];consoleErrors=[];
    const response=await page.goto(base+prefix+"/shop?"+params);
    await page.waitForFunction(()=>document.querySelectorAll(".filter-tabs-scroll").length===1);
    const box=await page.locator(".filter-tabs-scroll").first().evaluate(strip=>{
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
} catch(e){result.failure=String(e);process.exitCode=1;}
finally {await browser?.close();server.kill();await stopped;result.serverStopped=true;await save();}
const cases=result.runs.flatMap(r=>r.cases);
result.summary={visits:cases.length,hydration:cases.filter(c=>[...c.errors,...c.consoleErrors].some(e=>/#418|hydration|hydrated/i.test(e))).length,pageErrors:cases.filter(c=>c.errors.length).length};
await save();
if(result.summary.hydration||result.summary.pageErrors)process.exitCode=1;