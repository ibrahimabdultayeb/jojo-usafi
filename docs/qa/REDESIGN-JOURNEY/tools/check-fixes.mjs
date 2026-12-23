#!/usr/bin/env node
/*
 * Checks for the two fixes of 23 December (local only: http://127.0.0.1:3403 + local Supabase).
 *   node docs/qa/REDESIGN-JOURNEY/tools/check-fixes.mjs [--browsers=chromium,webkit] [--only=panels,landing] [--out=dir]
 *
 * Panels (search, menu, cart) on Shop, scrolled down, at phone, landscape, tablet and laptop sizes
 * including 1024 and 1030 wide (WebKit's classic-scrollbar case):
 *   stays open · page behind locked (wheel, keys, a real drag on the scrollbar) · nothing moves
 *   sideways and no breakpoint flips while open · closing restores the page · Back closes it ·
 *   turning the screen with the menu open keeps it working.
 * Landing after Next on Shop page 2 (tap/click and keyboard):
 *   title never sliced or under a bar · range row and new products on screen · focus on the
 *   results row · no ring after a tap or click, a ring after a key · Back and rotation afterwards.
 */
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "http://127.0.0.1:3403", DB = "http://127.0.0.1:54321";
const arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const BROWSERS = arg("browsers", "chromium,webkit").split(",");
const ONLY = arg("only", "panels,landing").split(",");
const OUT = arg("out", "docs/qa/REDESIGN-JOURNEY/evidence-fixes");
mkdirSync(OUT, { recursive: true });
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) throw Error("run . ./scripts/dev/Use-LocalSupabase.ps1 first");

const results = [];
const record = (browser, size, lang, what, ok, detail = "") => {
  results.push({ browser, size, lang, what, ok, detail });
  if (!ok) console.log(`  ✗ ${browser} ${size} ${lang} ${what}: ${detail}`);
};

async function open(engine, name, [w, h], lang, { touch = w < 1024, path = "/shop" } = {}) {
  const ctx = await engine.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, serviceWorkers: "block" });
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
    if (![BASE, DB].includes(u.origin) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
    if (name === "webkit" && r.request().resourceType() === "document") {
      const res = await r.fetch(); const hd = { ...res.headers() };
      for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
      return r.fulfill({ response: res, headers: hd });
    }
    return r.continue();
  });
  await ctx.addInitScript(({ lang }) => {
    if (sessionStorage.getItem("qa")) return; sessionStorage.setItem("qa", "1");
    localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-A02", quantity: 1 }]));
  }, { lang });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message.slice(0, 120)));
  await page.goto(BASE + (lang === "sw" ? "/sw" : "") + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  // Tap where the control already is. Playwright's own tap()/click() first scrolls the page
  // "into view", even for a sticky header button already on screen, which would fake a jump.
  const act = async l => {
    const box = await l.boundingBox();
    const vp = page.viewportSize();
    if (box && box.y >= 0 && box.y + box.height <= vp.height && box.x >= 0 && box.x + box.width <= vp.width) {
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    } else if (touch) await l.tap(); else await l.click();
  };
  return { ctx, page, act, touch, errors };
}

/** Where things are, and which layout rules apply: any change while a panel is open is a jump or a flip. */
const layout = page => page.evaluate(() => {
  const left = sel => { const e = [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().width > 1); return e ? +e.getBoundingClientRect().left.toFixed(1) : null; };
  const card = [...document.querySelectorAll("article[data-family]")].find(a => { const r = a.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight; });
  return {
    logo: left("header .showroom-logo"), cart: left('[data-qa-anchor="cart"]'), card: card ? +card.getBoundingClientRect().left.toFixed(1) : null,
    cardWidth: card ? +card.getBoundingClientRect().width.toFixed(1) : null,
    below1024: matchMedia("(width < 1024px)").matches, below600: matchMedia("(width < 600px)").matches,
    trigger: (t => !!t && getComputedStyle(t).display !== "none")(document.querySelector(".nav-search-trigger")),
    scrollY: Math.round(scrollY), page: document.documentElement.clientWidth,
    rootStyle: document.documentElement.getAttribute("style") ?? "",
  };
});
const same = (a, b, ignore = []) => Object.keys(a).filter(k => ![...ignore, "scrollY", "rootStyle", "page"].includes(k)).filter(k => typeof a[k] === "number" ? Math.abs(a[k] - b[k]) > 0.5 : a[k] !== b[k]).map(k => `${k} ${a[k]} → ${b[k]}`);

