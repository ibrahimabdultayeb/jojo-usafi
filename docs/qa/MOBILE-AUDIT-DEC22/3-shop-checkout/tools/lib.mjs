// Mobile audit 3 (shop to checkout): shared Playwright helpers.
// LOCAL ONLY: every request that is not the local build (127.0.0.1:3403) or the
// local Supabase stack (127.0.0.1:54321) is aborted and logged, so nothing can
// reach the live site or the hosted database.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

export const BASE = "http://127.0.0.1:3403";
export const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");

export const OUT = process.env.AUDIT_OUT ?? join(process.env.TEMP ?? ".", "jojo-audit3");
export const EVIDENCE = new URL("../", import.meta.url); // docs/qa/MOBILE-AUDIT-DEC22/3-shop-checkout/
mkdirSync(OUT, { recursive: true });

export const SIZES = [
  [320, 568], [360, 640], [360, 800], [375, 667], [390, 844], [412, 915], [430, 932], [360, 560],
];
export const sw = (lang, path) => (lang === "sw" ? "/sw" + (path === "/" ? "" : path) : path);
export const wait = ms => new Promise(r => setTimeout(r, ms));

export async function launch() {
  return chromium.launch();
}

/** A phone: touch, mobile viewport rules, optional reduced motion. */
export async function phone(browser, [width, height], { reduced = false, cart = null, storage = {}, lang = "en", firstVisit = false } = {}) {
  if (!firstVisit) storage = { "jojo-usafi.locale.v1": lang, ...storage };
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    reducedMotion: reduced ? "reduce" : "no-preference", locale: "en-GB", timezoneId: "Africa/Dar_es_Salaam",
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  });
  const log = { blocked: [], console: [], pageErrors: [], failed: [] };
  await context.route("**/*", route => {
    const origin = new URL(route.request().url()).origin;
    if (origin === BASE || origin === DB || origin.startsWith("data:") || origin === "null") return route.continue();
    log.blocked.push(route.request().url());
    return route.abort();
  });
  await context.addInitScript(([cart, storage]) => {
    try {
      if (cart && !sessionStorage.getItem("__audit_seeded")) {
        localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
        sessionStorage.setItem("__audit_seeded", "1");
      }
      for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
    } catch {}
    // Layout shifts and largest paint, read later by audit().
    window.__shifts = [];
    window.__lcp = 0;
    try {
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.hadRecentInput) continue;
          window.__shifts.push({ value: e.value, t: Math.round(e.startTime), sources: (e.sources || []).map(s => {
            const n = s.node; if (!n || !n.nodeType) return "?";
            const el = n.nodeType === 1 ? n : n.parentElement;
            return el ? (el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : "")).slice(0, 90) : "?";
          }) });
        }
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver(list => { for (const e of list.getEntries()) window.__lcp = Math.round(e.startTime); })
        .observe({ type: "largest-contentful-paint", buffered: true });
    } catch {}
  }, [cart, storage]);
  const page = await context.newPage();
  page.on("console", msg => { if (msg.type() === "error" || msg.type() === "warning") log.console.push(`[${msg.type()}] ${msg.text().slice(0, 300)}`); });
  page.on("pageerror", err => log.pageErrors.push(String(err).slice(0, 300)));
  page.on("requestfailed", req => {
    const u = req.url();
    if (!log.blocked.includes(u)) log.failed.push(`${req.failure()?.errorText} ${u.slice(0, 160)}`);
  });
  page.audit = log;
  return page;
}

export async function go(page, path, { settle = 900 } = {}) {
  const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
  await page.evaluate(() => document.fonts.ready);
  await wait(settle);
  return res;
}

/** Tap like a thumb (touch events), after bringing the element into view. */
export async function tap(page, locator, { settle = 450 } = {}) {
  const el = typeof locator === "string" ? page.locator(locator).first() : locator;
  await el.scrollIntoViewIfNeeded();
  await el.tap();
  await wait(settle);
}

export async function shot(page, name, { full = false, dir = OUT } = {}) {
  const file = join(typeof dir === "string" ? dir : dir.pathname.replace(/^\/([A-Za-z]:)/, "$1"), name + ".png");
  mkdirSync(join(file, ".."), { recursive: true });
  await page.screenshot({ path: file, fullPage: full, scale: "css", animations: "allow" });
  return file;
}

