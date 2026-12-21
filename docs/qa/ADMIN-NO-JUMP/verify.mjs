// Local only. See REPORT.md for prerequisites and what each measurement covers.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { signIn, load } from "../local-admin.mjs";

const paths = {overview:"/admin",progress:"/admin/more/analytics/progress",orders:"/admin/orders",products:"/admin/products",inventory:"/admin/inventory",reorder:"/admin/more/analytics/reorder",journey:"/admin/more/analytics/website-journey"};
const filter = process.env.JUMP_CASES?.split(",").filter(Boolean);
for (const name of filter ?? []) {
  assert(Object.hasOwn(paths,name) || name === "detail" || name === "records", "Unknown case "+name);
}
const enabled = name => !filter?.length || filter.includes(name) || (name === "orders" && filter.includes("detail"));
const pause = (page, ms = 420) => page.waitForTimeout(ms);
const css = token => '[class*="_' + token + '__"]';
const click = locator => locator.first().evaluate(el => el.click());
const shell = { header:".admin-desktop-header, .admin-mobile-header", rail:".admin-sidebar-toggle, .admin-bottom-nav" };
const top = { ...shell, title:"#admin-content h1" };
const search = 'input[type="search"]';
const failures = [];
let maximum = 0;

// Measure in the renderer, without a round trip on each frame. A leading ! tracks
// the centre of a rotating icon, whose outer rectangle grows during rotation.
function install() {
  let active;
  function sample() {
    if (!active) return;
    active.frames++;
    const viewport = document.documentElement.clientWidth;
    active.viewport ??= viewport;
    if (viewport !== active.viewport) active.deltas.viewport = Math.abs(viewport - active.viewport);
    for (const [name, selector] of Object.entries(active.selectors)) {
      const elements = [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length && !el.closest(".admin-route-out, .admin-fallback-out"));
      if (!elements.length && !active.refs[name]) continue;
      // A hidden or transparent anchor can flash without changing its box.
      const styles = elements.map(el => getComputedStyle(el));
      if (styles.some(s => s.visibility === "hidden" || s.opacity === "0")) {
        if (active.visible.has(name)) active.deltas[name + "-hidden"] = Infinity;
      } else if (styles.every(s => s.opacity === "1")) active.visible.add(name);
      const boxes = elements.map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        if (name.startsWith("!")) return [x + width/2, y + height/2];
        return [x, y, width, height];
      });
      const initial = active.refs[name] ??= boxes;
      const diff = initial.length !== boxes.length ? Infinity : Math.max(0, ...boxes.map((box, i) =>
        Math.max(...box.map((value, j) => Math.abs(value - initial[i][j])))));
      if (diff > (active.deltas[name] ?? 0)) active.deltas[name] = diff;
    }
    if (active.growth) {
      const el = document.querySelector(active.growth);
      if (el) active.sizes.add(el.getBoundingClientRect().height);
    }
  }
  window.beginCheck = (selectors, growth) => {
    active = { selectors, refs:{}, deltas:{}, frames:0, growth, sizes:new Set(), visible:new Set() };
    sample();
  };
  window.finishCheck = () => {
    sample();
    const { refs, deltas, frames, sizes, growth, selectors } = active;
    active = null;
    const missing = Object.keys(selectors).filter(k => !refs[k]);
    const steps = [...sizes];
    return { frames, deltas, missing, steps: growth ? steps.length : null, change: steps.length ? steps.at(-1) - steps[0] : 0 };
  };
  function tick() { sample(); requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}
function result(id, info) {
  const { frames, deltas, missing, steps, change } = info;
  maximum = Math.max(maximum, ...Object.values(deltas));
  if (Object.keys(deltas).length) console.log("deltas",id,JSON.stringify(deltas));
  const jumps = Object.entries(deltas).filter(([,n]) => n > 0.5).map(([k,n]) => k+"="+n.toFixed(2));
  if (missing.length) jumps.push("missing="+missing);
  if (steps !== null && (steps < 3 || Math.abs(change) < 1)) jumps.push("abrupt="+change.toFixed(2));
  if (frames < 4) jumps.push("insufficient frames");
  console.log(id, frames, jumps.join(" ") || "stable", steps === null ? "" : steps + " heights");
  if (jumps.length) failures.push(id);
}

