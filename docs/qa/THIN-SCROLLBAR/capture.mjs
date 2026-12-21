// Run against the private Windows loopback fixture described in REPORT.md.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const phase = process.argv[2];
assert(["before", "after"].includes(phase));
const file = name => fileURLToPath(new URL(name, import.meta.url));
const app = "http://127.0.0.1:3186";
const api = "http://127.0.0.1:64321";
const command = (bin, args) => execFileSync(bin, args, {encoding:"utf8", stdio:"pipe"}).trim();
assert(!process.env.DOCKER_HOST && !process.env.DOCKER_CONTEXT);
assert.match(readFileSync("tmp/sb/supabase/config.toml","utf8"), /^project_id = "jojo-sb-8d8c55"\s*$/m);
assert.equal(command("docker",["port","supabase_kong_jojo-sb-8d8c55","8000/tcp"]), "127.0.0.1:64321");
const env = JSON.parse(command("cmd.exe",["/d","/c","node_modules\\.bin\\supabase.cmd status --workdir tmp/sb -o json"]));
assert.equal(env.API_URL, api);
const probe = await fetch(app + "/admin/sign-in", {redirect:"error"});
assert(probe.ok && probe.headers.get("content-security-policy")?.includes(api));

async function owner(context) {
  const admin = createClient(api, env.SERVICE_ROLE_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
  const {data:link} = await admin.auth.admin.generateLink({type:"magiclink",email:"al2o.owner@example.test"});
  assert(link.properties);
  const cookies = [];
  const client = createServerClient(api, env.ANON_KEY, {
    cookies:{getAll:()=>[],setAll:values=>cookies.push(...values)},
  });
  const {data} = await client.auth.verifyOtp({token_hash:link.properties.hashed_token,type:"email"});
  assert(data.session && data.user.id === link.user.id);
  await context.addCookies(cookies.map(({name,value})=>({name,value,url:app})));
}

const pixel = async (png, x, y) => {
  const bytes = await sharp(png).extract({left:x, top:y, width:1, height:1}).removeAlpha().raw().toBuffer();
  return bytes.toString("hex");
};
function luminance(hex) {
  return hex.match(/../g).reduce((sum, pair, i) => {
    const v = parseInt(pair,16) / 255;
    const linear = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126,0.7152,0.0722][i];
  },0);
}
const browser = await chromium.launch({ignoreDefaultArgs:["--hide-scrollbars"]});
const context = await browser.newContext({deviceScaleFactor:1,reducedMotion:"reduce"});
await context.route("**/*", route => [app,api].includes(new URL(route.request().url()).origin)
  ? route.continue() : route.abort());
const page = await context.newPage();
page.setDefaultTimeout(15000);
const evidence = {chromium:browser.version(), checks:[], errors:[]};
page.on("pageerror", err => evidence.errors.push(err.message));
const views = [
  ["home", "/", ".showroom-hero", "#showroom-hero-title"],
  ["shop", "/shop", ".shop-shell", ".product-card-title-link"],
  ["orders", "/admin/orders?lang=en&per=25&view=list&page=1", ".admin-content", "[data-order]"],
  ["dialog", "/admin/more/settings?lang=en", ".admin-dialog:has([data-hours-editor])", "[data-hours-editor]"],
];

