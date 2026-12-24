// Isolated local sample only. No accounts or shared data writes.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";

const dir = fileURLToPath(new URL(".", import.meta.url));
const url = "http://127.0.0.1:3404/dev/shop-paging";
const browser = await chromium.launch();
const failures = [];
const report = [];
const images = new Map();
const grid = "[data-shop-grid]:not([inert] *)";
const cards = grid + " > [data-family]";
const screenshot = { type: "jpeg", quality: 82, style: "nextjs-portal{display:none!important}" };
const viewport = { 320: 568, 360: 800, 390: 844, 430: 932, 820: 1180, 1180: 820, 1440: 900 };

async function visit(width, lang, options = {}, query = "") {
  const p = await browser.newPage({ viewport: { width, height: viewport[width] }, ...options });
  p.setDefaultTimeout(8000);
  p.on("pageerror", error => {
    const detail = [width,lang,p.url(),error.message,error.stack?.slice(0,500)];
    console.error("Browser error",detail);
    failures.push(detail);
  });
  p.on("console", m => { if (m.type() === "error") failures.push(m.text().slice(0, 250)); });
  await p.route("**/*", route => {
    const host = new URL(route.request().url()).hostname;
    if (host === "127.0.0.1" || host === "localhost") return route.continue();
    failures.push("unexpected host " + host);
    return route.abort();
  });
  await p.addInitScript(() => {
    window.initial = [];
    function sample() {
      const section = document.querySelector("section");
      // The empty sample renders a message and a clear link in place of the toolbar.
      const target = section?.querySelector("[role=group], [data-shop-grid] > p");
      if (target && getComputedStyle(target).visibility === "visible") {
        const first = section.querySelector("article");
        if (first || location.search.includes('demo-no-such-product')) window.initial.push([section.querySelectorAll("article").length, first?.getBoundingClientRect().top ?? 0]);
      }
      if (window.initial.length < 12) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const res = await p.goto(url + "?lang=" + lang + query);
  assert.equal(res.status(), 200);
  await p.locator("section").waitFor({state:"visible"});
  if (options.javaScriptEnabled !== false) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => window.initial.length === 12);
  }
  return p;
}

async function settled(p) {
  await p.locator('[aria-busy="false"]').first().waitFor();
  await p.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.playState === "running" && a.effect.getTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => {}))));
}

async function dimensions(p) {
  const issues = await p.evaluate(() => {
    const results = [];
    if (document.documentElement.scrollWidth > innerWidth) results.push("horizontal overflow");
    const targets = [...document.querySelectorAll('main a,section button,[role="option"]')].filter(e => e.offsetWidth);
    for (const [i, el] of targets.entries()) {
      const r = el.getBoundingClientRect();
      if (r.width < 43.99 || r.height < 43.99 || r.left < 0 || r.right > innerWidth)
        results.push([el.outerHTML.slice(0,80),r.width,r.height,r.left]);
      for (const other of targets.slice(i + 1)) {
        if (el.role === "option" || other.role === "option") continue;
        const o = other.getBoundingClientRect();
        if (Math.min(o.right, r.right) > Math.max(o.left,r.left) + .1 &&
            Math.min(o.bottom,r.bottom) > Math.max(o.top,r.top) + .1) results.push("overlap");
      }
    }
    const label = document.querySelector(".glide-select__label");
    if (label && label.scrollWidth > label.clientWidth + 1) results.push("truncated size");
    return results;
  });
  assert.deepEqual(issues, []);
}

