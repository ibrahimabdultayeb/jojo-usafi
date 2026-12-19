// Isolated rendering because the Docker shop has no configured WhatsApp contact.
// Never navigate the support link or change store settings.
import ts from "typescript";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {chromium} from "playwright";
import fs from "node:fs";
import {fileURLToPath} from "node:url";
const phase=process.argv[2],origin="http://127.0.0.3:3001";
const dir=fileURLToPath(new URL(".",import.meta.url));
function component(path,deps={}){
 const code=ts.transpileModule(fs.readFileSync("src/components/"+path+".tsx","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};
 new Function("require","React","exports",code)(k=>deps[k],React,exports);
 return exports;
}
function button(count){
 const {SupportButton}=component("layout/SupportButton",{
  "@/components/ui/WhatsAppIcon":component("ui/WhatsAppIcon"),
  "@/lib/cart":{useCart:()=>({count,hydrated:true})},
  "@/lib/ContactContext":{useWhatsAppLink:()=>"#qa-only"},
  "@/lib/i18n/client":{useLocale:()=>({t:{support:{ariaLabel:"QA support"}}})},
  "@/lib/site":{site:{name:"QA only"}}
 });
 return renderToStaticMarkup(React.createElement(SupportButton));
}
const browser=await chromium.launch();
try{
 for(const lang of ["en","sw"]){
 const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width:390,height:844},reducedMotion:"reduce"});
 await p.addInitScript(lang=>{
  localStorage.setItem("jojo-usafi.locale.v1",lang);
  localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A02",quantity:13}]));
 },lang);
 await p.route("**/*",r=>[origin,"http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
 await p.goto(origin+(lang==="en"?"/":"/sw"));
 await p.locator("[data-qa=mobile-dock]").waitFor();
 await p.waitForTimeout(600);
 const messages=fs.readFileSync("src/lib/i18n/dictionaries/"+lang+".ts","utf8").split("announcements: [")[1].split("]")[0].match(/"[^"]+"/g).map(s=>JSON.parse(s));
 for(const count of [13,0]){
 await p.evaluate(({html,count})=>{
  document.querySelector("[data-qa=support-button]")?.remove();
  if(!count)document.querySelector("[data-qa=mobile-dock]").remove();
  document.body.insertAdjacentHTML("beforeend",html);
 },{html:button(count),count});
 for(const [width,base] of [[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[844,390],[768,1024],[820,1180]])for(const height of [base,base-110]){
 await p.setViewportSize({width,height});
 await p.waitForTimeout(50);
 const result=await p.evaluate(messages=>{
  const el=s=>document.querySelector(s),box=e=>e.getBoundingClientRect();
  const a=el("[data-qa=support-button]"),dock=el("[data-qa=mobile-dock] button");
  const msg=el(".showroom-utility p"),bar=el(".showroom-utility"),row=el(".showroom-utility .hidden");
  row.innerHTML=messages.map(m=>"<span>"+m+"</span>").join("");
  const cut=messages.map(m=>{msg.textContent=m;return [row,msg].some(e=>e.offsetHeight>bar.offsetHeight||e.scrollWidth>bar.offsetWidth)});
  const r=box(a),d=dock&&box(dock);
  const hit=d&&r.left<d.right&&r.top<d.bottom&&r.bottom>d.top;
  const fixed=getComputedStyle(a).position==="fixed";
  return {cut:cut.some(Boolean),hit:Boolean(hit),small:r.width<44||r.height<44,
    clipped:r.left<0||r.right>innerWidth||fixed&&(r.top<0||r.bottom>innerHeight),
    truncated:!!dock&&Array.from(dock.querySelectorAll("span")).some(e=>e.scrollWidth>e.clientWidth+1),
    aboveDock:!!d&&r.bottom<d.top};
 },messages);
 console.log(lang,width,height,count,JSON.stringify(result));
 if(count&&height===base)await p.screenshot({path:dir+phase+"-fixture-"+lang+"-"+width+".jpg",type:"jpeg",scale:"css",quality:48});
 }
 }
 await p.close();
 }
}finally{await browser.close()}
