import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
import {fileURLToPath} from "node:url";
const dir=fileURLToPath(new URL(".",import.meta.url));
const origin="http://127.0.0.3:3001";
const [phase,mode]=process.argv.slice(2);
assert(["before","after"].includes(phase));
const desktop=mode==="desktop";
const paired=desktop && process.argv[4]==="paired";
const b=await chromium.launch(paired?{args:["--disable-gpu","--disable-partial-raster","--disable-threaded-animation","--disable-threaded-scrolling","--run-all-compositor-stages-before-draw"]}:{});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const phone=[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[844,390]];
const tablet=[[768,1024],[820,1180]];
const desktopSizes=[[1280,800],[1440,900],[1920,1080]];
const output=[];
const store=(name,row)=>{output.push({name,...row});};
async function capture(p,name){
 if(paired){
   // Force a complete paint after full-page blur layers and cached images settle.
   await p.evaluate(async()=>{
     await Promise.all([...document.images].filter(i=>i.complete).map(i=>i.decode().catch(()=>{})));
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   });
   await wait(500);
   name="paired-"+name;
 }
 const png=await p.screenshot({scale:"css",type:"png",timeout:30000});
 if(desktop){
   const file="mobnav-"+name+".log";
   if(phase==="before"){
     fs.writeFileSync(file,png);
     if(paired){
       const original=await sharp(fs.readFileSync("mobnav-"+name.replace("paired-","")+".log")).removeAlpha().raw().toBuffer();
       const repeat=await sharp(png).removeAlpha().raw().toBuffer();
       let n=0;
       for(let i=0;i<repeat.length;i+=3)if(original[i]!==repeat[i]||original[i+1]!==repeat[i+1]||original[i+2]!==repeat[i+2])n++;
       console.log("baseline repeat",name,n);
     }
   }
   else{
     const [a,c]=await Promise.all([fs.readFileSync(file),png].map(bytes=>sharp(bytes).removeAlpha().raw().toBuffer()));
     assert.equal(a.length,c.length);
     let diff=0;
     for(let i=0;i<a.length;i+=3)if(a[i]!==c[i]||a[i+1]!==c[i+1]||a[i+2]!==c[i+2])diff++;
     console.log("pixels",name,diff);
     if(diff){
       process.exitCode=1;
       const bounds=await sharp(png).metadata();
       const points=[];
       for(let i=0;i<a.length;i+=3)if(a[i]!==c[i]||a[i+1]!==c[i+1]||a[i+2]!==c[i+2])
         points.push([i/3%bounds.width,Math.floor(i/3/bounds.width),...a.slice(i,i+3),...c.slice(i,i+3)]);
       console.log("bounds",name,points[0],points.at(-1),"max channel change",Math.max(...points.slice(0,10000).map(v=>Math.max(...[2,3,4].map(i=>Math.abs(v[i]-v[i+3]))))));
     }
   }
 }
 for(const quality of [76,62,46,33,22]){
   const data=await sharp(png).jpeg({quality}).toBuffer();
   if(data.length<150000){fs.writeFileSync(dir+phase+"-"+name+".jpg",data);return}
 }
 throw Error(name);
}
async function run(sizes,lang,reduced,dpr){
 const [width,height]=sizes[0];
 const p=await b.newPage({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:dpr,reducedMotion:reduced?"reduce":"no-preference"});
 p.setDefaultTimeout(9000);
 const l=s=>p.locator(s);
 const press=async s=>desktop?l(s).click():l(s).tap();
 const pause=()=>wait(reduced?220:1580);
 try{
 await p.route("**/*",r=>[origin,"http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify(["EP01-A02","EP05-A03","EP09-A07"].map((sku,i)=>({sku,quantity:[10,2,1][i]})))));
 await p.goto(origin+(lang==="sw"?"/sw":"/"));
 await l("#language-chooser-title").waitFor();
 await p.evaluate(()=>document.fonts.ready);
 await wait(1100);
 if(desktop){
   await p.addStyleTag({content:"*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}"});
   await p.evaluate(()=>document.querySelectorAll("video").forEach(v=>v.pause()));
 }
 const resize=async(w,h)=>{await p.setViewportSize({width:w,height:h});await wait(90)};
 const group=async state=>{
   for(const [w,h0] of sizes)for(const h of desktop?[h0]:[h0,h0-110]){
     const name=(desktop?"desktop":lang+"-"+(reduced?"reduce":"motion"))+"-"+w+"x"+h+"-"+state;
     await resize(w,state==="search"&&!desktop?Math.round(h*.55):h);
     if(state==="search"&&!await l("header input").evaluate(e=>e===document.activeElement))await l("header input").focus();
     await p.evaluate(()=>{window.scrollTo(0,0);document.querySelectorAll("dialog nav, .slide-over-panel,.cart-drawer-items,[role=dialog],.search-categories .animated-list").forEach(e=>e.scrollTop=0)});
     await wait(90);
     if(!desktop)store(name,await p.evaluate(measure,state));
     if(desktop||!reduced)await capture(p,name);
   }
   console.log(phase,width,lang,reduced,state);
   await resize(width,height);
 };
 await group("picker");
 await press('[aria-labelledby="language-chooser-title"] button[lang="'+lang+'"]');
 await l("#language-chooser-title").waitFor({state:"hidden"});
 await l(".cart-count-feedback").first().waitFor();
 await wait(850);
 await group("header");
 await press('[data-qa-anchor="menu"]');
 await l(".drawer-close").waitFor();await pause();
 await group("menu");
 await press(".drawer-close");await l("dialog[open]").waitFor({state:"hidden"});
 await press('[data-qa-anchor="cart"]');
 await l(".cart-drawer-items").waitFor();await pause();
 await group("cart");
 await press(".drawer-close");await l("dialog[open]").waitFor({state:"hidden"});
 await press(width<768?'[data-qa-anchor="search-toggle"]':'header input');
 await l(".search-categories a").first().waitFor();await pause();
 await group("search");
 }finally{await p.close()}
}
function measure(state){
 const el=s=>document.querySelector(s);
 const rect=e=>e?.getBoundingClientRect();
 const round=Math.round;
 const area=s=>{
   const e=el(s);
   if(!e)return null;
   const r=rect(e);
   return [r.x,r.y,r.width,r.height,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight,parseFloat(getComputedStyle(e).fontSize)].map(round);
 };
 const info={vw:innerWidth,vh:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth};
 const min=s=>Math.min(...Array.from(document.querySelectorAll(s)).map(rect).filter(r=>r.width&&r.height).map(r=>Math.floor(Math.min(r.width,r.height))));
 const dock='[data-qa="mobile-dock"]', support='[data-qa="support-button"]';
 if(state==="header")return {...info,bar:area(".showroom-utility"),msg:area(".showroom-utility p"),group:area(".showroom-utility .hidden"),header:area("header"),logo:area("header .showroom-logo"),menu:area('[data-qa-anchor="menu"]'),button:min("header a,header button"),language:area("header [lang=en]"),cart:area(".cart-count-feedback"),dock:area(dock),dockText:area(dock+" .truncate"),support:area(support)};
 if(state==="picker")return {...info,panel:area("[role=dialog]"),body:area("[role=dialog] p:last-child"),buttons:min("[role=dialog] button")};
 if(state==="menu")return {...info,panel:area(".slide-over-panel"),nav:area("dialog nav"),grid:area("dialog .animated-list"),lang:area("dialog [role=group]"),close:area(".drawer-close"),buttons:min("dialog nav a,dialog nav button,.drawer-close"),foot:area(".slide-over-panel>div:last-child p"),clipped:Array.from(document.querySelectorAll("dialog nav a")).filter(e=>e.scrollWidth>e.clientWidth+1).length};
 if(state==="cart")return {...info,panel:area(".slide-over-panel"),list:area(".cart-drawer-items"),item:area(".cart-drawer-items li"),pack:area(".cart-drawer-items .text-xs"),quantity:min(".cart-drawer-items button"),close:area(".drawer-close"),total:area(".cart-drawer-items+div"),cta:area("dialog a[href$='/checkout']")};
 const a=el(".search-categories .animated-list");
 const test=area(".search-categories .animated-list");
 a.scrollTop=9999;
 const moved=a.scrollTop;
 a.scrollTop=0;
 return {...info,input:area("header input"),focus:el("header input")===document.activeElement,list:test,scroll:moved,dropdown:area(".search-categories"),button:min(".search-categories a"),dock:area(dock),support:area(support)};
}
try{
 if(desktop)for(const size of desktopSizes)await run([size],"en",true,1);
 else{
   for(const reduced of [false,true])for(const lang of ["en","sw"]){
     await Promise.all([run(phone,lang,reduced,3),run(tablet,lang,reduced,2)]);
   }
 }
}finally{if(!desktop)fs.writeFileSync(dir+phase+".json",JSON.stringify(output,null,1)+"\n");await b.close()}