/** Measure the current screen. Everything in CSS pixels. */
export async function audit(page) {
  return page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight;
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const rgba = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const style = el => getComputedStyle(el);
    const hiddenByAncestor = el => !!el.closest("[inert],[aria-hidden=true],[hidden]");
    const srOnly = el => { const r = el.getBoundingClientRect(); const s = style(el); return (r.width <= 2 && r.height <= 2) || s.clipPath === "inset(50%)" || s.clip === "rect(0px, 0px, 0px, 0px)"; };
    const visible = el => {
      if (!el.isConnected || hiddenByAncestor(el)) return false;
      const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
      let n = el; while (n && n !== document.documentElement) { const s = style(n); if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) < 0.05) return false; n = n.parentElement; }
      return true;
    };
    const name = el => {
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(c => !c.includes(":") && !c.includes("[")).slice(0, 3).join(".") : "";
      const text = (el.getAttribute("aria-label") || el.innerText || el.value || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 50);
      return `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls ? "." + cls : ""} "${text}"`;
    };
    const inView = r => r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    const doc = document.documentElement;
    const result = { vw, vh, url: location.pathname + location.search, scrollWidth: doc.scrollWidth, overflowX: doc.scrollWidth - vw, docHeight: doc.scrollHeight };

    // Elements poking past the right edge (only those not inside a horizontal scroller).
    result.pastEdge = [];
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.right <= vw + 1 || r.width < 1 || !visible(el)) continue;
      let clipped = false; let n = el.parentElement;
      while (n && n !== document.body) { const s = style(n); if (/(auto|scroll|hidden|clip)/.test(s.overflowX) && n.getBoundingClientRect().right <= vw + 1) { clipped = true; break; } n = n.parentElement; }
      if (!clipped && style(el).position !== "fixed") result.pastEdge.push(`${name(el)} right=${Math.round(r.right)}`);
    }
    result.pastEdge = result.pastEdge.slice(0, 8);

    // Tap targets.
    const targetSel = "a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=option],[role=radio],[role=checkbox],[role=switch],summary";
    result.smallTargets = [];
    for (const el of document.querySelectorAll(targetSel)) {
      if (!visible(el)) continue;
      let box = el;
      if (el.matches("input[type=checkbox],input[type=radio]")) box = el.closest("label") || el;
      if (srOnly(box)) continue;
      const r = box.getBoundingClientRect();
      if (r.width >= 43.5 && r.height >= 43.5) continue;
      const s = style(el);
      const inline = el.tagName === "A" && s.display === "inline" && !!el.closest("p,li,dd");
      result.smallTargets.push({ el: name(el), w: Math.round(r.width), h: Math.round(r.height), inline });
    }

    // Text size and contrast.
    result.smallText = []; result.lowContrast = [];
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode; if (!t.textContent.trim()) continue;
      const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
      if (["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName) || !visible(el) || srOnly(el) || el.closest("svg")) continue;
      const s = style(el); const size = parseFloat(s.fontSize);
      const text = t.textContent.replace(/\s+/g, " ").trim().slice(0, 40);
      if (size < 13.9) result.smallText.push({ el: name(el), size, text });
      // Effective background: first opaque ancestor colour (images/gradients mark unknown).
      let bg = null, n = el, unknown = false;
      while (n) { const ns = style(n); if (ns.backgroundImage !== "none" && !ns.backgroundImage.startsWith("linear-gradient(rgba(0, 0, 0, 0)")) { unknown = true; break; } const c = rgba(ns.backgroundColor); if (c[3] > 0.95) { bg = c; break; } n = n.parentElement; }
      if (unknown) continue;
      bg = bg || [255, 255, 255, 1];
      const fg = rgba(s.color); if (fg[3] < 0.95) continue;
      const large = size >= 24 || (size >= 18.6 && parseInt(s.fontWeight) >= 700);
      const cr = ratio(fg, bg);
      if (cr < (large ? 3 : 4.5)) result.lowContrast.push({ el: name(el), ratio: +cr.toFixed(2), size, fg: s.color, text });
    }
    result.smallText = result.smallText.slice(0, 25); result.lowContrast = result.lowContrast.slice(0, 25);

    // Form fields: font size (iOS zooms under 16px), keyboard type.
    result.fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea,select")].filter(visible).filter(el => !srOnly(el)).map(el => {
      const s = style(el); const r = el.getBoundingClientRect();
      return { el: name(el), type: el.type, inputmode: el.inputMode || "", autocomplete: el.autocomplete || "", font: parseFloat(s.fontSize), h: Math.round(r.height), w: Math.round(r.width) };
    });

    // Cut-off text: single-line truncation or overflow hidden that hides text.
    result.truncated = [];
    for (const el of document.body.querySelectorAll("*")) {
      if (!el.childNodes.length || ![...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) continue;
      if (!visible(el) || srOnly(el)) continue;
      const s = style(el);
      if ((s.overflowX !== "visible" || s.textOverflow === "ellipsis") && el.scrollWidth > el.clientWidth + 1) result.truncated.push(`${name(el)} ${el.scrollWidth}>${el.clientWidth}`);
      else if (s.webkitLineClamp && s.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1) result.truncated.push(`${name(el)} clamp ${s.webkitLineClamp}`);
    }
    result.truncated = result.truncated.slice(0, 15);

    // Fixed and sticky layers currently on screen.
    result.fixed = [];
    for (const el of document.body.querySelectorAll("*")) {
      const s = style(el); if (s.position !== "fixed" && s.position !== "sticky") continue;
      if (!visible(el)) continue; const r = el.getBoundingClientRect(); if (!inView(r) || r.height < 8) continue;
      result.fixed.push({ el: name(el).slice(0, 70), pos: s.position, top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) });
    }
    result.fixed = result.fixed.slice(0, 10);

    // Controls in view whose centre is covered by something else.
    result.covered = [];
    for (const el of document.querySelectorAll(targetSel)) {
      if (!visible(el) || srOnly(el)) continue; const r = el.getBoundingClientRect();
      if (!inView(r)) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > vw || y > vh) continue;
      const top = document.elementFromPoint(x, y);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !(el.labels && [...el.labels].some(l => l.contains(top))) && !(el.closest("label") && el.closest("label").contains(top)))
        result.covered.push(`${name(el)} under ${name(top).slice(0, 60)}`);
    }
    result.covered = result.covered.slice(0, 10);

    result.cls = +(window.__shifts || []).reduce((a, s) => a + s.value, 0).toFixed(4);
    result.shifts = (window.__shifts || []).filter(s => s.value > 0.005).slice(0, 6);
    result.lcp = window.__lcp;
    result.images = [...document.images].filter(i => { const r = i.getBoundingClientRect(); return inView(r) && r.width > 30; }).map(i => ({ src: i.currentSrc.replace(location.origin, "").slice(0, 110), natural: i.naturalWidth, shown: Math.round(i.getBoundingClientRect().width), complete: i.complete, loading: i.loading })).slice(0, 8);
    return result;
  });
}

export function save(name, data) {
  const file = join(OUT, name + ".json");
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 1));
  return file;
}
