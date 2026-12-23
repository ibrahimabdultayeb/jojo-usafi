// Local-only Playwright regression. Run against /dev/shop-paging on port 3404.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const url = "http://127.0.0.1:3404/dev/shop-paging";
const dir = fileURLToPath(new URL(".", import.meta.url));
const browser = await chromium.launch();
const scale = 4;
const images = new Map(), records = [], errors = [];
const grid = "[data-shop-grid]:not([inert] *)";
const footer = "section > nav";
const rows = "button[aria-pressed]:visible";
const shot = { style: "nextjs-portal{display:none!important}" };

function geometry() {
  const visible = s => [...document.querySelectorAll(s)].filter(el => el.getBoundingClientRect().width);
  const box = el => el.getBoundingClientRect();
  const x = el => box(el).left + box(el).width / 2;
  const y = el => box(el).top + box(el).height / 2;
  const delta = (...values) => Math.max(...values.map(Math.abs));
  const drawings = visible("button[aria-pressed] svg,section nav a[rel] svg").map(svg => {
    // Transform the drawn path and rect bounds to CSS pixels. Symmetric round strokes.
    const b = svg.getBBox(), button = svg.closest("button,a");
    const point = new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(svg.getScreenCTM());
    return delta(point.x-x(button),point.y-y(button));
  });
  const pills = visible("[data-pill]").map(p => delta(x(p)-x(p.parentElement), y(p)-y(p.parentElement)));
  const buttons = visible("button[aria-pressed]");
  const group = buttons[0].closest("[role=group]");
  const selected = visible('button[aria-pressed=true] [data-pill]')[0];
  const inset = delta(box(selected).top-box(group).top-4,box(group).bottom-box(selected).bottom-4,
    box(buttons[0]).left-box(group).left-4,box(group).right-box(buttons.at(-1)).right-4,
    box(selected).width-44);
  const shelf = document.querySelector("[data-shop-grid]:not([inert] *)");
  const columns = getComputedStyle(shelf).gridTemplateColumns.split(" ").length;
  const active = visible("section > nav a[aria-current]")[0];
  return { width:innerWidth, lang:document.querySelector("main").lang, page:Number(active.textContent),
    drawn: Math.max(...drawings), pills:Math.max(...pills), inset, columns,
    count:shelf.children.length, headings:shelf.querySelectorAll("h2").length,
    last:!!document.querySelector('section > nav [rel=next][aria-disabled]') };
}

