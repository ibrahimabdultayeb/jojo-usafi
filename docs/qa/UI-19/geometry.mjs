import {chromium} from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const b=await chromium.launch(),rows=[];
try {for(const width of [390,430,768,1024,1440,1920,3440])for(const locale of ["en","sw"]){
const c=await b.newContext({viewport:{width,height:844},reducedMotion:"reduce"});
await c.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
await c.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
const p=await c.newPage();await p.goto("http://localhost:3015"+(locale==="sw"?"/sw/shop":"/shop"));
const last=p.locator("article button.instant-action").last();await last.waitFor();await p.waitForFunction(()=>[...document.querySelectorAll("article button.instant-action")].every(b=>!b.disabled));
await last.focus();await p.keyboard.press("Space");
await p.waitForFunction(()=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")||"[]").length===1);
const geometry=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,quantity:JSON.parse(localStorage.getItem("jojo-usafi.cart.v1"))[0].quantity}));
assert.equal(geometry.overflow,false);assert.equal(geometry.quantity,1);
rows.push({width,locale,offscreenKeyboardAdd:true,...geometry});
if(width===390&&locale==="en")await p.screenshot({path:"docs/qa/UI-19/offscreen-control.jpg",type:"jpeg",quality:65});
await c.close();
}}finally{await b.close();fs.writeFileSync("docs/qa/UI-19/geometry.json",JSON.stringify(rows,null,2));}
console.log(rows.length+" geometry/keyboard checks passed");
