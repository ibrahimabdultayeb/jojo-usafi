// Only the isolated 201-SKU catalogue and loopback sign-ins in ./local.mjs.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { session, url, out } from "./browser.mjs";

const proof = { matrix: [], transitions: [], board: [], extraWidths: [], errors: [] };
const active = "[data-page-frame] > [data-active=true]";
const card = "[role=region]:has(> [data-results])";
const ranges = {
  en: ["Results", "Pages, top", "Pages, bottom", "Next", "Previous", "Page"],
  sw: ["Matokeo", "Kurasa, juu", "Kurasa, chini", "Inayofuata", "Iliyotangulia", "Ukurasa"],
};

for (const role of ["owner", "order_staff"]) {
  const { page, browser } = await session(role);
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => proof.errors.push(e.message));
  const region = page.locator(card);
  const top = page.locator("[data-pager=top]");
  const bottom = page.locator(active + " [data-pager=bottom]");
  const rows = page.locator(active + " [data-sku]");
  const open = async (lang, per, view = "list") => {
    await page.goto(url + "?" + new URLSearchParams({ lang, per, view, page:1, sort:"sku" }));
    await rows.first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(330);
  };

  async function inspect(lang, width, per) {
    const [name, above, below] = ranges[lang];
    const info = await page.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect();
      const buttons = [...document.querySelectorAll("[data-pager] button")].filter(n => n.offsetWidth);
      return {
        width:innerWidth, height:innerHeight, rowsHeight:rect("[data-page-rows]").height,
        overflow:document.documentElement.scrollWidth - document.documentElement.clientWidth,
        minTarget:Math.min(...buttons.flatMap(b => [b.offsetWidth, b.offsetHeight])),
        maxWeight:Math.max(...buttons.map(b => Number(getComputedStyle(b).fontWeight))),
      };
    });
    assert.equal(info.width, width);
    assert(info.overflow <= 0 && info.minTarget >= 44 && info.maxWeight <= 600);
    assert.equal(await rows.count(), per);
    assert.equal(await rows.first().getAttribute("data-sku"), "AL-001");
    assert.equal(await rows.locator("a[href*='receive=1']").count(), role === "owner" ? per : 0);
    assert.equal(await region.getAttribute("aria-label"), name);
    assert.equal(await top.getAttribute("aria-label"), above);
    const hasBottom = per > 10 || info.rowsHeight > info.height;
    assert.equal(await bottom.count(), Number(hasBottom));
    if (hasBottom) {
      assert.equal(await bottom.getAttribute("aria-label"), below);
      assert.equal(await top.innerText(), await bottom.innerText());
      assert.equal(await bottom.getByRole("status").count(), 0);
      assert((await bottom.boundingBox()).y >= (await rows.last().boundingBox()).y);
    }
    return {role, lang, per, ...info, hasBottom};
  }

  // Positions in document coordinates exclude the intentional return scroll.
  async function startFrames() {
    await page.evaluate(() => {
      window.samples = [];
      const sample = () => {
        const frame = document.querySelector("[data-page-frame]");
        const layers = [...frame.children];
        const pos = node => {
          const box = node.getBoundingClientRect();
          return [box.x, box.top + scrollY, box.width];
        };
        const current = frame.querySelector("[data-active=true]");
        const activeRows = current.querySelector("[data-page-rows]");
        const bottom = current.querySelector("[data-pager=bottom]");
        const card = frame.closest("[role=region]");
        window.samples.push({
          anchors:["h1","[data-admin-toolbar]","[data-page-bar]"].flatMap(s => pos(document.querySelector(s))),
          following:card.nextElementSibling.getBoundingClientRect().top - frame.getBoundingClientRect().bottom,
          height:frame.offsetHeight, scroll:scrollY, focus:document.activeElement === card,
          first:current.querySelector("[data-sku]")?.dataset.sku,
          alpha:layers.map(n => Number(getComputedStyle(n).opacity)),
          gap:bottom && bottom.getBoundingClientRect().top - activeRows.getBoundingClientRect().bottom,
        });
        window.tick = requestAnimationFrame(sample);
      };
      sample();
    });
  }

  async function navigate(test, button, target, reduced = false) {
    const {per, hasBottom} = test;
    const first = "AL-" + String((target - 1) * per + 1).padStart(3, "0");
    await page.emulateMedia({reducedMotion:reduced ? "reduce" : "no-preference"});
    await button.evaluate(b => b.scrollIntoView({behavior:"instant",block:"center"}));
    await button.focus();
    await page.waitForTimeout(130);
    await startFrames();
    await page.keyboard.press("Enter");
    await page.locator(active + ' [data-sku="' + first + '"]').waitFor();
    await page.waitForFunction(() => !document.querySelector("[data-page-frame] [inert]"));
    if (hasBottom) {
      await page.waitForFunction(selector => {
        const node = document.querySelector(selector);
        return document.activeElement === node &&
          Math.abs(node.getBoundingClientRect().top - parseFloat(getComputedStyle(node).scrollMarginTop)) <= 1;
      }, card, {timeout:3600});
    }
    await page.waitForTimeout(120);
    const frames = await page.evaluate(() => {
      cancelAnimationFrame(window.tick);
      return window.samples;
    });
    const start = frames[0], end = frames.at(-1);
    const mixed = frames.filter(f => f.alpha.length === 2 && f.alpha.every(x => x > 0 && x < 1)).length;
    const shift = Math.max(...frames.flatMap(f => f.anchors.map((v,i) => Math.abs(v - start.anchors[i]))));
    const drift = Math.max(...frames.map(f => Math.abs(f.following - start.following)));
    const steps = new Set(frames.map(f => f.scroll)).size;
    const gaps = frames.map(f => f.gap).filter(g => g !== null);
    assert(shift <= 1 && drift <= 1, "toolbar or content outside the measured frame jumped");
    assert(!gaps.length || Math.max(...gaps) - Math.min(...gaps) <= 1, "footer detached from rows");
    assert(mixed > 0 && frames.every(f => Math.max(...f.alpha) > 0.35), "missing crossfade or blank frame");
    assert(frames.every(f => f.first === first || (!f.focus && f.scroll === start.scroll)), "premature scroll or focus");
    if (hasBottom) {
      assert(end.focus && end.scroll > 0);
      assert(reduced ? steps === 2 : steps > 2, "wrong scroll behaviour");
      assert(frames.every((f,i) => i === 0 || f.scroll <= frames[i-1].scroll + 1), "scroll reversed");
    } else {
      assert(await button.evaluate(b => b === document.activeElement));
      assert.equal(steps, 1, "top navigation scrolled");
    }
    assert.equal(await rows.count(), Math.min(per, 201 - (target - 1) * per));
    assert.equal(await top.locator('[aria-current=page]:visible').innerText(), String(target));
    if (first === "AL-201") assert.equal(await bottom.count(), 0);
    const y = (await region.boundingBox()).y;
    const heights = new Set(frames.map(f => f.height)).size;
    if (first === "AL-201") assert(heights > 2, "missing height transition");
    return {target, reduced, first, frames:frames.length, mixed, shift, drift, heights, steps, focused:end.focus, cardTop:y};
  }

  try {
    for (const lang of ["en","sw"]) {
      for (const width of [1440,390,2560]) {
        const height = width === 390 ? 844 : width === 1440 ? 980 : 1440;
        await page.setViewportSize({width,height});
        const [, , , next, prev, label] = ranges[lang];
        for (const per of [10,25,50,100]) {
          await page.emulateMedia({reducedMotion:"no-preference"});
          await open(lang, per);
          const test = await inspect(lang, width, per);
          const button = (test.hasBottom ? bottom : top).getByRole("button", {name:next, exact:true});
          const screenshot = per === 25 && ((role === "owner" && lang === "en" && width === 1440) ||
            (role === "order_staff" && lang === "sw" && width === 390));
          if (screenshot) {
            await bottom.evaluate(n => n.scrollIntoView({block:"center", behavior:"instant"}));
            await page.waitForTimeout(500);
            await page.screenshot({path:out("bottom-" + width + ".jpg"), quality:88});
          }
          console.log(role,lang,width,per,test.hasBottom ? "bottom" : "top");
          if (screenshot) {
            await page.route("**/reorder/records?*", async r => {
              await new Promise(resolve => setTimeout(resolve, 450));
              await r.continue();
            }, {times:1});
          }
          const nav = await navigate(test, button, 2);
          proof.matrix.push({...test,...nav});
          if (per === 25) {
            const back = bottom.getByRole("button", {name:prev,exact:true});
            proof.transitions.push({role,lang,width,per,...await navigate(test, back, 1, true)});
            const last = bottom.getByRole("button", {name:label + " 9",exact:true});
            proof.transitions.push({role,lang,width,per,...await navigate(test, last, 9)});
            if (screenshot) {
              const previous = top.getByRole("button", {name:prev, exact:true});
              proof.matrix.at(-1).backFromLast = await navigate({...test,hasBottom:false}, previous, 8);
            }
          }
        }
        await open(lang, 10, "board");
        assert.equal(await page.locator("[data-pager]").count(), 0);
        assert.equal(await page.locator("[data-column] button").count(), 4);
        assert.equal(await rows.count(), 40);
        proof.board.push({role,lang,width});
      }
    }
    if (role === "owner") {
      await open("en",25);
      for (const width of [430,768,1024,1920,3440]) {
        await page.setViewportSize({width,height:width < 500 ? 844 : 1080});
        await page.waitForTimeout(350);
        proof.extraWidths.push(await inspect("en",width,25));
      }
      await page.setViewportSize({width:1440,height:1440});
      await open("en", 10);
      await bottom.waitFor({state:"detached"});
      await page.setViewportSize({width:1440,height:600});
      await bottom.waitFor();
      await page.setViewportSize({width:1440,height:1440});
      await bottom.waitFor({state:"detached"});
      proof.resize = "10 rows, 1440 to 600 to 1440 high, footer absent / present / absent";
      await open("en",25);
      const button = top.getByRole("button", {name:"Next",exact:true});
      proof.top = await navigate({per:25,hasBottom:false}, button, 2);
      const route = "**/reorder/records?*";
      await page.route(route, r => r.fulfill({status:503}),{times:1});
      await bottom.getByRole("button", {name:"Next",exact:true}).click();
      await page.locator("[data-results] [role=alert]").waitFor();
      assert.equal(await bottom.count(),0);
      assert.equal(await rows.count(),0);
      assert(!await region.evaluate(n => n === document.activeElement));
      await page.locator("[data-results] button").click();
      await page.locator('[data-results][aria-busy=false] [data-active=true] [data-sku="AL-051"]').waitFor();
      assert.equal(await rows.first().getAttribute("data-sku"),"AL-051");
      proof.retry = "503 showed an error, no bottom pager or result focus, retry loaded page 3";
    }
  } finally {
    await browser.close();
  }
}
assert.deepEqual(proof.errors,[]);
assert.equal(proof.matrix.length,48);
assert.equal(proof.board.length,12);
assert.equal(proof.transitions.length,24);
writeFileSync(out("bottom.json"), JSON.stringify(proof,null,2)+"\n");
