// Run on a local production build with slow-navigation.cjs. See REPORT.md.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { signIn, load, base } from "../local-admin.mjs";

const before = process.argv.includes("--before");
const smoke = process.argv.includes("--smoke");
const stage = before ? "before" : "after";
const output = name => fileURLToPath(new URL(name, import.meta.url));
const results = [];
const failures = [];
const routes = {
  customers: ["/admin/customers", ".admin-customer-row"],
  orders: ["/admin/orders", 'main tbody a[href^="/admin/orders/"]'],
  reports: ["/admin", 'a[href="/admin/more/analytics"]'],
};

// Run entirely in the renderer, including across streamed React commits.
function watch() {
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const box = node => node.getBoundingClientRect();
  const chrome = all(".admin-sidebar,.admin-sidebar-top,.admin-sidebar-toggle,.admin-staff," +
    ".admin-desktop-header,.admin-desktop-header nav > span,.admin-store-link," +
    ".admin-mobile-header,.admin-mobile-menu,.admin-mobile-header .admin-avatar,.admin-bottom-nav,.admin-bottom-nav a")
    .filter(node => node.getClientRects().length);
  const rects = chrome.map(box);
  const rail = get(".admin-sidebar");
  const mobile = !rail.getClientRects().length;
  const left = mobile ? 0 : box(rail).right;
  const top = box(get(mobile ? ".admin-mobile-header" : ".admin-desktop-header")).bottom;
  const bottom = mobile ? box(get(".admin-bottom-nav")).top : innerHeight;
  const right = box(get(mobile ? ".admin-mobile-header" : ".admin-desktop-header")).right;
  const x = (left+right)/2, y = (top+bottom)/2;
  const bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number);
  const origin = location.pathname;
  const start = performance.now();
  const frames = [];
  function opacity(node) {
    if (!node?.getClientRects().length) return 0;
    let alpha = 1;
    for (let el = node; el; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.visibility !== "visible") return 0;
      alpha *= Number(s.opacity);
    }
    return alpha;
  }
  let raf;
  function sample() {
    const ms = Math.round(performance.now()-start);
    const drift = Math.max(...chrome.flatMap((el,i) => {
      const current = box(el);
      return ["x","y","width","height"].map(key=>Math.abs(current[key]-rects[i][key]));
    }));
    const loaders = all(".admin-loading-center").filter(el=>opacity(el)>0);
    const cover = get(".admin-navigation-loading");
    const route = get("main .admin-route-content");
    const boundary = !!get("main .admin-fallback");
    const outgoing = all(".admin-route-out,.admin-fallback-out").filter(el=>opacity(el)>0);
    const frame = {
      ms, drift, boundary, pending:get("main").ariaBusy === "true",
      changed:location.pathname !== origin, count:loaders.length, snapshots:outgoing.length,
      layer:opacity(cover), label:opacity(loaders[0]), page:opacity(route),
      hits:0, centre:0, recovery:opacity(get(".admin-navigation-loading .admin-loading-slow")),
    };
    if (loaders.length) {
      if (cover) {
        const r=box(cover);
        frame.uncovered = r.left>left || r.top>top || r.right<right || r.bottom<bottom ||
          getComputedStyle(cover).backgroundColor !== getComputedStyle(document.body).backgroundColor;
      }
      const spinner = box(loaders[0].querySelector(".lattice-loader__grid"));
      const label = box(loaders[0].querySelector(".section-loader-label"));
      frame.centre = Math.max(Math.abs(spinner.x+spinner.width/2-x),
        Math.abs(spinner.y+spinner.height/2-y), Math.abs(label.x+label.width/2-x));
      frame.text = loaders[0].textContent.trim();
      for (const u of [.04,.25,.5,.75,.96]) for (const v of [.04,.28,.5,.72,.96]) {
        const stack = document.elementsFromPoint(left+(right-left)*u, top+(bottom-top)*v);
        if (stack.some(el=>el.closest(".admin-route-content,.admin-fallback-out,.admin-route-out,.admin-toasts,.admin-warm-tip") && opacity(el))) frame.hits++;
      }
    }
    frames.push(frame);
    raf = requestAnimationFrame(sample);
  }
  sample();
  window.readLoader = () => frames.at(-1);
  window.finishLoader = () => {
    cancelAnimationFrame(raf);
    return { frames, scroll:scrollY, left, right, top, bottom, x, y, bg };
  };
}

