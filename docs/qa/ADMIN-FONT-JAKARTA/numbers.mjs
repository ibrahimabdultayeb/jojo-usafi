import { chromium } from "playwright";
import assert from "node:assert/strict";
import { open,signIn,size,views,save } from "./views.mjs";

const browser=await chromium.launch();
try {
  const ctx=await signIn(browser,"owner"), page=await ctx.newPage();
  await page.emulateMedia({reducedMotion:"reduce"});
  const results=[];
  for(const lang of ["en","sw"]) for(const width of [390,430,768,1024,1440,1920,2560,3440]) {
    await page.setViewportSize(size(width));
    await open(page,lang,views.customer);
    const data=await page.evaluate(()=>{
      const specs=[400,500,600].map(weight=>{
        const el=document.createElement("span");
        Object.assign(el.style,{position:"absolute",fontSize:"24px",fontWeight:weight,whiteSpace:"pre"});
        document.body.append(el);
        const widths=Array.from("0123456789",digit=>{
          el.textContent=digit;
          return el.getBoundingClientRect().width;
        });
        el.remove();
        return {weight,widths};
      });
      const values=document.querySelectorAll("main .admin-card p.tabular-nums");
      const el=values[1], style=getComputedStyle(el);
      const range=document.createRange();
      range.selectNodeContents(el);
      const lines=range.getClientRects().length;
      const test=el.cloneNode(true);
      Object.assign(test.style,{position:"absolute",whiteSpace:"pre",width:"max-content"});
      el.after(test);
      const amountWidth=test.getBoundingClientRect().width;
      test.remove();
      const button=getComputedStyle(document.querySelector("main a[href^='tel:']"));
      return {specs,amountWidth,available:el.getBoundingClientRect().width,lines,
        amountWeight:style.fontWeight,amountSpacing:style.letterSpacing,
        titleWeight:getComputedStyle(document.querySelector("main h1")).fontWeight,buttonWeight:button.fontWeight};
    });
    console.log(lang,width,data.amountWidth,data.available,data.lines,data.amountWeight,data.buttonWeight);
    results.push({lang,width,...data});
  }
  await save("numbers.json",results);
  assert(results.every(r=>r.lines===1 && r.amountWeight==="600" && r.titleWeight==="600" && r.buttonWeight==="500"));
  assert(results.every(r=>r.specs.every(s=>new Set(s.widths).size===1)));
} finally { await browser.close(); }
