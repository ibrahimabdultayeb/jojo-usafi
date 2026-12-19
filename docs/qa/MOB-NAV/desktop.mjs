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
const b=await chromium.launch();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const phone=[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[844,390]];
const tablet=[[768,1024],[820,1180]];
const desktopSizes=[[1280,800],[1440,900],[1920,1080]];
const output=[];
const store=(name,row)=>{output.push({name,...row});};
async function capture(p,name){
 const png=await p.screenshot({scale:"css",type:"png"});
 if(desktop){
   const file="mobnav-"+name+".log";
   if(phase==="before")fs.writeFileSync(file,png);
   else{
     const [a,c]=await Promise.all([fs.readFileSync(file),png].map(bytes=>sharp(bytes).removeAlpha().raw().toBuffer()));
     assert.equal(a.length,c.length);
     let diff=0;
     for(let i=0;i<a.length;i+=3)if(a[i]!==c[i]||a[i+1]!==c[i+1]||a[i+2]!==c[i+2])diff++;
     console.log("pixels",name,diff);
     if(diff)process.exitCode=1;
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
try{
 if(desktop)for(const size of desktopSizes)await run([size],"en",true,1);
 else{
   for(const reduced of [false,true])for(const lang of ["en","sw"]){
     await Promise.all([run(phone,lang,reduced,3),run(tablet,lang,reduced,2)]);
   }
 }
}finally{if(!desktop)fs.writeFileSync(dir+phase+".json",JSON.stringify(output,null,1)+"\n");await b.close()}