async function exercise(context, role, lang, width) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1440 ? 900 : 1080 });
  page.setDefaultTimeout(9000);
  const id = role + "-" + lang + "-" + width;
  const loc = selector => page.locator(selector);
  const press = selector => click(loc(selector));
  const wait = selector => loc(selector).first().waitFor();
  const check = async (name, selectors, action, growth, settle = 420) => {
    await page.evaluate(([s,g]) => window.beginCheck(s,g), [selectors,growth]);
    await action();
    await pause(page,settle);
    result(id + "/" + name, await page.evaluate(() => window.finishCheck()));
  };
  const open = async (name, anchors = {}, path = paths[name]) => {
    await page.addInitScript(([route,s]) => {
      if (location.pathname === route) window.loadAnchors = s;
    }, [path,{ ...shell, ...anchors }]);
    await load(page,lang,path);
    await wait("#admin-content h1");
    assert.match(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter),/stable/);
    if (name === "overview") await wait("[data-kpi]");
    if (name === "progress") await wait("#progress-changes");
    await pause(page,650);
    result(id + "/" + name + "-load", await page.evaluate(() => window.finishCheck()));
  };
  // Delay the actual web fonts to exercise a cache miss without depending on network speed.
  if (!process.env.JUMP_FAST_FONT) await page.route("**/*.woff2*", async route => { await pause(page,250); await route.fallback(); });
  await page.addInitScript(install);
  await page.addInitScript(() => {
    // Start before the first paint that contains the admin page.
    const watch = new MutationObserver(() => {
      if (!window.beginCheck || !document.querySelector("#admin-content h1")) return;
      watch.disconnect();
      window.beginCheck(window.loadAnchors);
    });
    watch.observe(document, { childList:true, subtree:true });
  });
  try {
    if (enabled("overview")) {
      const band = '.admin-kit:has([data-trim])';
      const anchors = { ...top, briefing:'[aria-labelledby="overview-briefing"]', band,
        now:'[aria-labelledby="dashboard-now"]', week:'[aria-labelledby="overview-week"]',
        cards:"[data-kpi]", kpi:css("cards"), info:css("info"), queue:"[data-queue]" };
      await open("overview", anchors);
      // Stress changing digit counts in the painted DOM only. No data or API stubs.
      await check("right-now-digits",anchors,()=>page.evaluate(async()=>{
        const counts = [...document.querySelectorAll("[data-queue] strong .admin-count [aria-hidden=true]")];
        if (!counts.length) throw Error("No queue figures");
        const original = counts.map(el => el.textContent);
        for (const text of ["0","888","88",null]) {
          counts.forEach((el,i) => { el.textContent = text ?? original[i]; });
          await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        }
      }));
      const extra = anchors.briefing + " button[aria-expanded]";
      if (width === 390 && await loc(extra).count()) {
        for (const state of ["more","less"]) await check("briefing-"+state,
          { ...top, heading:"#overview-briefing", first:anchors.briefing+" > ul > li:first-child", toggle:extra, "!arrow":extra+" svg" },
          ()=>press(extra), anchors.briefing, 500);
      }
      if (width > 819) {
        for (const i of [0,1]) {
          const head = loc(".admin-sidebar .admin-branch-head").nth(i);
          const tree = "#" + await head.getAttribute("aria-controls");
          const fixed = { ...top, overview:".admin-sidebar .admin-nav-overview", avatar:".admin-staff .admin-avatar",
            "!arrow":".admin-sidebar .admin-branch-section:nth-of-type("+(i+1)+") .admin-branch-head svg" };
          for (const state of ["close","open"]) {
            await check("group-"+i+"-"+state, fixed, () => click(head), tree);
            assert.equal(await head.getAttribute("aria-expanded"),String(state === "open"));
          }
        }
      }
      const controls = loc(band+" [role=radio]");
      const settled = () => wait(band+'[aria-busy=false]');
      const range = async i => {
        const option = controls.nth(i);
        if (await option.getAttribute("aria-checked") !== "true") {
          const old = page.url();
          await click(option);
          await page.waitForURL(url => url.href !== old);
          await settled();
        }
      };
      assert.equal(await controls.count(),6);
      for (const i of [0,1,2,3,4]) await check("range-"+i, anchors, () => range(i));
      await check("custom", anchors, () => click(controls.nth(5)));
      const handle = loc('[data-trim="start"]');
      await handle.scrollIntoViewIfNeeded();
      const box = await handle.boundingBox();
      await pause(page);
      await check("drag", anchors, async () => {
        const old = page.url();
        await page.mouse.move(box.x+box.width/2, box.y+box.height/2);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width/2+45, box.y+box.height/2, {steps:9});
        await page.mouse.up();
        await page.waitForURL(url => url.href !== old);
        await settled();
      });
      for (const state of ["off","on"]) await check("compare-"+state, anchors, async () => {
        const old = page.url();
        await press(band+" [role=switch]");
        await page.waitForURL(url => url.href !== old);
        await settled();
      });
    }
    if (enabled("progress")) {
      const board = '[aria-labelledby="progress-scorecard"]';
      const more = "summary"+css("moreToggle");
      const row = board+" details:first-of-type";
      const fixed = { ...top, weeks:"#progress-weeks", board:"#progress-scorecard", nav:css("weekNav") };
      await open("progress",{ ...fixed, changes:"#progress-changes" });
      for (const state of ["all","fewer"]) await check("measures-"+state, {
        ...fixed, more, "!arrow":more+" svg", first:board+" > ul > li:first-child summary",
      }, () => press(more), "details:has(> "+more+")", 550);
      for (const state of ["open","close"]) await check("row-"+state, {
        ...fixed, row:board+" > ul > li:first-child summary", "!arrow":board+" > ul > li:first-child summary > svg",
      }, () => press(row+" > summary"), row, 500);
      for (const side of ["first","last"]) await check("week-"+side, {
        ...fixed, changes:"#progress-changes", summaries:board+" > ul summary", steps:css("weekNav")+" > :is(a,span)",
      }, async () => {
        const old = page.url();
        await press(css("weekNav")+" > a:"+side+"-child");
        await page.waitForURL(url => url.href !== old);
        await wait("#progress-changes");
      }, undefined, 650);
    }
    for (const name of ["orders","products","inventory","reorder"]) {
      if (!enabled(name)) continue;
      const orders = name === "orders", products = name === "products", inventory = name === "inventory";
      const denied = role === "order_staff" && (products || inventory);
      const fixed = { ...top, input:search, ...(orders || products ? {pills:'[data-size=md]'} : {}),
        ...(inventory ? {units:".inventory-results > span"} : {}) };
      const entrance = orders ? { firstRow:"tbody > tr:first-child" } : {};
      await open(name,denied ? top : { ...fixed, ...entrance });
      if (denied) {
        assert.equal(await loc(search).count(),0);
        await wait(".admin-state");
        continue;
      }
      await wait(search);
      if (name === "reorder") {
        const edit = css("summary")+" button";
        if (role === "owner") {
          for (const state of ["edit","close"]) await check("settings-"+state, {
            ...fixed, edit, summary:css("summary")+" > span",
          }, async () => {
            if (state === "edit") {
              await press(edit);
              await wait('.admin-dialog input[name=lead]');
            } else {
              await page.keyboard.press("Escape");
              await loc(".admin-dialog").waitFor({state:"hidden"});
            }
          });
        } else assert.equal(await loc(edit).count(),0);
      }
      if (orders || products) {
        const options = loc('[data-size=md] [role=radio]');
        for (const i of [1,0]) await check(name+"-segment-"+i, fixed, async () => {
          await click(options.nth(i));
          await page.waitForFunction(index => document.querySelectorAll('[data-size=md] [role=radio]')[index]?.getAttribute("aria-checked")==="true",i);
        }, undefined, 510);
      }
      if (inventory || orders) {
        const trigger = "[data-admin-toolbar] button[aria-haspopup]";
        await check(name+"-popover", fixed, async () => {
          await press(trigger);
          await wait('[role=dialog] [role=radio]');
        });
        await check(name+"-sort",fixed,()=>click(loc('[role=dialog] [role=radio]:visible').nth(1)));
        if (inventory) await check(name+"-filter",fixed,()=>press('[role=dialog] input[type=checkbox]'));
        await check(name+"-dismiss",fixed,async()=>{
          await page.keyboard.press("Escape");
          await loc('[role=dialog] [role=radio]:visible').first().waitFor({state:"hidden"});
        });
        await open(name+"-reset", fixed,paths[name]);
      }
      if (products) {
        const btn = "button"+css("filtersButton");
        if (width===390) await check("product-options",fixed,()=>press(btn));
        await check("product-filter",fixed,()=>loc("select:visible").first().selectOption({index:1}));
        if (width === 390) await check("product-dismiss", fixed, () => page.keyboard.press("Escape"));
        await open(name+"-reset",fixed,paths[name]);
      }
      const input = loc(search);
      await check(name+"-type",fixed,async()=>{
        await input.pressSequentially("zzqx987",{delay:42});
        await wait(".admin-state");
      });
      await check(name+"-restore",{ ...fixed, ...entrance },async()=>{
        await input.fill("");
        await loc(".admin-state").first().waitFor({state:"hidden"});
      },undefined,650);
      if (orders && width > 819) {
        // The native desktop sort is independent of the toolbar popover.
        const sort = loc("#admin-content select:visible").last();
        await check("orders-native-sort",fixed,()=>sort.selectOption({index:1}));
        await check("orders-native-reset",fixed,()=>sort.selectOption({index:0}));
      }
      if (products || inventory) {
        const link = products ? 'a[href^="/admin/products/"]:not([href*="cost-prices"])' : ".inventory-manage";
        await check(name+"-editor",shell, async () => {
          await press("#admin-content "+link);
          await wait("#receive-stock");
        });
        await check(name+"-back",shell, async () => {
          await page.goBack();
          await wait(search);
        });
      }
      if (orders && enabled("detail")) {
        const link = loc('tr:has(td button) a[href*="/orders/"]').first();
        const path = await link.getAttribute("href");
        assert(/^\/admin\/orders\/[\w-]+$/.test(path));
        const anchors = { ...top, next:"#order-next", primary:'[aria-labelledby="order-next"] button:first-child', danger:"#order-danger", card:'[aria-labelledby="order-next"]' };
        await open("detail", anchors,path);
        await check("advance",anchors,async()=>{
          await press('[aria-labelledby="order-next"] .admin-button-accent');
          await wait(".admin-undo");
        });
        await check("undo-toast",anchors,async()=>{
          await press(".admin-undo");
          await wait(".admin-toasts > *");
        });
        await check("cancel-sheet",anchors,async()=>{
          await press('[aria-labelledby="order-danger"] .admin-button-danger:last-of-type');
          await wait(".admin-hold");
        });
        await press(".admin-dialog input[type=radio]");
        await loc(".admin-hold").focus();
        await pause(page,150);
        await check("short-hold",{ ...anchors, sheet:".admin-dialog", hold:".admin-hold" },async()=>{
          await page.keyboard.down("Space");
          try {
            await pause(page,125);
            assert.equal(await loc(".admin-hold").getAttribute("data-phase"),"holding");
          } finally { await page.keyboard.up("Space"); }
          await wait('.admin-hold[data-phase=idle]');
        });
        await check("close-sheet",anchors,async()=>{
          await page.keyboard.press("Escape");
          await loc(".admin-hold").waitFor({state:"hidden"});
        });
      }
    }
    if (enabled("records")) {
      for (const [name,path] of Object.entries({
        customers:"/admin/customers", activity:"/admin/more/activity", issues:"/admin/order-issues",
        ...(role === "owner" ? { team:"/admin/more/staff" } : {}),
      })) {
        const anchors = { ...top, input:search, tools:"[data-admin-toolbar]" };
        await open(name,anchors,path);
        await check(name+"-type",anchors,async()=>{
          await loc(search).pressSequentially("zzqx987",{delay:42});
          await pause(page,300);
        });
        await check(name+"-clear",anchors,()=>loc(search).fill(""),undefined,700);
      }
    }
    if (enabled("journey")) {
      const fixed = { ...top, choices:'form [role=combobox]', share:"#share", copy:"#share button.admin-button" };
      await open("journey",fixed);
      for (const name of ["category","zone","source","device","campaign","share-place","share-page"]) {
        const option = loc('.glide-select:has(select[name="'+name+'"]) [role=combobox]');
        await option.scrollIntoViewIfNeeded();
        await pause(page,150);
        await check(name+"-menu",fixed,async()=>{
          await option.focus();
          await option.press("Enter");
          await wait('[role=listbox]');
          await pause(page,220);
          await page.keyboard.press("Escape");
          await loc('[role=listbox]').waitFor({state:"hidden"});
        });
      }
      const destination = loc('.glide-select:has(select[name=share-page]) [role=combobox]');
      const kind = loc('select[name=share-page]');
      const controls = { ...fixed, language:"#share [role=radiogroup]", address:"#share code",
        destination:'.glide-select:has(select[name=share-page]) [role=combobox]' };
      for (const value of ["category","product","shop"]) {
        await destination.scrollIntoViewIfNeeded();
        await pause(page,150);
        await check("share-"+value,controls,async()=>{
          const index = await kind.evaluate((select,v) =>
            [...select.options].filter(opt => opt.value).findIndex(opt => opt.value === v),value);
          assert(index >= 0,"Expected a local share destination for "+value);
          await destination.press("Enter");
          await wait('[role=listbox]');
          await press('[role=listbox] [role=option][data-index="'+index+'"]');
          await loc('[role=listbox]').waitFor({state:"hidden"});
          assert.equal(await kind.inputValue(),value);
          if (value !== "shop") await wait('.glide-select:has(select[name=share-'+value+']) [role=combobox]');
        });
      }
      const languages = loc("#share [role=radio]");
      await check("share-language",controls,()=>click(languages.nth(lang === "en" ? 1 : 0)));
      await loc(fixed.copy).scrollIntoViewIfNeeded();
      await pause(page);
      const old = await loc(fixed.copy).innerText();
      await check("copy",fixed,async()=>{
        await press(fixed.copy);
        await page.waitForFunction(text => document.querySelector("#share button.admin-button").innerText !== text,old);
        await page.waitForFunction(text => document.querySelector("#share button.admin-button").innerText === text,old);
      });
    }
  } finally { await page.close(); }
}
const browser = await chromium.launch();
try {
  for (const role of (process.env.JUMP_ROLES ?? "owner,order_staff").split(",")) {
    const context = await signIn(browser,role);
    // Exercise the success UI without replacing the user's clipboard.
    await context.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }));
    await context.route("**/*",route => ["GET","HEAD"].includes(route.request().method()) ? route.fallback() : route.abort());
    for (const lang of (process.env.JUMP_LANGS ?? "en,sw").split(",")) {
      const widths = (process.env.JUMP_WIDTHS ?? "390,1440,2560").split(",").map(Number);
      await Promise.all(widths.map(async width => {
        try { await exercise(context,role,lang,width); }
        catch (e) {
          failures.push([role,lang,width].join("-"));
          console.error(role,lang,width, e.message.slice(0,220),e.stack.split("\n").filter(line=>line.includes("verify.mjs:")).slice(-3));
        }
      }));
    }
    await context.close();
  }
} finally { await browser.close(); }
assert.equal(failures.length,0, "Failed layout checks: " + failures.join(", "));
console.log("PASS admin layout, maximum displacement",maximum,"px");