const panels = {
  search: { open: async (s) => {
      const t = s.page.locator('[data-qa-anchor="search-toggle"]').filter({ visible: true });
      await s.act((await t.count()) ? t.first() : s.page.locator('header input[type=search]').filter({ visible: true }).first());
    },
    isOpen: page => page.evaluate(() => { const f = document.querySelector('[data-qa-anchor="search"]'); return !!f?.hasAttribute("data-open") && (f.getAttribute("aria-modal") === "true" || matchMedia("(width >= 1024px)").matches); }),
    ready: page => page.waitForFunction(() => document.querySelector('[data-qa-anchor="search"]')?.hasAttribute("data-open"), null, { timeout: 4000 }).catch(() => {}),
    modal: page => page.evaluate(() => document.querySelector('[data-qa-anchor="search"]')?.getAttribute("aria-modal") === "true") },
  menu: { open: s => s.act(s.page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).first()),
    isOpen: page => page.locator(".slide-over-panel").count().then(n => n > 0),
    ready: page => page.locator(".slide-over-panel[data-settled]").first().waitFor({ timeout: 4000 }).catch(() => {}), modal: () => true },
  cart: { open: s => s.act(s.page.locator('[data-qa-anchor="cart"]').filter({ visible: true }).first()),
    isOpen: page => page.locator(".slide-over-panel").count().then(n => n > 0),
    ready: page => page.locator(".slide-over-panel[data-settled]").first().waitFor({ timeout: 4000 }).catch(() => {}), modal: () => true },
};
/** Open a panel and let it finish arriving (busy machine), then give it time to close by itself if it would. */
const openPanel = async (s, p) => { await p.open(s); await p.ready(s.page); await s.page.waitForTimeout(600); };

async function panelChecks(engine, name, size, lang) {
  const tag = `${size.join("x")}`;
  for (const [panel, p] of Object.entries(panels)) {
    const s = await open(engine, name, size, lang);
    const { page } = s;
    // Scroll into the products so the sticky header, bar and dock are engaged.
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
    await page.waitForTimeout(700);
    // The phone header slides away on scroll down; bring it back like a shopper (scroll up a little).
    const control = panel === "search" ? '[data-qa-anchor="search-toggle"], header input[type=search]' : `[data-qa-anchor="${panel}"]`;
    const onScreen = () => page.locator(control).filter({ visible: true }).first().boundingBox().then(b => !!b && b.y >= 0 && b.y + b.height <= size[1]).catch(() => false);
    if (!(await onScreen())) { await page.evaluate(() => window.scrollBy({ top: -60, behavior: "instant" })); await page.waitForTimeout(700); }
    const before = await layout(page);
    await openPanel(s, p);
    const stillOpen = await p.isOpen(page);
    record(name, tag, lang, `${panel}: stays open`, stillOpen, stillOpen ? "" : "closed by itself after opening");
    if (!stillOpen) { await s.ctx.close(); continue; }
    const during = await layout(page);
    // The search sheet covers the header's own search button and cart button by design.
    const moved = same(before, during, panel === "search" ? ["trigger", "cart"] : []);
    record(name, tag, lang, `${panel}: nothing jumps, no breakpoint flips`, !moved.length, moved.join("; "));
    // Locked: wheel (mouse), keys, and a real drag on a classic scrollbar where there is one.
    const modal = await p.modal(page);
    if (modal) {
      const y0 = (await layout(page)).scrollY;
      if (!s.touch) { await page.mouse.move(8, Math.round(size[1] * 0.5)); await page.mouse.wheel(0, 600); await page.waitForTimeout(300); }
      await page.keyboard.press("PageDown"); await page.waitForTimeout(250);
      const bar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
      if (bar > 0 && !s.touch) {
        const x = size[0] - Math.ceil(bar / 2), yTop = 60;
        await page.mouse.move(x, yTop + 20); await page.mouse.down(); await page.mouse.move(x, yTop + 260, { steps: 6 }); await page.mouse.up();
        await page.waitForTimeout(300);
      }
      const y1 = (await layout(page)).scrollY;
      record(name, tag, lang, `${panel}: page behind stays put (wheel, keys${bar > 0 && !s.touch ? ", scrollbar drag" : ""})`, y1 === y0, `${y0} → ${y1}`);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);
    if (await p.isOpen(page)) { await page.goBack(); await page.waitForTimeout(800); }
    const after = await layout(page);
    const restored = same(before, after);
    record(name, tag, lang, `${panel}: closing restores the page`, !restored.length && after.scrollY === before.scrollY && after.rootStyle === before.rootStyle,
      [...restored, after.scrollY !== before.scrollY ? `scroll ${before.scrollY} → ${after.scrollY}` : "", after.rootStyle !== before.rootStyle ? `html style "${before.rootStyle}" → "${after.rootStyle}"` : ""].filter(Boolean).join("; "));
    // Back closes it without leaving the page.
    const url = page.url();
    if (!(await onScreen())) { await page.evaluate(() => window.scrollBy({ top: -60, behavior: "instant" })); await page.waitForTimeout(700); }
    await openPanel(s, p);
    if (await p.isOpen(page) && await p.modal(page)) {
      await page.goBack(); await page.waitForTimeout(900);
      const closed = !(await p.isOpen(page));
      record(name, tag, lang, `${panel}: Back closes it`, closed && page.url() === url, closed ? (page.url() === url ? "" : `left for ${page.url()}`) : "still open");
    }
    record(name, tag, lang, `${panel}: no page errors`, !s.errors.length, s.errors.join(" | "));
    await s.ctx.close();
  }
}