// Use the actual painted button edges as the reference. Chromium snaps SVG
// viewports to pixels. The test tint makes unselected edges visible too.
async function numerals(p) {
  const links = await p.locator(footer+" a:not([rel]):visible").evaluateAll(list => list.map(el => ({
    x:el.getBoundingClientRect().x, y:el.getBoundingClientRect().y,
    selected:!!el.ariaCurrent, label:el.textContent,
  })));
  const clip = { x:Math.floor(links[0].x)-3, y:Math.floor(links[0].y)-3,
    width:Math.ceil(links.at(-1).x-links[0].x)+50, height:50 };
  const file = await p.screenshot({ clip, style:shot.style +
    "section > nav a:not([rel]):not([aria-current]) {transition:none!important;background:rgb(204,224,224)!important}" });
  const {data,info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const red = (i,j) => data[(j*info.width+i)*3];
  return links.map(({x,y,selected,label}) => {
    const cx = Math.round((x+22-clip.x)*scale), cy = Math.round((y+22-clip.y)*scale);
    const edge = (dx,dy) => {
      for (let d=24*scale-1;d>=19*scale;d--) {
        if (red(cx+d*dx,cy+d*dy) < (selected ? 140 : 228)) return d;
      }
      throw Error("Missing button edge on "+label+" "+[dx,dy,red(cx+80*dx,cy+80*dy),cx,cy,info.width,info.height]);
    };
    const midX=cx+(edge(1,0)-edge(-1,0))/2, midY=cy+(edge(0,1)-edge(0,-1))/2;
    let left=info.width, top=info.height, right=0, bottom=0;
    for(let j=cy-11*scale;j<cy+11*scale;j++) for(let i=cx-17*scale;i<cx+17*scale;i++) {
      if (selected ? red(i,j)>155 : red(i,j)<125) {
        left=Math.min(left,i); right=Math.max(right,i);
        top=Math.min(top,j); bottom=Math.max(bottom,j);
      }
    }
    assert(right>left && bottom>top,label);
    return {label, x:((left+right)/2-midX)/scale, y:((top+bottom)/2-midY)/scale};
  });
}
async function settled(p) {
  await p.locator('section [aria-busy="false"]').waitFor();
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity)
      .map(a=>a.finished.catch(()=>{})));
  });
}
async function inspect(p,state,save=false) {
  await settled(p);
  await p.locator(footer).scrollIntoViewIfNeeded();
  if(save) images.set("pager-"+state+".png",await p.locator(footer).screenshot({...shot,scale:"css"}));
  const result = {state,...await p.evaluate(geometry), numbers:await numerals(p)};
  records.push(result);
  assert.equal(result.headings,0);
  assert.equal(await p.locator(grid+"> article").count(),result.count);
  assert(result.last || result.count%result.columns===0);
  const worst = Math.max(result.drawn,result.pills,result.inset,...result.numbers.flatMap(n=>[Math.abs(n.x),Math.abs(n.y)]));
  if (worst>.5) errors.push(result);
  console.log(state,result.width,result.lang,result.page,result.columns,result.count,worst);
}
async function visit(width,lang,query,delay=false) {
  const p=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:scale});
  p.setDefaultTimeout(12500);
  p.on("pageerror",e=>errors.push(e.message));
  let release, blocked=0;
  const gate = new Promise(resolve=>{release=resolve;});
  await p.route("**/*",async r=>{
    if (!["127.0.0.1","localhost"].includes(new URL(r.request().url()).hostname)) {
      errors.push("external request");
      return r.abort();
    }
    if (delay && r.request().resourceType()==="font") { blocked++; await gate; }
    return r.continue();
  });
  await p.goto(url+"?lang="+lang+"&"+query,{waitUntil:"domcontentloaded"});
  await p.locator("section [role=combobox]").waitFor();
  await p.waitForFunction(()=>document.cookie.includes("jojo_shop_wide="));
  if(delay) {
    await p.waitForFunction(()=>document.fonts.status==="loading");
    const before = await p.evaluate(geometry);
    assert(blocked>0 && before.pills<=.5 && before.drawn<=.5);
    console.log("Waiting for local font",before.pills,before.drawn);
    release();
    await p.waitForLoadState("load");
  }
  await settled(p);
  return p;
}
async function numbers() {
  const p=await visit(820,"en","fixture=pages&per=12&page=99",true);
  await inspect(p,"late-font",true);
  await p.locator(footer+' [rel=next]').click();
  await p.waitForURL(/page=100/);
  await inspect(p,"three-digits",true);
  for(const width of [1180,1440,430,390,360,320]) {
    await p.setViewportSize({width,height:820});
    await inspect(p,"resize");
  }
  await p.locator("main header a").click();
  await p.locator("main[lang=sw]").waitFor();
  await p.waitForFunction(()=>document.querySelector("section > nav a text").getAttribute("x")!=="22");
  await inspect(p,"language",true);
  await p.close();
  for (const [lang,width] of [["en",390],["sw",360]]) {
    const p=await visit(width,lang,"");
    await inspect(p,lang+"-first",true);
    await p.locator(footer+' [rel=next]').click();
    await p.waitForURL(/page=2/);
    await inspect(p,lang+"-second",true);
    await p.close();
  }
}
async function completeRows() {
  const p=await visit(1180,"sw","fixture=long&per=24&page=6");
  const first = () => p.locator(grid+" > article").first().getAttribute("data-family");
  async function contains(id,n) {
    await p.waitForFunction(n=>document.querySelectorAll("[data-shop-grid]:not([inert] *) > article").length===n,n);
    assert.equal(await p.locator(grid+' > [data-family="'+id+'"]').count(),1);
  }
  const id=await first();
  await p.locator(rows).last().click();
  await contains(id,25);
  await inspect(p,"five",true);
  await p.locator("section > [role=group]").scrollIntoViewIfNeeded();
  images.set("five-columns.jpg",await p.screenshot({...shot,type:"jpeg",quality:90,scale:"css"}));
  for(const n of [10,50,25]) {
    const id=await first();
    await p.getByRole("combobox").click();
    const options=p.getByRole("option");
    const sizes=[10,25,50];
    assert.deepEqual(await options.allInnerTexts(),sizes.map(n=>n+" kwa ukurasa"));
    await options.nth(sizes.indexOf(n)).click();
    await contains(id,n);
    await inspect(p,"per-"+n);
  }
  await p.setViewportSize({width:820,height:820});
  await p.locator(grid+" > article").first().waitFor();
  await inspect(p,"tablet");
  await p.setViewportSize({width:1180,height:820});
  await p.locator(grid+" > article").first().waitFor();
  await inspect(p,"wide");
  await p.locator(footer+" a:not([rel]):visible").last().click();
  await p.waitForURL(/page=9/);
  await inspect(p,"final");
  assert.equal(await p.locator(grid+" > article").count(),1);
  await p.close();
}
try {
  await numbers();
  await completeRows();
  await writeFile(dir+"centres.json",JSON.stringify(records,null,2)+"\n");
  assert.deepEqual(errors,[]);
  for(const [file,data] of images) await writeFile(dir+file,data);
  console.log("OK",records.length);
} finally {await browser.close();}
