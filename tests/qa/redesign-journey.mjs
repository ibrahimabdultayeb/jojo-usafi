#!/usr/bin/env node
/*
 * Start-to-finish check of the redesigned shop (one repeatable suite).
 *
 *   . ./scripts/dev/Use-LocalSupabase.ps1        (this terminal points at the LOCAL database)
 *   . ./tests/qa/local-server.ps1; Start-QaServer (production build on 127.0.0.1:3403)
 *   node tests/qa/redesign-journey.mjs [options]
 *   Stop-QaServer
 *
 * Options (all optional):
 *   --browsers=chromium,webkit   --sizes=320x568,...  (default: every size below)
 *   --only=journey,first-visit,back,refresh,rotation,offline,stock,full-cart,reduced,keyboard
 *   --workers=3   --out=docs/qa/REDESIGN-JOURNEY/run   --max-orders=60
 *
 * Safety: refuses to run unless the site is on 127.0.0.1, this shell's database is the local
 * one, and the running build's security header names only the local database. Every request
 * to any other host is blocked. Analytics posts are answered locally. Orders are placed on
 * the LOCAL database only and counted before and after.
 *
 * Reuses: the checkout steps of docs/qa/REDESIGN-CHECKOUT/checkout.test.mjs, the panel
 * selectors of docs/qa/REDESIGN-NAV/check.mjs, the paging hooks of docs/qa/REDESIGN-PAGING,
 * and the ink-centring measure of docs/qa/REDESIGN-PRODUCT/tools/centring.mjs.
 */
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------- options
const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const BASE = process.env.BASE ?? "http://127.0.0.1:3403";
const DB = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ALL_SIZES = ["320x568", "360x800", "390x844", "430x932", "844x390", "768x1024", "820x1180", "1024x768", "1440x900", "1920x1080"];
const SIZES = arg("sizes", ALL_SIZES.join(",")).split(",").map(s => s.split("x").map(Number));
const BROWSERS = arg("browsers", "chromium,webkit").split(",");
const ONLY = arg("only", "journey,first-visit,back,refresh,rotation,offline,stock,full-cart,reduced,keyboard").split(",");
const WORKERS = Number(arg("workers", "3"));
const OUT = path.resolve(arg("out", "docs/qa/REDESIGN-JOURNEY/run"));
const MAX_ORDERS = Number(arg("max-orders", "60"));
const PHONE = "0712000000";
const PRODUCT = "multix-multipurpose-detergent-lemon-fresh"; // 750ML + 5LT, well stocked
const SOLD_OUT = "ozone-liquid-laundry-detergent-ocean-breeze-5lt";
const LOW_STOCK = "flax-floor-disinfectant-pine-1lt";
mkdirSync(path.join(OUT, "shots"), { recursive: true });

// ---------------------------------------------------------------- safety gate
async function countOrders() {
  const r = await fetch(new URL("/rest/v1/orders?select=id", DB), {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, Prefer: "count=exact", Range: "0-0" }, redirect: "error",
  });
  if (!r.ok && r.status !== 206) throw Error(`cannot count local orders (${r.status})`);
  return Number(r.headers.get("content-range")?.split("/")[1]);
}
/** Orders placed by this suite's own shoppers since `since` (other local workers do not count). */
async function suiteOrders(since) {
  const names = ["Journey Shopper", "Offline Shopper", "Refresh Shopper"].map(n => `"${n}"`).join(",");
  const url = new URL(`/rest/v1/orders?select=order_number,customer_name,created_at&customer_name=in.(${names})&created_at=gte.${encodeURIComponent(since)}`, DB);
  const r = await fetch(url, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` }, redirect: "error" });
  return r.ok ? r.json() : [];
}
async function gate() {
  const base = new URL(BASE);
  if (base.protocol !== "http:" || base.hostname !== "127.0.0.1") throw Error(`BASE must be http://127.0.0.1:<port>, got ${BASE}`);
  if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(DB)) throw Error("this shell is not pointed at the local Supabase (run Use-LocalSupabase.ps1)");
  if (!SERVICE) throw Error("local service key missing (run Use-LocalSupabase.ps1)");
  const res = await fetch(BASE + "/", { redirect: "manual" });
  const csp = res.headers.get("content-security-policy") ?? "";
  if (!/(127\.0\.0\.1|localhost):54321/.test(csp)) throw Error("the running build is not configured for the local database (CSP)");
  if (/supabase\.co|supabase\.in/.test(csp)) throw Error("the running build names a hosted database; refusing");
  return countOrders();
}

// ---------------------------------------------------------------- findings
const findings = [];
const placed = [];
const stepLog = [];
const styleSeen = { buttons: new Map(), prices: new Map() };
let shotCount = 0;
function note(run, screen, check, detail, severity = "fail") {
  findings.push({ browser: run.browser, size: run.size, lang: run.lang, scenario: run.scenario, screen, check, detail, severity, url: run.page?.url().replace(BASE, "") });
}