// No screenshots of customer identifiers. Mask fixture text at capture only.
const privateText = `
  .admin-customer-row span, .admin-staff-details *, .admin-avatar,
  .admin-customer-row bdi, tbody td, tbody td *, main h1 {
    -webkit-text-security: disc !important;
  }`;

async function pixels(page, name) {
  const png = await page.screenshot({ style:privateText, timeout:5000 });
  if (name) await writeFile(output(name+".png"),png);
  return png;
}
async function different(png, {left, right, top, bottom, x, y, bg}) {
  const {data,info} = await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
  let count=0, checked=0;
  for (let j=Math.ceil(top); j<Math.floor(bottom); j++) {
    for (let i=Math.ceil(left); i<Math.floor(right); i++) {
      // Exclude only the lattice (including its glow) and one line of text.
      if (Math.abs(i-x)<30 && Math.abs(j-y)<30) continue;
      if (Math.abs(i-x)<118 && j>=y+35 && j<=y+65) continue;
      const k=(j*info.width+i)*3;
      checked++;
      if (data[k]!==bg[0] || data[k+1]!==bg[1] || data[k+2]!==bg[2]) count++;
    }
  }
  return {checked,count};
}

async function run(ctx, lang, width, collapsed, scenario, reduce, delay, timeout=false) {
  const id = [timeout?"timeout":scenario,lang,width,collapsed?"collapsed":"expanded",reduce?"reduced":"normal",delay?"pending":"direct"].join("-");
  const page = await ctx.newPage();
  const phone = width < 820;
  const [from,link] = routes[scenario];
  let release;
  const gate = new Promise(resolve=>{release=resolve;});
  const save = !timeout && !smoke && scenario==="customers" && lang==="en" && delay && [390,1440].includes(width);
  const stem = stage+"-"+width+"-"+(collapsed?"collapsed":"expanded");
  try {
    await page.setViewportSize({width,height:width===390?844:width===768?1024:width===1440?900:1080});
    await page.emulateMedia({ reducedMotion:reduce?"reduce":"no-preference" });
    page.setDefaultTimeout(12000);
    const path = scenario==="reports"?"/admin/more/analytics":from+"/";
    // Hold prefetch as well as navigation so that both halves of the
    // pending-link -> streamed-boundary handoff are observable.
    await page.route("**/*",async route=>{
      const req=route.request();
      if (!["GET","HEAD"].includes(req.method())) return route.abort();
      const url=new URL(req.url());
      if (delay && req.headers().rsc && url.origin===base && url.pathname.startsWith(path)) await gate;
      if (!page.isClosed()) await route.fallback();
    });
    await load(page,lang,from);
    const shell = page.locator(".admin-workspace");
    assert.equal(await shell.getAttribute("data-sidebar-collapsed"),String(collapsed));
    await page.locator("main h1").first().waitFor();
    if (scenario==="reports") await page.locator("[data-kpi]").first().waitFor();
    await page.waitForTimeout(620);
    if (scenario==="reports" && phone) {
      await page.locator(".admin-mobile-menu").click();
      await page.locator(".admin-sheet-navigation").waitFor();
      await page.waitForTimeout(400);
    }
    const target = page.locator((scenario==="reports" ? (phone?".admin-sheet-navigation ":".admin-sidebar ") : "")+link).first();
    const dest = new URL(await target.getAttribute("href"),base).pathname;
    if (scenario==="customers") await page.evaluate(()=>window.scrollTo({top:240,behavior:"instant"}));
    await page.waitForTimeout(80);
    await page.evaluate(watch);
    await target.evaluate(el=>el.click());
    const images = {};
    if (delay) {
      await page.waitForFunction(()=>window.readLoader().label>.999 && !window.readLoader().changed, null, {timeout:4500});
      await page.waitForTimeout(100);
      images.pending = await pixels(page,save?stem+"-pending":null);
    }
    if (timeout) {
      await page.waitForFunction(()=>window.readLoader().recovery>.999,null,{timeout:16000});
      await page.waitForTimeout(200);
    }
    release();
    await page.waitForURL(url=>url.pathname===dest);
    if (!timeout) {
      await page.waitForFunction(()=>window.readLoader().boundary && window.readLoader().label>.999, null, {timeout:6000});
      await page.waitForTimeout(100);
      images.stream = await pixels(page,save?stem+"-stream":null);
    }
    await page.locator("main h1").first().waitFor();
    await page.waitForTimeout(650);
    const record=await page.evaluate(()=>window.finishLoader());
    const {frames}=record;
    const lit=frames.filter(f=>f.count);
    const max = (rows,key) => Math.max(0,...rows.map(f=>f[key]));
    const stats = {id,frames:frames.length,lit:lit.length,first:lit[0]?.ms,
      loaders:max(frames,"count"), snapshots:max(lit,"snapshots"), drift:max(frames,"drift"),
      centre:max(lit,"centre"),hits:max(lit,"hits"), scroll:record.scroll,
      gaps:frames.filter(f=>f.ms>lit[0]?.ms && f.ms<lit.at(-1)?.ms && !f.count).length,
      leaks:lit.filter(f=>f.layer<1 || f.uncovered).length,labels:[...new Set(lit.map(f=>f.text))]};
    for (const [key,png] of Object.entries(images)) stats[key]=await different(png,record);
    stats.recovery=frames.filter(f=>f.recovery>0).length;
    stats.overlap=lit.filter(f=>f.recovery>0).length;
    if (before) { results.push(stats); return; }
    assert.equal(stats.overlap,0,"timeout overlapped the lattice");
    if (timeout) assert(stats.recovery>0,"timeout was not exercised");
    assert(lit.length>5 && stats.first>=100,"missing or premature loader");
    assert.equal(stats.loaders,1);
    assert.equal(stats.labels.length,1);
    assert(stats.labels[0].length>0);
    for (const key of ["gaps","leaks","snapshots","hits","scroll"]) assert.equal(stats[key],0,key);
    assert(stats.drift<=.5 && stats.centre<=.5,"position drift");
    for (const key of Object.keys(images)) assert.equal(stats[key].count,0,key+" pixels");
    const mid=(frame,key)=>frame[key]>0 && frame[key]<1;
    assert(lit.some(f=>mid(f,"label") && f.ms<lit[0].ms+250),"loader fade in");
    assert(lit.some(f=>mid(f,"label") && f.ms>lit.at(-1).ms-250),"loader fade out");
    assert(frames.some(f=>mid(f,"layer") && f.ms<lit[0].ms),"cover fade in");
    assert(frames.some(f=>mid(f,"layer") && f.ms>lit.at(-1).ms),"page fade in");
    assert(!frames.at(-1).count && !frames.at(-1).pending && !frames.at(-1).layer);
    assert(!await page.locator("main .admin-route-content").evaluate(el=>el.inert),"route still inert");
    if (!timeout && (scenario==="customers" || scenario==="orders")) {
      await page.evaluate(watch);
      await page.goBack();
      await page.waitForURL(url=>url.pathname===from);
      await page.locator("main h1").first().waitFor();
      await page.waitForTimeout(520);
      const back=await page.evaluate(()=>window.finishLoader());
      const resolved=back.frames.find(f=>f.changed && !f.boundary && !f.pending);
      assert(resolved,"return navigation incomplete");
      stats.returnMs=resolved.ms;
      stats.returnLit=back.frames.filter(f=>f.count).length;
      stats.returnDrift=max(back.frames,"drift");
      if (resolved.ms<200) assert.equal(stats.returnLit,0,"fast return flashed a loader");
      assert(stats.returnDrift<=.5,"return moved the shell");
    }
    results.push(stats);
    console.log(JSON.stringify(stats));
  } catch(error) {
    failures.push(id);
    console.error(id,error.message.split("\n")[0].slice(0,130),error.stack.split("\n").find(s=>s.includes("verify.mjs:")));
  } finally { release(); await page.close(); }
}

const browser=await chromium.launch();
try {
  const ctx=await signIn(browser,"owner");
  for (const lang of before||smoke?["en"]:["en","sw"]) {
    for (const collapsed of smoke?[false]:[false,true]) {
      await ctx.addCookies([{name:"jojo_admin_sidebar_collapsed",value:String(collapsed),domain:"127.0.0.1",path:"/admin"}]);
      for (const scenario of before||smoke?["customers"]:Object.keys(routes)) {
        const delay=scenario!=="orders";
        const reduce=scenario==="orders" || (scenario==="reports" && collapsed);
        const widths=before||smoke?[390,1440]:[390,768,1440,2560];
        await Promise.all(widths.map(width=>run(ctx,lang,width,collapsed,scenario,reduce,delay)));
      }
    }
  }
  if (!before && !smoke) await run(ctx,"sw",390,true,"customers",true,true,true);
  await ctx.close();
} finally { await browser.close(); }
if (!smoke && !before) assert(results.some(row=>row.returnMs<200), "No fast returns exercised");
assert(!failures.length,"Failed cases "+failures.join(", "));
if (!smoke) await writeFile(output(stage+".json"),JSON.stringify(results,null,2)+"\n");
console.log("PASS",stage,results.length);