function measure({name, outer, inner}) {
  const html = document.documentElement;
  const target = name === "dialog" ? document.querySelector(outer) : html;
  const style = getComputedStyle(target);
  const pseudo = suffix => getComputedStyle(target, "::-webkit-scrollbar" + suffix);
  const box = selector => {
    const rect = document.querySelector(selector).getBoundingClientRect();
    return [rect.x,rect.y,rect.width,rect.height];
  };
  const hidden = document.querySelector(name === "home" ? ".showroom-shelf-rail" : ".admin-sidebar-nav");
  const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  const gutter = innerWidth - html.clientWidth;
  return {
    name, width:innerWidth, height:innerHeight, gutter,
    bar:target === html ? gutter : target.offsetWidth - target.clientWidth - border,
    pageWidth:html.clientWidth, bodyWidth:document.body.getBoundingClientRect().width,
    overflow:html.scrollWidth - html.clientWidth, panelOverflow:target.scrollWidth - target.clientWidth,
    scrollRange:target.scrollHeight - target.clientHeight,
    outer:box(outer), inner:box(inner), count:document.querySelectorAll(inner).length,
    grid:name === "shop" ? getComputedStyle(document.querySelector("[data-qa=product-grid]")).gridTemplateColumns : undefined,
    card:name === "orders" ? box("[data-page-bar]") : undefined,
    stable:style.scrollbarGutter, standardWidth:style.scrollbarWidth, standardColor:style.scrollbarColor,
    cssWidth:pseudo("").width, cssHeight:pseudo("").height, radius:pseudo("-thumb").borderRadius,
    thumb:pseudo("-thumb").backgroundColor, track:pseudo("-track").backgroundColor, arrows:pseudo("-button").display,
    hidden:hidden && [getComputedStyle(hidden).scrollbarWidth,getComputedStyle(hidden,"::-webkit-scrollbar").display],
  };
}

function inspect(el,horizontal=false) {
 const style=getComputedStyle(el);
 const width=el.offsetWidth-el.clientWidth-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
 const height=el.offsetHeight-el.clientHeight-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth);
 return {bar:horizontal?height:width,range:horizontal?el.scrollWidth-el.clientWidth:el.scrollHeight-el.clientHeight,
    track:getComputedStyle(el,"::-webkit-scrollbar-track").backgroundColor,standard:style.scrollbarWidth};
}

async function panelChecks() {
  const checks = {};
  const vertical = selector => page.locator(selector).first().evaluate(inspect);
  await page.setViewportSize({width:1440,height:330});
  await page.goto(app+"/shop");
  await page.waitForTimeout(900);
  const trigger = page.locator(".shop-sort .glide-select__trigger");
  await trigger.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
  await trigger.click();
  await page.waitForTimeout(420);
  checks.menu = await vertical(".glide-select__list");
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:1440,height:530});
  await page.locator("[data-qa-anchor=menu]").click();
  await page.waitForTimeout(1150);
  checks.drawer = await vertical(".slide-over[open] .slide-over-panel nav");
  await page.keyboard.press("Escape");

  // The isolated database has no traffic history. Add overflow probes to
  // the rendered page only, after all captures. No fixture writes or saves.
  await page.setViewportSize({width:1440,height:900});
  await page.goto(app+"/admin/more/analytics/website-journey?lang=en");
  const panel = page.locator('section[class*="journey"][class*="panel"]').first();
  await panel.waitFor();
  await page.waitForTimeout(900);
  await panel.evaluate(el=>{
    const ol = document.createElement("ol");
    ol.id = "qa-journey";
    ol.innerHTML = '<li style="height:500px">Local overflow probe</li>';
    el.append(ol);
    const tabs = document.createElement("div");
    tabs.className = "admin-order-tabs";
    tabs.id = "qa-tabs";
    tabs.style.width = "200px";
    tabs.innerHTML = '<button style="min-width:500px">Local overflow probe</button>';
    el.append(tabs);
  });
  checks.journeyProbe = await vertical("#qa-journey");
  checks.tabsProbe = await page.locator("#qa-tabs").evaluate(inspect,true);
  for (const info of Object.values(checks)) assert(info.bar===8 && info.standard==="auto" && info.range>0);
  return checks;
}