async function check(width, lang) {
  const p = await visit(width,lang);
  const per = width >= 1024 ? 24 : 12;
  const cols = width >= 1024 ? 4 : width >= 600 ? 3 : 2;
  const initial = await p.evaluate(() => window.initial);
  const count = await p.locator(cards).count();
  assert.equal(count, per);
  assert(initial.every(([n,y]) => n === per && Math.abs(initial[0][1] - y) <= 1), JSON.stringify(initial));
  const columns = () => p.locator(grid).evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  assert.equal(await columns(),cols);
  const summary = await p.getByRole("status").first().innerText();
  assert(summary.includes(lang === "sw" ? "kati ya" : "of"));
  await dimensions(p);
  images.set(lang + "-" + width + ".jpg",await p.screenshot(screenshot));
  const pager = p.locator("section nav:visible").first();
  const bottom = p.locator("section nav").last();
  await pager.locator('[rel="next"]').focus();
  await p.keyboard.press("Enter");
  await p.waitForURL(/page=2/);
  await settled(p);
  const first = await p.locator(cards).first().getAttribute("data-family");
  await bottom.locator('a[aria-current]:visible').waitFor();
  assert.equal(await bottom.locator('a[aria-current]:visible').textContent(),"2");
  assert((await p.getByRole("status").first().innerText()).includes(String(per + 1)));
  const picker = p.getByRole("combobox");
  await picker.focus();
  await p.keyboard.press("Enter");
  await p.getByRole("option").last().waitFor();
  await settled(p);
  await dimensions(p);
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await p.waitForURL(/per=48/);
  await settled(p);
  assert((await p.locator(cards).evaluateAll(nodes => nodes.map(el => el.dataset.family))).includes(first));
  assert.equal(await p.locator("section nav").count(),0);
  const density = p.locator("button[aria-pressed]:visible");
  await density.first().click();
  await settled(p);
  assert.equal(await columns(),cols - 1);
  await dimensions(p);
  await density.last().focus();
  await p.keyboard.press("Space");
  await settled(p);
  const max = width < 600 ? 2 : cols + 1;
  assert.equal(await columns(),max);
  await dimensions(p);
  await p.goto(url + "?lang=" + lang);
  // The saved grid is server-rendered before the page-size keyboard handler loads.
  await p.waitForLoadState("networkidle");
  await p.locator(cards).first().waitFor();
  assert.equal(await columns(),max);
  assert.equal(await p.locator(cards).count(),48);
  await picker.focus();
  await p.keyboard.press("Enter");
  await p.getByRole("option").first().waitFor();
  await p.keyboard.press("Home");
  await p.keyboard.press("Enter");
  await p.waitForFunction(n => document.querySelectorAll("article").length === n,max === 5 ? 10 : 12);
  await settled(p);
  await bottom.locator("a:visible").filter({ hasText: /^3$/ }).click();
  await p.waitForURL(/page=3/);
  await settled(p);
  assert(await p.evaluate(() => document.activeElement?.getAttribute("role") === "group" && scrollY < 180));
  await dimensions(p);
  report.push({ width,lang,per,cols,initialTop:initial[0][1],firstFrames:initial.length });
  console.log("OK",width,lang);
  await p.close();
}
async function additional() {
  for (const lang of ["en","sw"]) {
    const p = await visit(390,lang,{javaScriptEnabled:false});
    const pager = p.locator("section nav:visible").first();
    const bottom = p.locator("section nav").last();
    await pager.locator('[rel="next"]').click();
    await p.waitForURL(/page=2/);
    assert.equal(await p.locator(cards).count(),12);
    await bottom.locator("a:visible").filter({ hasText: /^3$/ }).click();
    await p.waitForURL(/page=3/);
    await bottom.locator('[rel="prev"]').click();
    await p.waitForURL(/page=2/);
    assert.equal(await bottom.locator("[aria-current]:visible").textContent(),"2");
    await p.close();
    const empty = await visit(390,lang,{},"&q=demo-no-such-product");
    assert.equal(await empty.locator(cards).count(),0);
    assert.equal(await empty.locator("section nav").count(),0);
    assert.equal(await empty.locator("section [role=group]").count(),0);
    assert.equal(await empty.locator("h1 span").innerText(),"(0)");
    const clear = empty.locator(grid + " > p a");
    assert.ok(await clear.isVisible());
    assert.equal(await clear.getAttribute("href"),"?lang=" + lang);
    await empty.close();
  }
  const shared = await visit(390, "en", { storageState: { cookies: [
    {name:"jojo_shop_per", value:"48", domain:"127.0.0.1", path:"/", expires:-1, secure:false, httpOnly:false, sameSite:"Lax"},
  ], origins:[] } }, "&per=12");
  await shared.locator('section nav:visible [rel="next"]').first().click();
  await shared.waitForURL(/page=2/);
  assert.equal(await shared.locator(cards).count(),12);
  await shared.close();
  console.log("No-JS links and empty results OK");
}

