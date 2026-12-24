// Run with the isolated local paging sample on 3404. --before records a baseline.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const before = process.argv.includes("--before");
const phase = before ? "before" : "after";
const dir = fileURLToPath(new URL(".", import.meta.url));
const browser = await chromium.launch();
const records = [], images = new Map(), failures = [];
const widthList = [320, 360, 390, 430, 820, 1180, 1440];

function measure() {
  const rect = el => el.getBoundingClientRect();
  const cx = el => rect(el).left + rect(el).width / 2;
  const cy = el => rect(el).top + rect(el).height / 2;
  const spread = list => Math.max(...list) - Math.min(...list);
  const visible = (selector, root = document) =>
    [...root.querySelectorAll(selector)].filter(el => rect(el).width && rect(el).height);
  const error = (...ns) => +Math.max(...ns.map(Math.abs)).toFixed(3);
  const grid = document.querySelector("[data-shop-grid]");
  const select = document.querySelector("[role=combobox]");
  const bar = select.closest("[role=group]");
  const range = bar.querySelector("[role=status] > [aria-hidden] > span");
  const icons = visible("button[aria-pressed]",bar);
  const mini = visible("nav",bar)[0];
  const items = [range,select,...icons,...(mini ? [mini,...visible("a",mini)] : [])];
  const pager = document.querySelector("section > nav");
  const links = visible("a",pager);
  const label = select.querySelector(".glide-select__label");
  const footerRange = pager.querySelector(":scope > span");
  const pill = icons.find(b => b.getAttribute("aria-pressed") === "true").querySelector("[data-pill]");
  const everyIcon = icons.map(button => {
    const svg = button.querySelector("svg");
    const box = svg.getBBox();
    const drawn = new DOMPoint(box.x+box.width/2,box.y+box.height/2).matrixTransform(svg.getScreenCTM());
    return { error: error(drawn.x-cx(button),drawn.y-cy(button)),
      size: [box.width,box.height,getComputedStyle(svg).strokeWidth].join("/") };
  });
  const name = [...range.children].map(el=>el.innerText).join(" ");
  return {
    range:name, trigger:label.innerText, barHeight:rect(bar).height, topPager:!!mini,
    centres:error(spread(items.map(cy))), edges:error(rect(range).left-rect(grid).left,
      rect(mini ?? bar.querySelector("[role=group]")).right-rect(grid).right),
    iconError: Math.max(...everyIcon.map(i=>i.error)), iconSizes:[...new Set(everyIcon.map(i=>i.size))],
    pillError:error(cx(pill)-cx(icons.find(el=>el.contains(pill))),cy(pill)-cy(pill.parentElement)),
    labelError:error(cy(label)-cy(select),cy(select.querySelector("svg"))-cy(select)),
    footerError:error(spread(links.map(cy)),(rect(links[0]).left+rect(links.at(-1)).right)/2-cx(grid),cx(footerRange)-cx(grid)),
    above:rect(footerRange).bottom<=rect(links[0]).top,
    heights: [...new Set(items.map(el=>rect(el).height))],
    minTarget:Math.min(...[select,...icons,...links].flatMap(el=>[rect(el).width,rect(el).height])),
    clearance: +(rect(select).left-rect(range).right).toFixed(2),
    overflow:Math.max(document.documentElement.scrollWidth-innerWidth,label.scrollWidth-label.clientWidth,
      rect(links.at(-1)).right-rect(grid).right,rect(grid).left-rect(links[0]).left),
    count:icons.length,
  };
}