async function rotationCheck(engine, name, size, lang) {
  // Turn the screen with the menu open, then with the search sheet open: still usable, page behind
  // still locked, and after closing the page has the right layout for its new width (no leftover padding).
  for (const panel of ["menu", "search"]) {
    const s = await open(engine, name, size, lang);
    const { page } = s;
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" })); await page.waitForTimeout(600);
    if (!(await page.locator(`[data-qa-anchor="${panel === "menu" ? "menu" : "search-toggle"}"]`).filter({ visible: true }).count())) { await page.evaluate(() => window.scrollBy({ top: -60, behavior: "instant" })); await page.waitForTimeout(600); }
    await openPanel(s, panels[panel]);
    const y0 = (await layout(page)).scrollY;
    await page.setViewportSize({ width: size[1], height: size[0] }); await page.waitForTimeout(900);
    const turned = await panels[panel].isOpen(page);
    // Search is a sheet only below 1024 wide; turning across that width ends it, as on a laptop (existing design).
    const crosses = panel === "search" && (size[0] < 1024) !== (size[1] < 1024);
    record(name, `${size.join("x")}→${size[1]}x${size[0]}`, lang, crosses ? "turn across 1024 with search open (existing design: becomes the laptop field)" : `turn with ${panel} open: still open`,
      crosses || turned, turned ? "still open" : crosses ? "closed, as designed for laptop widths" : "closed");
    await page.keyboard.press("Escape"); await page.waitForTimeout(800);
    if (await panels[panel].isOpen(page)) { await page.goBack(); await page.waitForTimeout(800); }
    const now = await layout(page);
    const fresh = await page.evaluate(() => ({ below1024: innerWidth < 1024 }));
    record(name, `${size.join("x")}→${size[1]}x${size[0]}`, lang, `turn with ${panel} open: page right afterwards`,
      now.rootStyle === "" || !/padding|overflow/.test(now.rootStyle),
      `html style "${now.rootStyle}", scroll ${y0} → ${now.scrollY}, phone/tablet rule ${now.below1024} (window ${fresh.below1024 ? "<" : "≥"} 1024)`);
    record(name, `${size.join("x")}→${size[1]}x${size[0]}`, lang, `turn with ${panel} open: no page errors`, !s.errors.length, s.errors.join(" | "));
    await s.ctx.close();
  }
}