// Pause actual Web Animations at known times. Crop the top and footer from
// the same rendered frame, showing the range and page switch together.
async function motion(width,lang,reduced = false) {
  const p = await visit(width,lang,{ reducedMotion: reduced ? "reduce" : "no-preference" });
  const prefix = lang + "-" + width + (reduced ? "-reduced" : "");
  await p.evaluate(() => {
    const animate = Element.prototype.animate;
    window.sampled = [];
    Element.prototype.animate = function(...args) {
      const a = animate.apply(this,args);
      if (this.closest("section")) {
        a.pause();
        a.currentTime = 0;
        window.sampled.push(a);
      }
      return a;
    };
  });
  async function capture(name, times, expected) {
    await p.waitForFunction(() => window.sampled.length > 0);
    const details = await p.evaluate(() => window.sampled.map(a => ({
      duration:a.effect.getTiming().duration, delay:a.effect.getTiming().delay,
      transform:a.effect.getKeyframes().map(k => k.transform).filter(Boolean).join(" "),
    })));
    const durations = [...new Set(details.map(d => d.duration))].sort((a,b) => a-b);
    for (const ms of expected) assert(durations.includes(ms), JSON.stringify(details));
    if (reduced) assert(details.every(d => d.duration === 160 && !d.transform));
    if (!reduced && name === "next") {
      assert(details.some(d => d.transform.includes("translateX(56px)") && d.delay === 90));
      assert(details.some(d => d.transform.includes("translateX(-48px)")));
    }
    if (!reduced && name === "back") assert(details.some(d => d.transform.includes("translateX(-56px)")));
    const frames = [];
    for (const time of times) {
      await p.evaluate(ms => window.sampled.forEach(a => { a.currentTime = ms; }), time);
      // Check all four gaps at both locations, including intermediate roll frames.
      const spacing = await p.evaluate(() => {
        const ranges = document.querySelectorAll("section [data-digits]");
        return [...ranges].map(range => {
          const rects = [...range.children].map(node => node.getBoundingClientRect());
          return rects.slice(1).map((rect,i)=>rect.left-rects[i].right);
        });
      });
      // The largest page size fits every family, so the footer pager disappears.
      assert.equal(spacing.length,name === "per" ? 1 : 2);
      for (const gaps of spacing) {
        assert.equal(gaps.length,4);
        assert(Math.min(...gaps)>=2 && Math.max(...gaps)-Math.min(...gaps)<=.5,JSON.stringify(gaps));
      }
      const file = await p.screenshot({ ...screenshot, fullPage:true });
      if (name === "per") {
        frames.push(await sharp(file).extract({left:0,top:78,width,height:487}).png().toBuffer());
        continue;
      }
      const {height} = await sharp(file).metadata();
      const top = await sharp(file).extract({left:0,top:78,width,height:362}).toBuffer();
      const foot = await sharp(file).extract({left:0,top:height-158,width,height:125}).toBuffer();
      const frame = await sharp({create:{width,height:487,channels:3,background:"white"}})
        .composite([{input:top,top:0,left:0},{input:foot,top:362,left:0}]).png().toBuffer();
      frames.push(frame);
    }
    if (times.length) {
      const vertical = width > 600;
      const strip = await sharp({create:{width:vertical ? width : (width+4)*times.length-4,
        height:vertical ? 491*times.length-4 : 487,channels:3,background:"#d9e2ef"}})
        .composite(frames.map((input,i) => ({input,top:vertical ? i*491 : 0,left:vertical ? 0 : i*(width+4)})))
        .jpeg({quality:84}).toBuffer();
      images.set(prefix+"-"+name+".jpg",strip);
    }
    await p.evaluate(() => { window.sampled.splice(0).forEach(a => a.finish()); });
    await p.waitForFunction(() => !document.querySelector("[inert] article"));
    report.push({width,lang,reduced,name,durations,times});
  }
  const pager = p.locator("section nav:visible").first();
  await pager.locator('[rel="next"]').click();
  await p.waitForURL(/page=2/);
  await capture("next",reduced ? [0,80,160] : [0,80,200,640],reduced ? [160] : [300,380,460,520]);
  await pager.locator('[rel="prev"]').click();
  await p.waitForURL(u => !u.searchParams.has("page"));
  await capture("back",reduced ? [] : [0,120,440], reduced ? [160] : [300,380,460,520]);
  await p.locator("button[aria-pressed]:visible").nth(width < 600 ? 0 : 2).click();
  await capture("rows",reduced ? [0,80,160] : [0,90,240,480],reduced ? [160] : [380,480]);
  await p.getByRole("combobox").click();
  await p.getByRole("option").last().waitFor();
  await settled(p);
  if (!reduced) {
    const frames = [];
    for (const time of [0,70,180]) {
      await p.evaluate(ms => {
        const menu = document.querySelector(".glide-select__menu");
        menu.style.animation = "none";
        void menu.offsetHeight;
        menu.style.animation = "";
        menu.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; });
      }, time);
      const box = await p.getByRole("combobox").boundingBox();
      frames.push(await p.screenshot({ ...screenshot, clip: {
        x: Math.floor(box.x)-8, y: Math.floor(box.y)-8, width: 206, height: 222,
      }}));
    }
    images.set(prefix+"-select.jpg", await sharp({create:{width:626,height:222,channels:3,background:"#d9e2ef"}})
      .composite(frames.map((input,i) => ({input,top:0,left:210*i}))).jpeg({quality:90}).toBuffer());
  }
  await p.getByRole("option").last().click();
  await p.waitForURL(width >= 1024 ? /per=50/ : /per=48/);
  await capture("per",reduced ? [0,80,160] : [0,120,460],reduced ? [160] : [160,460,480]);
  await p.close();
  console.log("Motion OK",prefix);
}
try {
  if (!process.argv.includes('--motion')) for (const width of Object.keys(viewport).map(Number)) {
    await Promise.all(["en","sw"].map(lang => check(width,lang)));
  }
  await additional();
  await motion(390,"en");
  await motion(1440,"sw");
  await motion(390,"sw",true);
  assert.deepEqual(failures,[]);
  for (const [name, buffer] of images) await writeFile(dir + name, buffer);
  await writeFile(dir+(process.argv.includes("--motion") ? "motion.json" : "results.json"),JSON.stringify(report,null,2)+"\n");
} finally { await browser.close(); }