try {
  await owner(context);
  for (const width of [1440,390]) {
    for (const [name,path,outer,inner] of views) {
      console.log(width, name);
      const height = name === "dialog" ? 560 : width === 1440 ? 900 : 844;
      await page.setViewportSize({width,height});
      await page.mouse.move(1,1);
      const response = await page.goto(app + path, {waitUntil:"domcontentloaded"});
      assert(response.ok());
      if (name === "home" && width === 1440) {
        await page.getByRole("button",{name:/Continue in English/i}).click();
        await page.getByText("Choose Your Language",{exact:true}).waitFor({state:"hidden"});
      }
      if (name === "dialog") {
        await page.locator("#opening-hours button").click();
      }
      await page.locator(inner).first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(1100);
      const info = await page.evaluate(measure, {name,outer,inner});
      console.log(info.bar,info.overflow,info.scrollRange,info.inner);
      evidence.checks.push(info);
      if (width === 1440) {
        const png = await page.screenshot({path:file(phase+"-"+name+".png")});
        if (phase === "after") {
          const dialog = name === "dialog";
          const x = dialog ? Math.round(info.outer[0]+info.outer[2]-5) : width-4;
          const y = dialog ? Math.round(info.outer[1]+40) : 15;
          info.thumbPixel = await pixel(png,x,y);
          info.trackPixel = await pixel(png,x,height-60);
          info.contrast = (luminance(info.trackPixel)+.05)/(luminance(info.thumbPixel)+.05);
          assert(info.contrast >= 3,JSON.stringify(info));
          await page.mouse.move(x,y);
          await page.waitForTimeout(220);
          info.hoverPixel = await pixel(await page.screenshot(),x,y);
          assert(luminance(info.hoverPixel) < luminance(info.thumbPixel),JSON.stringify(info));
          const hover = await page.evaluate(measure,{name,outer,inner});
          assert.deepEqual(hover.outer,info.outer);
          assert.deepEqual(hover.inner,info.inner);
        }
      }
      assert(info.overflow <= 0 && info.inner[2] > 0);
      assert(info.panelOverflow <= 0 && info.scrollRange > 0);
      assert.equal(info.stable,"stable");
      if (info.hidden) assert.deepEqual(info.hidden,["none","none"]);
      if (name === "shop") assert(info.count >= 10);
      if (name === "orders") assert.equal(info.count,25);
      if (phase === "after") {
        assert.equal(info.bar,8);
        assert.equal(info.standardWidth,"auto");
        assert.equal(info.standardColor,"auto");
        assert.equal(info.arrows,"none");
        assert.deepEqual([info.cssWidth, info.cssHeight],["8px","8px"]);
        assert(parseFloat(info.radius) >= 4);
        const before = JSON.parse(readFileSync(file("before.json"),"utf8")).checks.find(r => r.name === name && r.width === width);
        assert.equal(info.bodyWidth - before.bodyWidth, before.bar - info.bar);
        assert.equal(info.count,before.count);
        if (info.grid) assert.equal(info.grid.split(" ").length,before.grid.split(" ").length);

        // Control measurement only, after the real screenshots. Restore the
        // native scrollbar in this tab to separate gutter effects from layout edits.
        await page.mouse.move(1,1);
        await page.evaluate(() => {
          function dropCustomBars(sheet) {
            for (let i=sheet.cssRules.length-1; i>=0; i--) {
              const rule = sheet.cssRules[i];
              if (rule.selectorText?.startsWith("::-webkit-scrollbar")) sheet.deleteRule(i);
              else if (rule.cssRules && rule.deleteRule) dropCustomBars(rule);
            }
          }
          for (const sheet of document.styleSheets) dropCustomBars(sheet);
        });
        await page.addStyleTag({content:"html, .admin-dialog {scrollbar-color:"+before.standardColor+"}"});
        await page.setViewportSize({width:width+1,height});
        await page.setViewportSize({width,height});
        await page.waitForTimeout(350);
        const native = await page.evaluate(measure,{name,outer,inner});
        assert.equal(native.bar, before.bar);
        assert.deepEqual(native.inner,before.inner);
        assert.deepEqual(native.outer,before.outer);
        info.nativeControl = {outer:native.outer,inner:native.inner};
        console.log("Original gutter control",name,width,native.outer,native.inner);
      }
    }
  }
  if (phase === "after") evidence.panels = await panelChecks();
  assert.deepEqual(evidence.errors,[]);
  writeFileSync(file(phase+".json"), JSON.stringify(evidence,null,2)+"\n");
} finally {
  await browser.close();
}