async function run(width,lang) {
  const p = await browser.newPage({viewport:{width,height:820},reducedMotion:"reduce"});
  p.on("pageerror",e=>failures.push(e.message));
  await p.route("**/*",route=>{
    if (["127.0.0.1","localhost"].includes(new URL(route.request().url()).hostname)) return route.continue();
    failures.push("external request");
    return route.abort();
  });
  const strips=[];
  for (const long of [false,true]) {
    const response = await p.goto("http://127.0.0.1:3404/dev/shop-paging?lang="+lang+(long?"&fixture=long&per=24&page=6":""));
    assert.equal(response.status(),200);
    await p.locator("[role=combobox]").waitFor();
    await p.evaluate(()=>document.fonts.ready);
    const record = {width,lang,long,...await p.evaluate(measure)};
    const density = p.locator("button[aria-pressed]:visible");
    assert.equal(await density.count(),width<600 ? 2 : 3);
    assert.equal(await density.nth(1).getAttribute("aria-pressed"),"true");
    records.push(record);
    const bar = await p.locator("section > [role=group]").boundingBox();
    const foot = await p.locator("section > nav").boundingBox();
    const shot = await p.screenshot({fullPage:true,style:"nextjs-portal{display:none!important}"});
    for (const [y,height] of [[bar.y-12,208],[foot.y-8,foot.height+20]]) {
      const crop = await sharp(shot).extract({left:0,top:Math.floor(y),width,height:Math.ceil(height)}).png().toBuffer();
      strips.push({input:crop,height:Math.ceil(height)});
    }
    if (!before) {
      const fail = (why) => failures.push([width,lang,long,why]);
      if (record.centres>.5 || record.edges>.5 || record.barHeight!==44 ||
          record.heights.some(h=>h!==44) || record.labelError>.5) fail("row");
      if (record.iconError>.5 || record.iconSizes.length!==1 || record.pillError>.5) fail("icons");
      if (record.footerError>.5 || !record.above) fail("bottom");
      if (record.clearance<2 || record.overflow>0 || record.minTarget<44) fail("fit");
      if (record.topPager!==(width>=600)) fail("mini");
      if (long && (!record.range.includes("121 – 144") || !record.range.includes("201"))) fail("long");
      const full = (long ? "121–144" : width >= 1024 ? "1–24" : "1–12") +
        (lang === "sw" ? " kati ya " : " of ") + (long ? 201 : 48);
      if (record.range !== full.replace("–"," – ")) fail("range");
      if (!(await p.getByRole("status").first().textContent()).includes(full)) fail("spoken range");
      if ((await p.locator("section > nav > span").innerText()).replace(/\s+/g,"") !== full.replaceAll(" ","")) fail("footer range");
      const button = p.getByRole("combobox");
      if (width<600 && !/^\d+$/.test(record.trigger)) fail("short");
      const per = lang==="en" ? "per page" : "kwa ukurasa";
      if (!(await button.getAttribute("aria-label")).includes(record.trigger.split(" ")[0]+" "+per)) fail("accessible size");
      await button.click();
      const options = await p.getByRole("option").allInnerTexts();
      assert.deepEqual(options,[12,24,48].map(n=>n+" "+per));
      await p.keyboard.press("Escape");
      for (const row of [density.first(),density.last(),density.nth(1)]) {
        await row.click();
        await p.locator('[aria-busy="false"]').waitFor();
        assert.equal(await row.getAttribute("aria-pressed"),"true");
        const stats=await p.evaluate(measure);
        if(stats.pillError>.5 || stats.iconError>.5 || stats.edges>.5 || stats.centres>.5) fail("choice");
      }
    }
  }
  let height=0;
  const frames=strips.map(({input,height:h})=>{const top=height; height+=h+4; return {input,top,left:0};});
  images.set(phase+"-"+lang+"-"+width+".jpg",await sharp({create:{width,height:height-4,channels:3,background:"#d9e2ef"}})
    .composite(frames).jpeg({quality:88}).toBuffer());
  if (!before && width === 820) {
    // Check the boundary where the full page-size label first appears.
    for (const w of [600,688,710,768,1024]) {
      await p.setViewportSize({width:w,height:820});
      const stats=await p.evaluate(measure);
      assert(stats.edges<=.5 && stats.centres<=.5 && stats.topPager && !stats.overflow, JSON.stringify(stats));
    }
  }
  if (!before && width === 320) {
    // Legacy phone three falls back to two. The tablet four must survive the resize.
    await p.context().addCookies([{name:"jojo_shop_rows",value:"345",url:"http://127.0.0.1:3404"}]);
    await p.goto("http://127.0.0.1:3404/dev/shop-paging?lang="+lang+"&page=2");
    for (const w of [320,360,599,600,844,390]) {
      await p.setViewportSize({width:w,height:820});
      const expected=w<600 ? 2 : 4;
      const actual=await p.evaluate(measure);
      assert.equal(actual.count,w<600 ? 2 : 3);
      assert.equal(await p.locator('button[aria-pressed=true]:visible').getAttribute("aria-label").then(s=>Number(s.match(/\d+/)[0])),expected);
      assert(actual.pillError<=.5 && actual.edges<=.5 && actual.centres<=.5);
      assert.equal(await p.locator("[data-shop-grid]").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length),expected);
    }
    console.log("Legacy phone choice OK",lang);
  }
  await p.close();
  console.log(phase,width,lang);
}

try {
  for(const width of widthList) await Promise.all(["en","sw"].map(lang=>run(width,lang)));
  for(const [name,bytes] of images) await writeFile(dir+name,bytes);
  await writeFile(dir+phase+".json",JSON.stringify(records,null,2)+"\n");
  assert.deepEqual(failures,[]);
  console.log("OK",records.length);
} finally { await browser.close(); }
