import {chromium} from "playwright";
import fs from "node:fs";
const phase=process.argv[2]??"before",b=await chromium.launch();
try {for(const locale of ["en","sw"]){
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:"block"});
await c.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
await c.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
const p=await c.newPage(),cdp=await c.newCDPSession(p);
await cdp.send("Network.enable");await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval",{interval:1000});await cdp.send("Profiler.start");
await b.startTracing(p,{path:"docs/qa/UI-19/"+phase+"-"+locale+"-trace.json",categories:["devtools.timeline","v8","disabled-by-default-devtools.timeline"]}); await p.goto("http://localhost:3015"+(locale==="sw"?"/sw/shop":"/shop"),{waitUntil:"load"});await p.waitForTimeout(1500);
const {profile}=await cdp.send("Profiler.stop"); await b.stopTracing();
fs.writeFileSync("docs/qa/UI-19/"+phase+"-"+locale+".cpuprofile",JSON.stringify(profile));
const costs=new Map();profile.samples.forEach((id,i)=>costs.set(id,(costs.get(id)||0)+profile.timeDeltas[i]/1000));
const rows=profile.nodes.map(n=>({...n.callFrame,ms:costs.get(n.id)||0})).sort((a,b)=>b.ms-a.ms);
fs.writeFileSync("docs/qa/UI-19/"+phase+"-"+locale+"-cpu.json",JSON.stringify(rows,null,2));console.log(locale,rows.slice(0,12));await c.close();
}}finally{await b.close();}
