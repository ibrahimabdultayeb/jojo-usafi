import { chromium } from "playwright";
import fs from "node:fs";
const expected=["hero","brands","needs","shelf","surfex","why","proof","ordering","closing"];
const results=[];
const browser=await chromium.launch();
try{
for(const locale of ["en","sw"]) for(const width of [390,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
 const page=await context.newPage();
 await page.addInitScript(locale=>localStorage.setItem("jojo-usafi.locale.v1",locale),locale);
 const response=await page.goto("http://localhost:3001"+(locale==="sw"?"/sw":"/"),{waitUntil:"networkidle",timeout:60000});
 if(response.status()!==200)throw new Error("Homepage status "+response.status());
 await page.locator(".showroom-shelf").waitFor();
 const sections=await page.locator("section").evaluateAll(nodes=>nodes.flatMap(node=>[...node.classList].filter(c=>/^showroom-(hero|brands|needs|shelf|surfex|why|proof|ordering|closing)$/.test(c)).map(c=>c.slice(9))));
 if(JSON.stringify(sections)!==JSON.stringify(expected))throw new Error("Unexpected sections "+JSON.stringify(sections));
 if(await page.locator(".showroom-promo").count())throw new Error("Unexpected live promo");
 const shelfLinks=await page.locator("#featured-products .showroom-shelf-product").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("href")));
 if(shelfLinks.length!==6)throw new Error("Expected six curated products");
 await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,80));}scrollTo(0,0);await document.fonts.ready;});
 await page.screenshot({path:"docs/qa/UI-03/"+locale+"-"+width+".jpg",type:"jpeg",quality:72,fullPage:true});
 results.push({locale,width,status:response.status(),sections,promo:false,shelfLinks,evidence:"unauthenticated public runtime; live settings; no mutations"});
 await context.close();
 console.log("Verified "+locale+" at "+width);
}
fs.writeFileSync("docs/qa/UI-03/runtime-results.json",JSON.stringify(results,null,2));
}finally{await browser.close();}