async function landingChecks(engine, name, size, lang, keyboard) {
  const s = await open(engine, name, size, lang, { touch: size[0] < 1024 && !keyboard });
  const { page } = s;
  const tag = `${size.join("x")}${keyboard ? " keyboard" : ""}`;
  // The bottom pager (on phones the only one; elsewhere the one a shopper reaches after reading).
  const next = page.locator('section > nav:last-of-type [rel="next"], section nav [rel="next"]').filter({ visible: true }).last();
  await next.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  if (keyboard) { await next.focus(); await page.keyboard.press("Enter"); } else await s.act(next);
  await page.waitForFunction(() => /page=2/.test(location.search));
  await page.waitForFunction(() => !document.querySelector('.shop-results[aria-busy="true"], section [aria-busy="true"]:not(button)'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const title = document.querySelector(".shop-title").getBoundingClientRect();
    const covers = [...document.querySelectorAll(".showroom-header, .shop-bar")].filter(e => ["sticky", "fixed"].includes(getComputedStyle(e).position)).map(e => e.getBoundingClientRect()).filter(r => r.height && r.bottom > title.top + 0.5 && r.top < title.bottom);
    const row = document.querySelector("section > [role=group]"), rr = row.getBoundingClientRect();
    const dock = document.querySelector('[data-qa="mobile-dock"]'); const floor = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect().top : innerHeight;
    const card = document.querySelector("article[data-family]").getBoundingClientRect();
    const active = document.activeElement, cs = getComputedStyle(active);
    // A ring: a visible outline, or any box-shadow layer with a colour and a spread above 0.
    const shadow = cs.boxShadow === "none" ? [] : cs.boxShadow.split(/,(?![^(]*\))/).map(x => x.trim());
    const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0)
      || shadow.some(x => !/^rgba\(0, 0, 0, 0\)|transparent/.test(x) && / [1-9]\d*(\.\d+)?px$/.test(x));
    // Nothing cut at the top either: the header is stuck at the top, or the page is at its very top.
    const headerTop = document.querySelector(".showroom-header").getBoundingClientRect().top;
    const sliver = headerTop > 0.5 && scrollY > 0.5;
    return { titleClear: (title.bottom <= 0 || !covers.length) && !sliver, title: [Math.round(title.top), Math.round(title.bottom), sliver ? `sliver above the header ${Math.round(headerTop)}px` : ""], rowOnScreen: rr.top >= 0 && rr.bottom <= floor, cardOnScreen: card.top < floor - 60 && card.bottom > 0,
      focusOnRow: active === row, ring, range: row.getAttribute("aria-label"), scrollY: Math.round(scrollY) };
  });
  record(name, tag, lang, "landing: title whole, nothing over it, nothing cut at the top", m.titleClear, `title at ${m.title.slice(0, 2).join("–")}px ${m.title[2]}`);
  record(name, tag, lang, "landing: range row and new products on screen", m.rowOnScreen && m.cardOnScreen, `row ${m.rowOnScreen}, first product ${m.cardOnScreen}`);
  record(name, tag, lang, "landing: focus moved to the results row", m.focusOnRow, m.focusOnRow ? "" : "focus elsewhere");
  record(name, tag, lang, keyboard ? "landing: focus ring shown for keyboard" : "landing: no focus ring after a tap/click", keyboard ? m.ring : !m.ring, `ring ${m.ring}`);
  if (!keyboard && (size[0] === 390 || size[0] === 1440)) await page.screenshot({ path: `${OUT}/landing-${name}-${size.join("x")}-${lang}.jpg`, type: "jpeg", quality: 75, clip: { x: 0, y: 0, width: size[0], height: Math.min(size[1], 460) } });
  if (keyboard) {
    // Then a key press on the row keeps the ring after a tap landing too: covered by the tap case below.
    await page.keyboard.press("Tab"); await page.waitForTimeout(200);
  } else {
    // After a tap landing, a key press on the row brings the ring back for keyboard use.
    await page.keyboard.press("Shift"); await page.waitForTimeout(150);
    const back = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a).boxShadow; return a.matches(":focus-visible") ? s.split(/,(?![^(]*\))/).some(x => !/rgba\(0, 0, 0, 0\)|transparent/.test(x) && / [1-9]\d*(\.\d+)?px$/.test(x.trim())) : null; });
    if (back !== null) record(name, tag, lang, "landing: a key press brings the ring back", back === true, `ring ${back}`);
  }
  // Back to page 1, then turn the screen on page 2 again.
  await page.goBack(); await page.waitForFunction(() => !/page=2/.test(location.search), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(900);
  const one = await page.evaluate(() => document.querySelector("section > [role=group]")?.getAttribute("aria-label") ?? "");
  record(name, tag, lang, "Back returns to page 1", /^1[–-]/.test(one), one);
  await page.goForward(); await page.waitForFunction(() => /page=2/.test(location.search), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(900);
  if (size[0] < 1024 && !keyboard) {
    // The Shop keeps the product being read (the one mid-screen) across a turn. A turn into the
    // laptop width also changes the page size (12 → 24), so the page number may change with it.
    const middle = () => page.evaluate(() => [...document.querySelectorAll("article[data-family]")].find(a => { const r = a.getBoundingClientRect(); return r.top <= innerHeight / 2 + 16 && r.bottom >= innerHeight / 2 - 16; })?.dataset.family ?? null);
    // Reading a little way down: by default 300px below the landing; --read-at=N reads from an absolute offset.
    const readAt = arg("read-at", "");
    await page.evaluate(y => y === "" ? window.scrollBy({ top: 300, behavior: "instant" }) : window.scrollTo({ top: Number(y), behavior: "instant" }), readAt);
    await page.waitForTimeout(500);
    const reading = await middle();
    // A turn into the laptop width fetches the 24-per-page slice, then places the product again:
    // give each turn time to settle, as a person would between turns.
    const settle = Number(arg("turn-wait", "3000"));
    await page.setViewportSize({ width: size[1], height: size[0] }); await page.waitForTimeout(settle);
    await page.setViewportSize({ width: size[0], height: size[1] }); await page.waitForTimeout(settle);
    const st = await page.evaluate(fam => {
      const a = fam && document.querySelector(`article[data-family="${fam}"]`), r = a?.getBoundingClientRect();
      return { range: document.querySelector("section > [role=group]")?.getAttribute("aria-label") ?? "", onScreen: !!r && r.bottom > 0 && r.top < innerHeight };
    }, reading);
    record(name, tag, lang, "turning the screen keeps the product being read on screen", !reading || st.onScreen, `${st.range} · product read before turning still on screen: ${st.onScreen}`);
  }
  record(name, tag, lang, "landing: no page errors", !s.errors.length, s.errors.join(" | "));
  await s.ctx.close();
}

const pick = list => { const want = arg("sizes", ""); return want ? list.filter(s => want.split(",").includes(s.join("x"))) : list; };
const PANEL_SIZES = pick([[320, 568], [390, 844], [844, 390], [768, 1024], [820, 1180], [1024, 768], [1030, 768], [1440, 900], [1920, 1080]]);
const LANDING_SIZES = pick([[320, 568], [390, 844], [430, 932], [844, 390], [768, 1024], [820, 1180], [1024, 768], [1440, 900], [1920, 1080]]);
for (const name of BROWSERS) {
  const engine = await { chromium, webkit }[name].launch();
  for (const lang of ["en", "sw"]) {
    if (ONLY.includes("panels")) {
      for (const size of PANEL_SIZES) await panelChecks(engine, name, size, lang);
      for (const size of [[390, 844], [820, 1180], [1024, 768]]) await rotationCheck(engine, name, size, lang);
    }
    if (ONLY.includes("landing")) {
      for (const size of LANDING_SIZES) await landingChecks(engine, name, size, lang, false);
      for (const size of [[1024, 768], [1440, 900], [390, 844]]) await landingChecks(engine, name, size, lang, true);
    }
    console.log(`done ${name} ${lang}: ${results.filter(r => r.browser === name && r.lang === lang).length} checks, ${results.filter(r => r.browser === name && r.lang === lang && !r.ok).length} failing`);
  }
  await engine.close();
}
const file = `${OUT}/check-fixes-${BROWSERS.join("-")}-${ONLY.join("-")}.json`;
writeFileSync(file, JSON.stringify({ when: new Date().toISOString(), passed: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok).length, results }, null, 1));
console.log(`\n${results.filter(r => r.ok).length} passed, ${results.filter(r => !r.ok).length} failed → ${file}`);
process.exitCode = results.some(r => !r.ok) ? 1 : 0;