// The per-screen audit, run inside the page. Returns { findings, buttons, prices }.
function audit(opts) {
  const out = [];
  const add = (check, detail, severity = "fail") => out.push({ check, detail, severity });
  const W = innerWidth, H = innerHeight;
  const vis = el => {
    if (!el.isConnected) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false;
      if (e.hasAttribute("inert") || e.getAttribute("aria-hidden") === "true") return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const name = el => {
    const id = el.id ? "#" + el.id : "";
    const cls = typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const text = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${id}${cls === "." ? "" : cls}${text ? ` "${text}"` : ""}`;
  };
  const modal = [...document.querySelectorAll("dialog[open], [aria-modal=true]")].find(vis);

  // 1. One bottom bar at a time.
  const bars = [...document.querySelectorAll("body *")].filter(el => {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" || !vis(el)) return false;
    const r = el.getBoundingClientRect();
    return r.bottom >= H - 2 && r.top > H * 0.55 && r.top < H - 4 && r.width >= W * 0.6 && r.height >= 40 && r.height < H * 0.45;
  }).filter((el, _, all) => !all.some(other => other !== el && other.contains(el)));
  if (bars.length > 1) add("one bottom bar", bars.map(name).join(" + "));
  const bar = bars[0]?.getBoundingClientRect();

  // 2. Nothing covered by a bar at the very end of the page (only when nothing is open).
  if (!modal && opts.atEnd && bar) {
    for (const el of document.querySelectorAll("main a[href], main button, main input, main select, main textarea, footer a[href], footer button")) {
      if (!vis(el) || bars[0].contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > bar.top + 2 && r.top < bar.bottom && r.top < H) { add("covered by the bottom bar", `${name(el)} at the end of the page`); break; }
    }
  }

  // 3. No sideways scroll.
  if (document.documentElement.scrollWidth > W + 1) {
    const wide = [...document.querySelectorAll("body *")].filter(el => vis(el) && el.getBoundingClientRect().right > W + 1)
      .filter(el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return false; } return true; })
      .slice(0, 2).map(name);
    add("sideways scroll", `page is ${document.documentElement.scrollWidth}px wide in ${W}px: ${wide.join(", ")}`);
  }

  // 4. Clipped text (cut by overflow or "…"), ignoring screen-reader-only text and scroll rows.
  const clipped = [];
  for (const el of document.querySelectorAll("body *")) {
    if (clipped.length >= 4) break;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2 || r.bottom < 0 || r.top > H || !vis(el)) continue;
    if (cs.clip !== "auto" || cs.clipPath.includes("inset(50%)")) continue;
    const hidX = ["hidden", "clip"].includes(cs.overflowX), hidY = ["hidden", "clip"].includes(cs.overflowY);
    const cutX = hidX && el.scrollWidth > el.clientWidth + 1, cutY = hidY && el.scrollHeight > el.clientHeight + 2;
    const ellipsis = cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1;
    if (cutX || cutY || ellipsis || (cs.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 2)) clipped.push(`${name(el)}${ellipsis ? " (…)" : ""}`);
  }
  if (clipped.length) add("clipped text", clipped.join("; "));

  // 5. 44px targets (touch screens): the area that actually answers a tap, probed around the centre.
  if (opts.touch) {
    const small = [];
    for (const el of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=option], [role=tab], summary")) {
      if (small.length >= 5) break;
      if (!vis(el) || el.disabled) continue;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > H || r.left < 0 || r.right > W) continue;
      if (r.width >= 43.5 && r.height >= 43.5) continue; // sub-pixel rounding of a 44px box
      // A checkbox or radio inside its label: the label and the control together are the target.
      if (el.labels?.length) {
        const all = [r, ...[...el.labels].map(l => l.getBoundingClientRect())];
        const w = Math.max(...all.map(b => b.right)) - Math.min(...all.map(b => b.left)), h = Math.max(...all.map(b => b.bottom)) - Math.min(...all.map(b => b.top));
        if (w >= 43.5 && h >= 43.5) continue;
      }
      const p = el.parentElement;
      if (el.tagName === "A" && p && getComputedStyle(el).display === "inline" && (p.textContent.trim().length > el.textContent.trim().length + 20)) continue; // a link inside a sentence
      // A control's own label (e.g. a checkbox inside a tappable row) is part of its target.
      const parts = [el, ...(el.labels ?? [])];
      const hits = (x, y) => x >= 0 && y >= 0 && x < W && y < H && document.elementsFromPoint(x, y).some(h => parts.some(p => p === h || p.contains(h)));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const okX = r.width >= 43.5 || (hits(cx - 21.5, cy) && hits(cx + 21.5, cy));
      const okY = r.height >= 43.5 || (hits(cx, cy - 21.5) && hits(cx, cy + 21.5));
      if (!okX || !okY) small.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    if (small.length) add("44px targets", small.join("; "));
  }

  // 6. Centred numbers and icons inside buttons (0.5px): icon-only and number-only buttons.
  const ctx = document.createElement("canvas").getContext("2d");
  const offCentre = [];
  for (const el of document.querySelectorAll("button, a[href], [role=button]")) {
    if (offCentre.length >= 5) break;
    if (!vis(el)) continue;
    const R = el.getBoundingClientRect();
    if (R.width > 120 || R.height > 90 || R.top < 0 || R.bottom > H) continue;
    const cs = getComputedStyle(el);
    const cx = R.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) + (R.width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 2;
    const cy = R.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + (R.height - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / 2;
    const svgs = [...el.querySelectorAll("svg")].filter(vis);
    const texts = [...el.querySelectorAll("*"), el].flatMap(n => [...n.childNodes].filter(c => c.nodeType === 3 && c.textContent.trim() && vis(n)));
    let box = null;
    if (svgs.length === 1 && !texts.length) box = svgs[0].getBoundingClientRect();
    else if (!svgs.length && texts.length === 1 && /^\d{1,3}$/.test(texts[0].textContent.trim())) {
      const node = texts[0], range = document.createRange();
      // A count badge pinned to a corner is meant to be off-centre.
      let pinned = false;
      for (let p = node.parentElement; p && p !== el; p = p.parentElement) if (getComputedStyle(p).position === "absolute") pinned = true;
      if (pinned) continue;
      const s = node.textContent.indexOf(node.textContent.trim());
      range.setStart(node, s); range.setEnd(node, s + node.textContent.trim().length);
      const rr = range.getClientRects()[0]; const pcs = getComputedStyle(node.parentElement);
      ctx.font = `${pcs.fontStyle} ${pcs.fontWeight} ${pcs.fontSize} ${pcs.fontFamily}`;
      const m = ctx.measureText(node.textContent.trim());
      if (rr) { const base = rr.top + m.fontBoundingBoxAscent; box = { left: rr.left - m.actualBoundingBoxLeft, right: rr.left + m.actualBoundingBoxRight, top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent }; }
    }
    if (!box) continue;
    const dx = (box.left + box.right) / 2 - cx, dy = (box.top + box.bottom) / 2 - cy;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) offCentre.push(`${name(el)} dx ${dx.toFixed(1)} dy ${dy.toFixed(1)}`);
  }
  if (offCentre.length) add("centred numbers and icons", offCentre.join("; "), "warn");

  // 7. No visible native select.
  const selects = [...document.querySelectorAll("select")].filter(el => vis(el) && getComputedStyle(el).clipPath === "none" && el.getBoundingClientRect().width > 4);
  if (selects.length) add("native select visible", selects.map(name).join("; "));

  // 8. Never "TSh".
  const tsh = document.body.innerText.match(/.{0,20}\bTSh\b.{0,20}/i);
  if (tsh) add('"TSh" on screen', tsh[0].trim());

  // 11. Layout shift since this screen began (Chromium; WebKit has no layout-shift API).
  if (Array.isArray(window.__cls)) {
    const since = window.__cls.filter(e => e.t >= (window.__screenStart ?? 0));
    const total = since.reduce((s, e) => s + e.v, 0);
    if (total > 0.1) add("layout shift", `${total.toFixed(3)} (${since.flatMap(e => e.src).slice(0, 3).join(", ")})`);
    else if (total > 0.02) add("layout shift", `${total.toFixed(3)} (${since.flatMap(e => e.src).slice(0, 3).join(", ")})`, "warn");
  }

  // 12. Styles of main buttons and prices, for the consistency summary.
  const buttons = [...document.querySelectorAll("button, a[href]")].filter(el => {
    if (!vis(el)) return false;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const bg = cs.backgroundColor;
    return r.height >= 44 && r.width >= 120 && parseFloat(cs.borderTopLeftRadius) >= 16 && bg !== "rgba(0, 0, 0, 0)" && !/^rgb\(255, 255, 255\)$/.test(bg) && el.textContent.trim();
  }).map(el => { const cs = getComputedStyle(el); return { sig: `${cs.backgroundColor} · ${Math.round(el.getBoundingClientRect().height)}px · ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily.split(",")[0]}`, label: el.textContent.trim().replace(/\s+/g, " ").slice(0, 30) }; });
  const prices = [...document.querySelectorAll("body *")].filter(el => vis(el) && /^TZS\s?[\d,]{3,}$/.test(el.textContent.trim().replace(/\s+/g, " ")) && ![...el.children].some(c => /^TZS\s?[\d,]{3,}$/.test(c.textContent.trim())))
    .map(el => { const num = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)) ? el : [...el.querySelectorAll("*")].find(c => /\d/.test(c.textContent) && !/TZS/.test(c.textContent)) ?? el; const cs = getComputedStyle(num); return { sig: `${cs.fontFamily.split(",")[0]} ${cs.fontWeight}`, label: el.textContent.trim().replace(/\s+/g, " ") }; });
  return { findings: out, buttons, prices, modal: !!modal };
}

// ---------------------------------------------------------------- one run (a browser page)
const browsers = {};
const initScript = () => {
  window.__cls = [];
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls.push({ t: e.startTime, v: e.value, src: (e.sources ?? []).map(s => s.node?.nodeName ? `${s.node.nodeName.toLowerCase()}${s.node.className && typeof s.node.className === "string" ? "." + s.node.className.split(" ")[0] : ""}` : "").filter(Boolean) });
    }).observe({ type: "layout-shift", buffered: true });
  } catch { window.__cls = null; }
};
async function openRun({ browser, size, lang = "en", scenario, reduce = false, firstVisit = false, cart = null }) {
  const [width, height] = size;
  const touch = width < 1024;
  const ctx = await browsers[browser].newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: reduce ? "reduce" : "no-preference", serviceWorkers: "block" });
  const local = [new URL(BASE).origin, new URL(DB).origin];
  await ctx.route("**/*", async route => {
    const u = new URL(route.request().url());
    if (u.protocol === "data:" || u.protocol === "blob:") return route.continue();
    if (u.pathname === "/api/events") return route.fulfill({ status: 204, body: "" });
    if (!local.includes(u.origin)) return route.abort();
    // WebKit only, local http only: the site's security header asks browsers to upgrade
    // requests to https. Chromium exempts 127.0.0.1; WebKit does not, so every style and
    // script would fail on this plain-http test server. The live site is https, where the
    // directive is right, so the test drops just that one directive from local pages.
    if (browser === "webkit" && route.request().resourceType() === "document") {
      const response = await route.fetch();
      const headers = { ...response.headers() };
      for (const key of Object.keys(headers)) if (key.toLowerCase() === "content-security-policy") headers[key] = headers[key].replace(/;?\s*upgrade-insecure-requests/, "");
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await ctx.addInitScript(initScript);
  if (!firstVisit) await ctx.addInitScript(({ lang, cart }) => {
    if (sessionStorage.getItem("qa.started")) return;
    sessionStorage.setItem("qa.started", "1");
    localStorage.setItem("jojo-usafi.locale.v1", lang);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    if (cart) localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
  }, { lang, cart });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const run = { browser, size: `${width}x${height}`, lang, scenario, touch, page, ctx, screens: 0, current: "start" };
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    const where = msg.location()?.url ?? "";
    if (where && !where.startsWith(BASE) && !where.startsWith(DB)) return; // blocked outside requests
    if (/Failed to load resource/.test(msg.text()) && /net::ERR_FAILED|ERR_BLOCKED/.test(msg.text())) return;
    // The test machine ran out of sockets (several browsers at once): not the site.
    if (/ERR_NO_BUFFER_SPACE|ERR_INSUFFICIENT_RESOURCES/.test(msg.text())) return note(run, run.current, "test machine", msg.text().slice(0, 120), "warn");
    note(run, run.current, "console error", msg.text().slice(0, 200));
  });
  page.on("pageerror", e => note(run, run.current, "console error", `uncaught: ${e.message.slice(0, 200)}`));
  run.tap = async locator => { const l = typeof locator === "string" ? page.locator(locator).first() : locator; await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); };
  run.goto = async p => { await page.goto(BASE + (run.lang === "sw" && !p.startsWith("/sw") ? "/sw" : "") + p, { waitUntil: "domcontentloaded" }); await run.settle(); };
  run.settle = async () => {
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'), null, { timeout: 6000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(350);
  };
  run.screen = async (name, { end = true, shot = false } = {}) => screen(run, name, { end, shot });
  return run;
}

async function screen(run, name, { end, shot }) {
  const { page } = run;
  run.current = name; run.screens++;
  stepLog.push(`${run.browser} ${run.size} ${run.lang} ${run.scenario}: ${name}`);
  const result = await page.evaluate(audit, { touch: run.touch, atEnd: false }).catch(e => ({ findings: [{ check: "audit failed", detail: e.message.slice(0, 120) }], buttons: [], prices: [] }));
  if (end && !result.modal) {
    const y = await page.evaluate(() => scrollY);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(450);
    const atEnd = await page.evaluate(audit, { touch: run.touch, atEnd: true }).catch(() => null);
    if (atEnd) for (const f of atEnd.findings) if (!result.findings.some(g => g.check === f.check)) result.findings.push({ ...f, detail: f.detail + " (scrolled to the end)" });
    await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
    await page.waitForTimeout(650); // let a page bar hand the bottom slot back (240ms slide)
  }
  for (const f of result.findings) note(run, name, f.check, f.detail, f.severity);
  for (const b of result.buttons) if (!styleSeen.buttons.has(b.sig)) styleSeen.buttons.set(b.sig, `${name} "${b.label}" (${run.size} ${run.browser})`);
  for (const p of result.prices) if (!styleSeen.prices.has(p.sig)) styleSeen.prices.set(p.sig, `${name} "${p.label}" (${run.size} ${run.browser})`);
  const failing = result.findings.filter(f => f.severity === "fail");
  if (shot || failing.length) {
    const file = `${String(++shotCount).padStart(3, "0")}-${run.browser}-${run.size}-${run.lang}-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`.slice(0, 120);
    await page.screenshot({ path: path.join(OUT, "shots", file), type: "jpeg", quality: 70 }).catch(() => {});
    if (result.findings.length) for (const f of findings.slice(-result.findings.length)) f.shot = file;
  }
  await page.evaluate(() => { window.__screenStart = performance.now(); }).catch(() => {});
}

// Pop-ups: the page behind must not move while it is open. A real wheel over the dimmed page
// where the browser supports it (not mobile WebKit), and the page's scroll lock in every case.
async function behindLocked(run, name) {
  const { page } = run;
  const locked = await page.evaluate(() => {
    const html = document.documentElement, body = document.body;
    const css = el => getComputedStyle(el);
    return [css(html).overflowY, css(body).overflowY].includes("hidden") || ["fixed"].includes(body.style.position) || html.style.overflow === "hidden";
  });
  if (!locked) note(run, name, "page behind a pop-up is not locked", "html/body still scroll while it is open");
  if (run.browser === "webkit" && run.touch) return;
  const before = await page.evaluate(() => scrollY);
  const vp = page.viewportSize();
  await page.mouse.move(8, Math.round(vp.height * 0.3));
  await page.mouse.wheel(0, 500).catch(() => {});
  await page.waitForTimeout(350);
  const after = await page.evaluate(() => scrollY);
  if (after !== before) note(run, name, "page behind a pop-up moved", `scrolled ${before} -> ${after}`);
}

// One step: never let one missing control stop the rest of the journey.
const TRACE = process.argv.includes("--trace");
async function step(run, name, fn) {
  run.current = name;
  try {
    await fn();
    if (TRACE) console.log(`  [${run.browser} ${run.size}] ${name}: ` + await run.page.evaluate(() => `${location.pathname}${location.search} y=${Math.round(scrollY)} slot=${document.documentElement.getAttribute("data-bottom-bar")} open=${[...document.querySelectorAll("dialog[open], [aria-modal=true], .slide-over-panel[data-settled]")].map(d => d.getAttribute("aria-label") || d.className.toString().split(" ")[0]).join(",") || "none"}`).catch(e => e.message));
  }
  catch (e) {
    note(run, name, "step failed", e.message.split("\n")[0].slice(0, 220));
    const file = `${String(++shotCount).padStart(3, "0")}-${run.browser}-${run.size}-${run.lang}-FAILED-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`.slice(0, 120);
    await run.page.screenshot({ path: path.join(OUT, "shots", file), type: "jpeg", quality: 70 }).catch(() => {});
    findings.at(-1).shot = file;
    await run.page.keyboard.press("Escape").catch(() => {});
  }
}

// ---------------------------------------------------------------- shared moves
const visible = (run, selector) => run.page.locator(selector).filter({ visible: true }).first();
/** The new Shop page (paging, per-row choice, one card per product) is not merged everywhere yet. */
async function newShop(run, name) {
  const yes = (await run.page.locator("[data-shop-grid], [role=group]:has([data-band])").count()) > 0;
  if (!yes) note(run, name, "waiting for the new Shop page", "this /shop has no paging, per-row choice or size chips on cards yet", "pending");
  return yes;
}
async function openPanel(run, anchor) {
  // A page bar (e.g. the product Add bar) can hold the bottom slot where the dock keeps Menu
  // and Cart; like a shopper, scroll back up until the control is there.
  if (!(await run.page.locator(`[data-qa-anchor="${anchor}"]`).filter({ visible: true }).count())) {
    await run.page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await run.page.waitForTimeout(600);
  }
  await run.tap(visible(run, `[data-qa-anchor="${anchor}"]`));
  await run.page.locator(anchor === "search-toggle" ? "form[data-open][aria-modal]" : ".slide-over-panel[data-settled]").first().waitFor();
  await run.page.waitForTimeout(500);
}
async function closePanel(run) {
  await run.page.keyboard.press("Escape");
  await run.page.waitForFunction(() => !document.querySelector("dialog[open], [aria-modal=true]") && !history.state?.jojoPanel, null, { timeout: 5000 }).catch(() => {});
  await run.page.waitForTimeout(250);
}
async function switchLanguage(run, to) {
  const { page } = run;
  // Laptops: the EN/SW switch is in the header. Touch screens: Menu → Language → the pop-up.
  const header = page.locator(`header [lang="${to}"]`).filter({ visible: true });
  if (!run.touch && (await header.count())) await run.tap(header.first());
  else if (run.touch || (await page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).count())) {
    await openPanel(run, "menu");
    await run.tap(visible(run, "[data-choose-language]"));
    await run.tap(visible(run, `[role=dialog] button[lang="${to}"]`));
  } else {
    await run.tap(visible(run, `header [lang="${to}"]`));
  }
  await page.waitForURL(u => (to === "sw") === u.pathname.startsWith("/sw"), { timeout: 10000 });
  run.lang = to;
  await run.settle();
  // Switching from the menu brings the menu back open in the new language (by design).
  if (await page.locator(".slide-over-panel[data-settled], dialog[open]").count()) await closePanel(run);
}
const cards = "[data-shop-grid] article, [data-qa=product-grid] article, section article";
async function checkoutAction(run) {
  const bar = run.page.locator("[data-checkout-bar] button").filter({ visible: true });
  if (await bar.count()) return bar.first();
  return run.page.locator('[data-qa-anchor="checkout-place-order"], #checkout-form button[type=submit]').filter({ visible: true }).first();
}
async function readyCheckout(run) {
  await run.page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1, null, { timeout: 12000 });
  await run.settle();
}

// ---------------------------------------------------------------- the shopper's journey
async function journey(run) {
  const { page } = run;
  await step(run, "home", async () => { await run.goto("/"); await run.screen("home", { shot: run.size === "390x844" }); });
  await step(run, "category tile", async () => {
    // Phones and tablets: the category tiles. Laptop Home (unchanged by design) has category links instead.
    const tiles = page.locator("[data-category-tile]").filter({ visible: true });
    const tile = (await tiles.count()) ? tiles.first() : page.locator('main a[href*="/shop?category="], header a[href*="/shop?category="]').filter({ visible: true }).first();
    await run.tap(tile);
    await page.waitForURL(/\/shop/);
    await run.settle();
    await run.screen("shop by category", { shot: run.size === "390x844" });
  });
  await step(run, "products per row", async () => {
    if (!/\/shop/.test(page.url())) await run.goto("/shop");
    if (!(await newShop(run, "shop, products per row"))) return;
    const density = page.locator("[role=group]:has([data-band]) button").filter({ visible: true });
    if (!(await density.count())) throw Error("no products-per-row control");
    await run.tap(density.first());
    await page.waitForTimeout(700);
    await run.screen("shop, products per row");
  });
  await step(run, "next page", async () => {
    if (!(await newShop(run, "shop page 2"))) return;
    const next = page.locator('section nav [rel="next"]').filter({ visible: true }).first();
    if (!(await next.count())) { await run.goto("/shop"); }
    await run.tap(page.locator('section nav [rel="next"]').filter({ visible: true }).first());
    await page.waitForURL(/page=2/);
    await run.settle();
    await run.screen("shop page 2");
  });
  await step(run, "filter", async () => {
    await run.tap(page.locator("[data-qa-anchor=shop-filters] button, [data-qa-anchor=shop-filters] a").filter({ visible: true }).first());
    await page.waitForTimeout(600);
    const sheet = page.locator("dialog[open], [aria-modal=true]").filter({ visible: true }).first();
    if (await sheet.count()) {
      await run.screen("filter sheet", { end: false });
      await behindLocked(run, "filter sheet");
      const option = sheet.locator('input[type=checkbox], input[type=radio], [role=option], [role=radio], [aria-pressed="false"]').filter({ visible: true });
      if (await option.count()) await run.tap(option.nth(Math.min(1, (await option.count()) - 1)));
      const apply = sheet.locator("button").filter({ hasText: /\d/ }).filter({ visible: true }).last();
      await run.tap((await apply.count()) ? apply : sheet.locator("button[type=submit]").first());
    }
    await run.settle();
    await run.screen("shop, filtered");
  });
  await step(run, "add from a card", async () => {
    if (!(await page.locator(cards).count())) await run.goto("/shop");
    const add = page.locator(cards).locator("button[aria-busy]").filter({ visible: true }).first();
    await run.tap(add);
    await page.waitForTimeout(700);
    await run.screen("card added");
  });
  await step(run, "change size on a card", async () => {
    if (!(await newShop(run, "card size changed"))) return;
    const card = page.locator(cards).filter({ has: page.locator("button[aria-pressed=false]") }).first();
    await run.tap(card.locator("button[aria-pressed=false]").first());
    await page.waitForTimeout(500);
    await run.screen("card size changed", { end: false });
  });
  await step(run, "product page", async () => {
    await run.goto(`/product/${PRODUCT}-5lt`);
    await run.screen("product", { shot: run.size === "390x844" });
  });
  await step(run, "quantity and Add", async () => {
    // If a card already put this size in the cart, the row is the cart stepper and the
    // button is View Cart: "+" adds one more and the drawer is not opened.
    const inCart = (await page.locator(".pdp-add-row").getAttribute("data-in-cart")) === "true";
    await run.tap(page.locator(".pdp-add-row > div:first-child > button").last());
    if (!inCart) await run.tap(page.locator(".pdp-add-row > button"));
    await page.waitForTimeout(700);
    await run.screen("product added");
  });
  await step(run, "menu", async () => {
    await openPanel(run, "menu");
    await run.screen("menu", { end: false });
    await behindLocked(run, "menu");
    await closePanel(run);
  });
  await step(run, "switch language midway", async () => {
    await switchLanguage(run, run.lang === "en" ? "sw" : "en");
    await run.screen("product in the other language");
  });
  await step(run, "search and add", async () => {
    if (await page.locator('[data-qa-anchor="search-toggle"]').filter({ visible: true }).count()) await openPanel(run, "search-toggle");
    else await run.tap(visible(run, '[data-qa-anchor="search"]'));
    const input = page.locator("form[data-open] input, [data-qa-anchor=search] input, input[type=search]").filter({ visible: true }).first();
    await input.fill("chap chap");
    await page.waitForTimeout(900);
    await run.screen("search results", { end: false });
    // Phones and tablets: a search sheet (a pop-up) with Add on each result. Laptops: a list of
    // suggestions under the header field (not a pop-up), each opening its product page.
    const quick = page.locator(".quick-product").filter({ visible: true });
    if (await quick.count()) {
      await behindLocked(run, "search results");
      await run.tap(quick.first().locator("button").first());
      await page.waitForTimeout(600);
      await closePanel(run);
    } else {
      await run.tap(page.locator('header a[href*="/product/"], [role=listbox] a[href*="/product/"], [role=option] a[href*="/product/"]').filter({ visible: true }).first());
      await page.waitForURL(/\/product\//);
      await run.settle();
      if ((await page.locator(".pdp-add-row").getAttribute("data-in-cart")) !== "true") await run.tap(page.locator(".pdp-add-row > button"));
      await page.waitForTimeout(600);
      await run.screen("product from search", { end: false });
    }
  });
  await step(run, "cart drawer", async () => {
    await openPanel(run, "cart");
    await run.screen("cart drawer", { end: false });
    await behindLocked(run, "cart drawer");
    await run.tap(page.locator('.slide-over-panel a[href$="/cart"]').filter({ visible: true }).first());
    await page.waitForURL(/\/cart$/);
    await run.settle();
    await run.screen("cart", { shot: run.size === "390x844" });
  });
  await step(run, "checkout with a mistake", async () => {
    const go = page.locator('[data-checkout-bar] a, main a[href$="/checkout"]').filter({ visible: true }).first();
    await run.tap(go);
    await readyCheckout(run);
    await page.fill("#fullName", "Journey Shopper");
    await page.fill("#phone", "0712");
    await run.tap(await checkoutAction(run));
    await page.waitForTimeout(600);
    const flagged = await page.locator("#phone[aria-invalid=true]").count();
    if (!flagged) note(run, "checkout details", "mistake not caught", "a 4-digit phone number was accepted");
    await run.screen("checkout, phone mistake", { end: false, shot: run.size === "390x844" });
    await page.fill("#phone", PHONE);
    // Phones and tablets: three steps, one action in the bottom bar. Laptops: one page whose
    // only action is Place Order, so it is not pressed until the "place order" step.
    const stepped = (await page.locator("[data-checkout-bar] button").filter({ visible: true }).count()) > 0;
    if (stepped) { await run.tap(await checkoutAction(run)); await page.waitForTimeout(600); }
    const options = page.locator("#zoneSlug-options [role=option]");
    if (!(await options.filter({ visible: true }).count())) await run.tap(page.locator("#zoneSlug"));
    await run.tap(options.filter({ visible: true }).first());
    await page.fill("#address", "Journey test street");
    await page.locator("#address").blur();
    await page.waitForFunction(() => !document.querySelector("#zoneSlug")?.disabled);
    await run.screen("checkout, delivery", { end: false });
    if (stepped) { await run.tap(await checkoutAction(run)); await page.waitForTimeout(800); }
    await run.screen("checkout, payment", { end: false });
  });
  await step(run, "place order", async () => {
    if (placed.length >= MAX_ORDERS) throw Error(`order cap of ${MAX_ORDERS} reached; not placing`);
    const action = await checkoutAction(run);
    await page.waitForFunction(el => !el.disabled, await action.elementHandle(), { timeout: 10000 });
    await run.tap(action);
    const number = page.locator('[data-qa-anchor="order-number"]');
    await number.waitFor({ timeout: 20000 });
    placed.push({ order: (await number.innerText()).trim(), run: `${run.browser} ${run.size} ${run.scenario}` });
    await run.settle();
    await run.screen("order received", { shot: run.size === "390x844" });
  });
  await step(run, "track order", async () => {
    await run.tap(page.locator('a[href*="/track-order?order="]').filter({ visible: true }).first());
    await page.waitForURL(/track-order/);
    await run.settle();
    // The result may already show (checkout remembered the phone); otherwise give the phone.
    const result = page.locator('[data-qa-anchor="track-result"]');
    if (!(await result.filter({ visible: true }).count())) {
      await page.locator("#phone").filter({ visible: true }).fill(PHONE);
      await run.tap(page.locator("form button[type=submit]").filter({ visible: true }).first());
    }
    await result.waitFor({ timeout: 12000 });
    await run.settle();
    await run.screen("track order result", { shot: run.size === "390x844" });
  });
  await step(run, "contact", async () => {
    if (run.touch || (await page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).count())) {
      await openPanel(run, "menu");
      await run.tap(page.locator('.slide-over-panel a[href$="/contact"]').filter({ visible: true }).first());
    } else await run.tap(page.locator('a[href$="/contact"]').filter({ visible: true }).first());
    await page.waitForURL(/\/contact/);
    await run.settle();
    await run.screen("contact", { shot: run.size === "390x844" });
  });
}

// ---------------------------------------------------------------- extra scenarios
async function firstVisit(run) {
  await step(run, "first visit language pop-up", async () => {
    await run.page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    const dialog = run.page.locator("[role=dialog][aria-modal=true]").filter({ visible: true }).first();
    await dialog.waitFor({ timeout: 8000 });
    await run.screen("language pop-up", { end: false, shot: true });
    await behindLocked(run, "language pop-up");
    await run.tap(dialog.locator('button[lang="sw"]'));
    await run.page.waitForURL(/\/sw/);
    run.lang = "sw";
    await run.settle();
    await run.screen("home after choosing Kiswahili");
  });
}
async function backEverywhere(run) {
  const { page } = run;
  const trail = ["/", "/shop", "/shop?page=2", `/product/${PRODUCT}-5lt`, "/cart", "/checkout", "/track-order", "/contact"];
  await step(run, "walk forward", async () => { for (const p of trail) await run.goto(p); });
  for (let i = trail.length - 2; i >= 0; i--) {
    await step(run, `Back to ${trail[i]}`, async () => {
      await page.goBack({ waitUntil: "domcontentloaded" });
      await run.settle();
      const want = trail[i].split("?")[0];
      const now = new URL(page.url()).pathname.replace(/^\/sw/, "") || "/";
      if (now !== want) note(run, `Back to ${trail[i]}`, "Back went somewhere else", `expected ${want}, got ${now}`);
      if (!(await page.locator("main").count())) note(run, `Back to ${trail[i]}`, "Back shows no page", page.url());
    });
  }
  await step(run, "Back closes a panel", async () => {
    await run.goto(`/product/${PRODUCT}-5lt`);
    const before = page.url();
    await openPanel(run, "menu");
    await page.goBack();
    await page.waitForTimeout(600);
    if (page.url() !== before || (await page.locator(".slide-over-panel[data-settled]").count())) note(run, "Back closes a panel", "Back did not just close the menu", page.url());
    await run.tap(page.locator("[data-pdp=frame] [data-pdp=zoom]").filter({ visible: true }).first()).catch(() => {});
    if (await page.locator("[role=dialog][aria-modal=true]").count()) {
      await page.goBack(); await page.waitForTimeout(500);
      if (page.url() !== before) note(run, "Back closes the zoom", "Back left the product page", page.url());
    }
  });
}
async function refreshEverywhere(run) {
  const { page } = run;
  await step(run, "refresh keeps shop page and per-row", async () => {
    await run.goto("/shop?page=2");
    const density = page.locator("[role=group]:has([data-band]) button").filter({ visible: true });
    if (await density.count()) await run.tap(density.last());
    await page.waitForTimeout(500);
    const pressed = await page.locator("[role=group]:has([data-band]) button[aria-pressed=true]").filter({ visible: true }).getAttribute("aria-label").catch(() => null);
    await page.reload({ waitUntil: "domcontentloaded" }); await run.settle();
    const after = await page.locator("[role=group]:has([data-band]) button[aria-pressed=true]").filter({ visible: true }).getAttribute("aria-label").catch(() => null);
    if (!/page=2/.test(page.url())) note(run, "refresh shop", "refresh lost the page", page.url());
    if (pressed !== after) note(run, "refresh shop", "refresh lost products per row", `${pressed} -> ${after}`);
    await run.screen("shop after refresh");
  });
  await step(run, "refresh keeps the cart and checkout details", async () => {
    await run.goto(`/product/${PRODUCT}-750ml`);
    await run.tap(page.locator(".pdp-add-row > button"));
    await page.waitForTimeout(500);
    await page.reload({ waitUntil: "domcontentloaded" }); await run.settle();
    if ((await page.locator(".pdp-add-row").getAttribute("data-in-cart")) !== "true") note(run, "refresh product", "refresh lost the cart", "");
    await run.goto("/checkout"); await readyCheckout(run);
    await page.fill("#fullName", "Refresh Shopper"); await page.fill("#phone", PHONE);
    await page.locator("#phone").blur(); await page.waitForTimeout(500);
    await page.reload({ waitUntil: "domcontentloaded" }); await readyCheckout(run);
    if ((await page.inputValue("#fullName")) !== "Refresh Shopper") note(run, "refresh checkout", "refresh lost checkout details", await page.inputValue("#fullName"));
    await run.screen("checkout after refresh", { end: false });
  });
}
async function rotation(run) {
  const { page } = run;
  for (const p of ["/", "/shop", `/product/${PRODUCT}-5lt`, "/cart", "/checkout"]) {
    await step(run, `rotate on ${p}`, async () => {
      await run.goto(p);
      await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(700);
      await run.screen(`${p} sideways`, { end: false });
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(700);
      await run.screen(`${p} upright again`, { end: false });
    });
  }
}
async function offline(run) {
  const { page, ctx } = run;
  await step(run, "connection lost on the shop", async () => {
    await run.goto("/shop");
    await ctx.setOffline(true);
    await run.tap(page.locator('section nav [rel="next"]').filter({ visible: true }).first()).catch(() => {});
    await page.waitForTimeout(2000);
    await run.screen("shop while offline", { end: false, shot: true });
    await ctx.setOffline(false);
    await page.waitForTimeout(1500);
    const retry = page.locator("button").filter({ hasText: /Try Again|Jaribu Tena/ }).filter({ visible: true });
    if (await retry.count()) await run.tap(retry.first());
    await run.settle();
    await run.screen("shop back online");
  });
  await step(run, "connection lost while placing an order", async () => {
    const start = await countOrders();
    await run.goto("/checkout"); await readyCheckout(run);
    await page.fill("#fullName", "Offline Shopper"); await page.fill("#phone", PHONE);
    await run.tap(await checkoutAction(run)); await page.waitForTimeout(600);
    const options = page.locator("#zoneSlug-options [role=option]");
    if (!(await options.filter({ visible: true }).count())) await run.tap(page.locator("#zoneSlug"));
    await run.tap(options.filter({ visible: true }).first());
    await page.fill("#address", "Offline test street"); await page.locator("#address").blur();
    await run.tap(await checkoutAction(run)); await page.waitForTimeout(800);
    await ctx.setOffline(true);
    await run.tap(await checkoutAction(run));
    await page.waitForTimeout(2500);
    await run.screen("placing an order offline", { end: false, shot: true });
    await ctx.setOffline(false);
    await page.waitForTimeout(2500);
    const recover = page.locator('[data-qa-anchor="checkout-recover"], [data-qa-anchor="checkout-place-order"]').filter({ visible: true });
    if (!(await page.locator('[data-qa-anchor="order-number"]').count()) && (await recover.count())) await run.tap(recover.first());
    await page.locator('[data-qa-anchor="order-number"]').waitFor({ timeout: 20000 });
    placed.push({ order: (await page.locator('[data-qa-anchor="order-number"]').innerText()).trim(), run: `${run.browser} ${run.size} offline` });
    const added = (await countOrders()) - start;
    if (added !== 1) note(run, "offline order", "order count after reconnecting", `${added} orders created (expected exactly 1)`);
    await run.screen("order received after reconnecting");
  });
}
async function stockStates(run) {
  const { page } = run;
  await step(run, "sold out", async () => {
    await run.goto(`/product/${SOLD_OUT}`);
    if (!(await page.locator(".pdp-actions > button:disabled, .pdp-add-row > button:disabled").count())) note(run, "sold out", "Add is not disabled for a sold-out size", "");
    await run.screen("sold-out product");
  });
  await step(run, "low stock", async () => {
    await run.goto(`/product/${LOW_STOCK}`);
    const plus = page.locator(".pdp-add-row > div:first-child > button").last();
    for (let i = 0; i < 8; i++) if (await plus.isEnabled()) await run.tap(plus);
    const qty = Number(await page.locator(".pdp-add-row input").inputValue());
    const shelf = await (await fetch(new URL(`/rest/v1/product_shelf?select=available&slug=eq.${LOW_STOCK}`, DB), { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } })).json();
    if (qty > shelf[0]?.available) note(run, "low stock", "quantity passes the stock", `${qty} > ${shelf[0]?.available}`);
    await run.screen("low-stock product");
  });
  await step(run, "stock on shop cards", async () => {
    await run.goto("/shop?q=ozone");
    await run.screen("shop with sold-out sizes");
  });
}
async function fullCart(run) {
  await step(run, "a full cart", async () => {
    await run.goto("/cart");
    await run.screen("full cart", { shot: true });
    await run.goto("/"); // on the cart page its checkout bar holds the slot where the dock keeps Cart
    await openPanel(run, "cart");
    await run.screen("full cart drawer", { end: false, shot: true });
    await closePanel(run);
    await run.goto("/checkout"); await readyCheckout(run);
    await run.screen("checkout with a full cart", { end: false });
  });
}
async function reducedMotion(run) {
  const { page } = run;
  const long = async name => {
    const slow = await page.evaluate(() => document.getAnimations().filter(a => {
      const t = a.effect?.getTiming?.(); const d = typeof t?.duration === "number" ? t.duration : 0;
      return d > 250 && a.playState === "running";
    }).map(a => `${a.animationName ?? a.transitionProperty ?? "animation"} ${Math.round(a.effect.getTiming().duration)}ms on ${a.effect.target?.className?.toString().split(" ")[0] ?? a.effect.target?.nodeName}`).slice(0, 3));
    if (slow.length) note(run, name, "reduced motion still animates", slow.join("; "));
  };
  await step(run, "reduced motion", async () => {
    await run.goto("/"); await long("home"); await run.screen("home, reduced motion", { end: false });
    await run.goto("/shop"); await run.tap(page.locator('section nav [rel="next"]').filter({ visible: true }).first()).catch(() => {}); await long("shop paging");
    await run.goto(`/product/${PRODUCT}-750ml`); await run.tap(page.locator(".pdp-chip").last()).catch(() => {}); await long("size change");
    if (await page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).count()) { await run.tap(visible(run, '[data-qa-anchor="menu"]')); await page.waitForTimeout(120); await long("menu opening"); await closePanel(run); }
  });
}
async function keyboardOnly(run) {
  const { page } = run;
  const tabTo = async (test, max = 160, back = false) => {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press(back ? "Shift+Tab" : "Tab");
      const hit = await page.evaluate(test);
      if (hit) return true;
    }
    return false;
  };
  const focusVisible = () => page.evaluate(() => {
    const el = document.activeElement; if (!el || el === document.body) return null;
    const cs = getComputedStyle(el);
    const shown = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
    return shown ? null : `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`;
  });
  await step(run, "keyboard: shop to cart", async () => {
    await run.goto("/shop");
    const missing = new Set();
    for (let i = 0; i < 25; i++) { await page.keyboard.press("Tab"); const m = await focusVisible(); if (m) missing.add(m); }
    if (missing.size) note(run, "keyboard focus", "no visible focus", [...missing].slice(0, 5).join("; "));
    if (!(await tabTo(() => !!document.activeElement?.closest("article") && document.activeElement.matches("button[aria-busy]")))) throw Error("could not reach a card's Add by Tab");
    await page.keyboard.press("Enter"); await page.waitForTimeout(600);
    // The header's cart button sits before the cards: go back with Shift+Tab.
    if (!(await tabTo(() => document.activeElement?.matches('[data-qa-anchor="cart"]'), 160, true))) throw Error("could not reach the cart button by Shift+Tab");
    await page.keyboard.press("Enter");
    await page.locator(".slide-over-panel[data-settled]").waitFor();
    const inside = await page.evaluate(() => !!document.activeElement?.closest(".slide-over-panel, dialog"));
    if (!inside) note(run, "keyboard cart", "focus did not move into the cart drawer", "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    const back = await page.evaluate(() => document.activeElement?.matches('[data-qa-anchor="cart"]'));
    if (!back) note(run, "keyboard cart", "focus did not return to the cart button", "");
    await run.screen("keyboard: after the cart drawer", { end: false });
  });
  await step(run, "keyboard: product size and Add", async () => {
    await run.goto(`/product/${PRODUCT}-750ml`);
    if (!(await tabTo(() => document.activeElement?.classList.contains("pdp-chip") && document.activeElement.getAttribute("aria-current") !== "true"))) throw Error("could not reach a size chip by Tab");
    await page.keyboard.press("Enter");
    await page.waitForURL(/-5lt$/);
    await run.settle();
    if (!(await tabTo(() => document.activeElement?.matches(".pdp-add-row > button")))) throw Error("could not reach Add To Cart by Tab");
    await page.keyboard.press("Enter"); await page.waitForTimeout(600);
    await run.screen("keyboard: product added", { end: false });
  });
}

// ---------------------------------------------------------------- main
const started = Date.now();
const startedIso = new Date(started - 1000).toISOString();
const ordersBefore = await gate();
console.log(`Local check passed: ${BASE} -> ${DB}. Local orders before: ${ordersBefore}.`);
for (const name of BROWSERS) browsers[name] = await { chromium, webkit }[name].launch();

const jobs = [];
const phoneCart = [{ sku: "EP01-A02", quantity: 1 }];
for (const browser of BROWSERS) {
  for (const size of SIZES) {
    const lang = (SIZES.indexOf(size) + BROWSERS.indexOf(browser)) % 2 ? "sw" : "en"; // alternate the starting language
    if (ONLY.includes("journey")) jobs.push({ browser, size, lang, scenario: "journey", fn: journey });
  }
  const phone = [390, 844], laptop = [1440, 900];
  if (ONLY.includes("first-visit")) for (const size of [phone, laptop]) jobs.push({ browser, size, scenario: "first-visit", firstVisit: true, fn: firstVisit });
  if (ONLY.includes("back")) jobs.push({ browser, size: phone, scenario: "back", cart: phoneCart, fn: backEverywhere });
  if (ONLY.includes("refresh")) jobs.push({ browser, size: phone, scenario: "refresh", fn: refreshEverywhere });
  if (ONLY.includes("rotation")) jobs.push({ browser, size: phone, scenario: "rotation", cart: phoneCart, fn: rotation });
  if (ONLY.includes("offline")) jobs.push({ browser, size: phone, scenario: "offline", cart: phoneCart, fn: offline });
  if (ONLY.includes("stock")) for (const size of [phone, laptop]) jobs.push({ browser, size, scenario: "stock", fn: stockStates });
  if (ONLY.includes("full-cart")) for (const size of [[320, 568], phone, laptop]) jobs.push({ browser, size, scenario: "full-cart", cart: "full", fn: fullCart });
  if (ONLY.includes("reduced")) for (const size of [phone, laptop]) jobs.push({ browser, size, scenario: "reduced", reduce: true, fn: reducedMotion });
  // WebKit leaves links out of the Tab order unless the user turns on a preference, so the
  // keyboard walk runs in Chromium (Edge/Chrome behave the same; Safari users rely on Option+Tab).
  if (ONLY.includes("keyboard") && browser === "chromium") jobs.push({ browser, size: laptop, scenario: "keyboard", fn: keyboardOnly });
}
// A full cart: the 16 best-stocked sizes, 2 of each, from the local shelf.
const shelf = await (await fetch(new URL("/rest/v1/product_shelf?select=sku,available,in_stock&in_stock=eq.true&order=available.desc&limit=16", DB), { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } })).json();
const full = shelf.map(p => ({ sku: p.sku, quantity: 2 }));

let next = 0;
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    const run = await openRun({ ...job, lang: job.lang ?? "en", cart: job.cart === "full" ? full : job.cart });
    const t0 = Date.now();
    try { await job.fn(run); } catch (e) { note(run, run.current, "scenario crashed", e.message.slice(0, 200)); }
    finally { await run.ctx.close().catch(() => {}); }
    console.log(`done ${job.browser} ${run.size} ${job.scenario} (${run.screens} screens, ${Math.round((Date.now() - t0) / 1000)}s)`);
    writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ findings, placed }, null, 1));
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));
for (const b of Object.values(browsers)) await b.close();

const ordersAfter = await countOrders();
const ours = await suiteOrders(startedIso);
const seen = new Set(placed.map(p => p.order));
const unseen = ours.filter(o => !seen.has(o.order_number));
for (const o of unseen) findings.push({ browser: "-", size: "-", lang: "-", scenario: "orders", screen: "order received", check: "order saved but not confirmed on screen", detail: `${o.order_number} (${o.customer_name}, ${o.created_at})`, severity: "fail" });
const summary = {
  base: BASE, database: DB, minutes: +((Date.now() - started) / 60000).toFixed(1),
  runs: jobs.length, screens: stepLog.length,
  ranPairs: jobs.map(j => `${j.browser}|${j.size.join("x")}|${j.scenario}`),
  orders: { before: ordersBefore, after: ordersAfter, placedBySuite: placed.length, createdBySuiteShoppers: ours.length, createdByAnyone: ordersAfter - ordersBefore, notConfirmed: unseen.map(o => o.order_number), numbers: placed },
  styles: { mainButtons: Object.fromEntries(styleSeen.buttons), prices: Object.fromEntries(styleSeen.prices) },
};
writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ summary, findings }, null, 1));
const byCheck = {};
for (const f of findings) byCheck[`${f.severity} · ${f.check}`] = (byCheck[`${f.severity} · ${f.check}`] ?? 0) + 1;
console.log(`\n${summary.runs} runs, ${summary.screens} screens in ${summary.minutes} min.`);
console.log(`Local orders: ${ordersBefore} -> ${ordersAfter}; by this suite's shoppers: ${ours.length}; confirmed on screen: ${placed.length}.`);
console.table(byCheck);
if (unseen.length) console.log(`WARNING: ${unseen.length} order(s) were saved without the suite seeing Order Received: ${unseen.map(o => o.order_number).join(", ")}`);
if (ordersAfter - ordersBefore !== ours.length) console.log(`Note: ${ordersAfter - ordersBefore - ours.length} other local order(s) appeared meanwhile (another worker on the shared local database).`);
process.exitCode = findings.some(f => f.severity === "fail") ? 1 : 0;
