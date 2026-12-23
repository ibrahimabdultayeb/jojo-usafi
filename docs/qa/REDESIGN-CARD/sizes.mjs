// Exercise every real pack via the two chip buttons or actual Glide Select options.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {origin,localOnly} from "./loopback.mjs";

const b=await chromium.launch();
try {
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:"reduce",serviceWorkers:"block"});
  await localOnly(p, chromium);
  await p.goto(origin+"/dev/family-card",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>document.querySelectorAll("[data-grid] [data-open] > button[aria-busy=false]").length===144);
  await p.evaluate(()=>document.fonts.ready);
  for(const density of ["regular","list","compact"]) {
    if(density==="compact") await p.setViewportSize({width:360,height:800});
    const total=await p.locator("[data-grid="+density+"]").evaluate(async grid=>{
      grid.style.gap="10px";
      const skus=new Set();
      const box=el=>el.getBoundingClientRect();
      const click=async el=>{el.click();await new Promise(resolve=>setTimeout(resolve,0));};
      for(const card of grid.children) {
        const h=box(card).height;
        const select=card.querySelector("[role=combobox]");
        const chips=[...card.querySelectorAll("[aria-pressed]")].filter(el=>el.offsetWidth);
        function check(label) {
          const sku=card.dataset.sku;
          skus.add(sku);
          if(h!==box(card).height) throw Error(sku+" resized");
          const pack=card.querySelector("a[aria-label]").ariaLabel;
          if(label && (!pack.endsWith(label.innerText)||label.scrollWidth>label.clientWidth+1)) throw Error(sku+" "+pack+" "+label.innerText);
          const amount=card.querySelector("[data-size=regular]");
          if(box(amount).right>box(card).right+.5) throw Error(sku+" price");
          const disabled=card.querySelector("[data-open] > button").disabled;
          if(disabled!==(card.querySelector("[data-note]").dataset.note==="out")) throw Error(sku+" stock");
        }
        if (chips.length) {
          for(const button of chips) { await click(button); check(button.firstChild); }
        } else if(select?.offsetWidth) {
          let n=1;
          for(let i=0;i<n;i++) {
            await click(select);
            const options=document.getElementById(select.getAttribute("aria-controls")).querySelectorAll("[role=option]");
            n=options.length;
            await click(options[i]);
            check(select.querySelector(".glide-select__label"));
          }
        } else check();
      }
      return skus.size;
    });
    assert.equal(total,95);
    console.log("PASS",density,total);
  }
} finally {await b.close()}
