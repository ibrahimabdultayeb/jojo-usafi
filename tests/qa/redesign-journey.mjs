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
 * The Shop (combined version): every products-per-row choice, products per page (Glide Select),
 * next page and the filter; every product card on those screens is measured against the owner's
 * card rules (photo never covered, size and price in one row, chips or one size button opening
 * Glide Select, full-width quantity bar below the price, rows aligned), and on each screen one
 * card's quantity bar is used by hand: 0 → 1 → 2 at the same point, change size, quantity
 * remembered per size, back to 0, sampled every frame for any change in height.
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
  // An "…" can come from an overflow too small for scrollWidth to show (0.2px), and WebKit reports
  // the cut width; so measure a free copy of the text in the same font against the box.
  const naturalWidth = el => {
    const cs = getComputedStyle(el), copy = document.createElement("span");
    Object.assign(copy.style, { position: "absolute", visibility: "hidden", whiteSpace: "nowrap", font: cs.font, letterSpacing: cs.letterSpacing, fontFeatureSettings: cs.fontFeatureSettings, fontVariantNumeric: cs.fontVariantNumeric, textTransform: cs.textTransform });
    copy.textContent = el.textContent; document.body.append(copy);
    const w = copy.getBoundingClientRect().width; copy.remove();
    return w;
  };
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
    // The exact (fractional) inner width: clientWidth is rounded to whole pixels.
    const room = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    const ellipsis = cs.textOverflow === "ellipsis" && (el.scrollWidth > el.clientWidth + 1
      || (el.children.length === 0 && cs.whiteSpace.includes("nowrap") && naturalWidth(el) > room + 0.01));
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
      // A link right beside a link to the same page (a card's photo and its name, at most 6px
      // apart, so a tap in between does nothing rather than something else) is one target.
      if (el.tagName === "A") {
        const href = el.getAttribute("href");
        const near = b => b.left <= r.right + 6 && b.right >= r.left - 6 && b.top <= r.bottom + 6 && b.bottom >= r.top - 6;
        const twins = [...document.querySelectorAll("a[href]")].filter(a => a !== el && a.getAttribute("href") === href && getComputedStyle(a).visibility !== "hidden").map(a => a.getBoundingClientRect()).filter(near);
        if (twins.length) {
          const all = [r, ...twins];
          const w = Math.max(...all.map(b => b.right)) - Math.min(...all.map(b => b.left)), h = Math.max(...all.map(b => b.bottom)) - Math.min(...all.map(b => b.top));
          if (w >= 43.5 && h >= 43.5) continue;
        }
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
    if (!vis(el) || el.getAttribute("role") === "combobox") continue; // a value beside a chevron is not centred by design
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

  // 9. The closed header search shows only the query behind the Shop results on screen.
  const q = (new URLSearchParams(location.search).get("q") ?? "").trim();
  for (const input of document.querySelectorAll("header input[type=search]")) {
    if (!vis(input) || document.activeElement === input || input.closest("[aria-modal=true], dialog[open], form[data-open]")) continue;
    if (input.value.trim() && input.value.trim() !== q) add("old search left in the header", `"${input.value.trim()}" on ${location.pathname}`);
  }

  // 10. Placeholders fit their field (no "…" cut).
  const cut = [];
  for (const input of document.querySelectorAll("input[placeholder], textarea[placeholder]")) {
    if (!vis(input) || input.value || !input.placeholder) continue;
    const cs = getComputedStyle(input), ps = getComputedStyle(input, "::placeholder");
    ctx.font = `${ps.fontStyle || cs.fontStyle} ${ps.fontWeight || cs.fontWeight} ${ps.fontSize || cs.fontSize} ${ps.fontFamily || cs.fontFamily}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = (ps.letterSpacing || cs.letterSpacing) === "normal" ? "0px" : (ps.letterSpacing || cs.letterSpacing);
    const room = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const need = ctx.measureText(input.placeholder).width;
    if (input.tagName === "INPUT" && need > room + 0.5) cut.push(`"${input.placeholder}" needs ${need.toFixed(0)}px, has ${room.toFixed(0)}px`);
  }
  if (cut.length) add("placeholder cut", cut.slice(0, 2).join("; "));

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
    // The browser's own report of the connection the offline scenario cut on purpose.
    if (/ERR_INTERNET_DISCONNECTED|network connection was lost|Could not connect to the server|WebKit encountered an internal error/i.test(msg.text()) && run.offline) return;
    // The test machine ran out of sockets (several browsers at once): not the site.
    if (/ERR_NO_BUFFER_SPACE|ERR_INSUFFICIENT_RESOURCES/.test(msg.text())) return note(run, run.current, "test machine", msg.text().slice(0, 120), "warn");
    note(run, run.current, "console error", msg.text().slice(0, 200));
  });
  page.on("pageerror", e => note(run, run.current, "console error", `uncaught: ${e.message.slice(0, 200)}`));
  run.tap = async locator => { const l = typeof locator === "string" ? page.locator(locator).first() : locator; await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); };
  // Tap a link and wait for the page it leads to. WebKit sometimes cancels the browser's own
  // navigation when the app's router takes over ("canceled by policy check"), so watch the
  // address instead of the navigation. A tap that leads nowhere is recorded, then tried once more.
  run.tapTo = async (locator, want, label) => {
    const at = () => want.test(page.url());
    const href = await locator.getAttribute("href").catch(() => null);
    await run.tap(locator);
    await page.waitForFunction(re => new RegExp(re).test(location.href), want.source, { timeout: 8000 }).catch(() => {});
    if (!at()) {
      note(run, run.current, "link tap did nothing", `${label ?? "link"} (${href}) still on ${page.url().replace(BASE, "")} 8s after the tap; tapped again`, "warn");
      tally.deadTaps.push(`${run.browser} ${run.size} ${label ?? href}`);
      await run.tap(locator).catch(() => {});
      await page.waitForFunction(re => new RegExp(re).test(location.href), want.source, { timeout: 12000 });
    }
    await run.settle();
  };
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
  const listOpen = await page.locator("[role=listbox]").filter({ visible: true }).count().catch(() => 0);
  if (!result.modal && !listOpen && (await page.locator(FAMILY).count().catch(() => 0))) {
    const before = findings.length;
    await checkCards(run, name);
    result.findings.push(...findings.slice(before)); // so the screenshot below is taken and linked
  }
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
    // The lock hides the overflow, or (WebKit with a classic scrollbar its width rules exclude)
    // keeps the scrollbar and holds the page; then the real wheel test below decides.
    const kept = html.style.overflowAnchor === "none" && innerWidth > html.clientWidth;
    return kept || [css(html).overflowY, css(body).overflowY].includes("hidden") || ["fixed"].includes(body.style.position) || html.style.overflow === "hidden";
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
    // Keep Playwright's reason (e.g. which element intercepts the tap), not just "Timeout".
    const why = e.message.split("\n").filter(l => /intercepts pointer events|not stable|not visible|outside of the viewport|detached/.test(l)).at(-1)?.trim();
    note(run, name, "step failed", (e.message.split("\n")[0].slice(0, 200) + (why ? ` · ${why.slice(0, 160)}` : "")));
    const file = `${String(++shotCount).padStart(3, "0")}-${run.browser}-${run.size}-${run.lang}-FAILED-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`.slice(0, 120);
    await run.page.screenshot({ path: path.join(OUT, "shots", file), type: "jpeg", quality: 70 }).catch(() => {});
    findings.at(-1).shot = file;
    await run.page.keyboard.press("Escape").catch(() => {});
  }
}

// ---------------------------------------------------------------- shared moves
const visible = (run, selector) => run.page.locator(selector).filter({ visible: true }).first();
/** The new Shop page (paging, per-row choice, one card per product). Merged: missing is a failure. */
async function newShop(run, name) {
  const yes = (await run.page.locator("[role=group]:has([data-band])").count()) > 0 && (await run.page.locator(FAMILY).count()) > 0;
  if (!yes) note(run, name, "new Shop page missing", "no per-row choice or product cards on this /shop");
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
  await page.waitForFunction(sw => sw === location.pathname.startsWith("/sw"), to === "sw", { timeout: 12000 });
  run.lang = to;
  await run.settle();
  // Switching from the menu brings the menu back open in the new language (by design).
  if (await page.locator(".slide-over-panel[data-settled], dialog[open]").count()) await closePanel(run);
}
async function checkoutAction(run) {
  const bar = run.page.locator("[data-checkout-bar] button").filter({ visible: true });
  if (await bar.count()) return bar.first();
  return run.page.locator('[data-qa-anchor="checkout-place-order"], #checkout-form button[type=submit]').filter({ visible: true }).first();
}
async function readyCheckout(run) {
  await run.page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1, null, { timeout: 12000 });
  await run.settle();
}

// ---------------------------------------------------------------- the Shop and its product cards
// The owner's card rules (brain/DESIGN.md, docs/qa/REDESIGN-CARD): nothing covers the photo; size
// and price share one row; size chips, or one size button opening Glide Select when chips do not
// fit; a full-width quantity bar below the price that keeps its height at 0, 1 and more; and the
// quantity is remembered per size.
const FAMILY = "article[data-family]";
const tally = { cards: 0, handTests: [], deadTaps: [] };
const PLUS = "button[aria-busy]:not([role])";

/** In the page: every product card on screen, measured against the card rules. */
function cardFacts() {
  const H = innerHeight;
  const vis = el => {
    if (!el?.isConnected) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const name = el => `${el.tagName.toLowerCase()}${(el.getAttribute("aria-label") || el.textContent || "").trim() ? ` "${(el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ").slice(0, 30)}"` : ""}`;
  // The ink of the text, not the 44px line boxes around it.
  const textBox = el => {
    const rs = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.textContent.trim() || !vis(n.parentElement) || n.parentElement.getBoundingClientRect().width <= 1.5) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      rs.push(...[...range.getClientRects()].filter(r => r.width > 0.5));
    }
    if (!rs.length) return null;
    return { left: Math.min(...rs.map(r => r.left)), right: Math.max(...rs.map(r => r.right)), top: Math.min(...rs.map(r => r.top)), bottom: Math.max(...rs.map(r => r.bottom)) };
  };
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const out = [], rows = [];
  let standby = 0;
  for (const a of document.querySelectorAll("article[data-family]")) {
    const r = a.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || !vis(a)) continue;
    const fail = (check, detail, severity = "fail") => out.push({ sku: a.dataset.sku, density: a.dataset.density, check, detail, severity });
    const photo = a.querySelector(":scope > a"), frame = photo?.lastElementChild;
    const plus = a.querySelector("button[aria-busy]:not([role])"), pill = plus?.parentElement, slot = pill?.parentElement;
    const amount = a.querySelector("[aria-live=polite]"), details = amount?.parentElement, body = details?.parentElement;
    if (!photo || !frame || !plus || !amount) { fail("card parts", "photo, price or quantity bar missing"); continue; }
    const P = photo.getBoundingClientRect(), S = slot.getBoundingClientRect(), D = details.getBoundingClientRect();
    rows.push({ top: r.top, h: r.height, slot: S.top - r.top, details: D.top - r.top, density: a.dataset.density, sku: a.dataset.sku });

    // 1. Nothing covers the photo: no card part over it, and what a tap meets on it is the photo.
    for (const [label, el] of [["quantity bar", slot], ["size and price", details], ["name", a.querySelector(":scope > div > a")]]) {
      if (el && overlap(P, el.getBoundingClientRect()) > 1) fail("card: photo covered", `${label} overlaps the photo by ${Math.round(overlap(P, el.getBoundingClientRect()))}px²`);
    }
    const F = frame.getBoundingClientRect();
    const covered = new Set();
    for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) {
      const x = F.left + F.width * i / 5, y = F.top + F.height * j / 5;
      if (y < 0 || y >= H) continue;
      const hit = document.elementFromPoint(x, y);
      if (!hit || photo.contains(hit)) continue;
      let chrome = false; // the header, dock or Shop bar passing over a scrolled card is page chrome
      for (let e = hit; e; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "fixed" || p === "sticky") { chrome = !a.contains(e); break; } }
      if (!chrome) covered.add(name(hit));
    }
    if (covered.size) fail("card: photo covered", [...covered].slice(0, 2).join(", "));
    const img = frame.querySelector("img"), tag = photo.firstElementChild;
    if (img && tag && vis(tag)) {
      const I = img.getBoundingClientRect(), clip = { left: Math.max(I.left, F.left), right: Math.min(I.right, F.right), top: Math.max(I.top, F.top), bottom: Math.min(I.bottom, F.bottom) };
      const T = tag.getBoundingClientRect();
      if (overlap(clip, T) > 0.25 * T.width * T.height) fail("card: label over the photo", `"${tag.textContent.trim()}" covers ${Math.round(100 * overlap(clip, T) / (T.width * T.height))}% of its box over the pack`, "warn");
    }

    // 2. Size control: chips, or one size button (Glide Select) when they do not fit. Never both.
    const group = details.querySelector("[role=group]");
    const linkChips = group ? group.querySelectorAll("a").length : 0;
    if (linkChips) { standby++; continue; } // not activated yet (far from the screen): server links
    const chips = group && vis(group) ? group : null;
    const picker = [...details.querySelectorAll("[role=combobox]")].find(vis) ?? null;
    const single = !group && !picker && details.firstElementChild !== amount ? details.firstElementChild : null;
    if (chips && picker) fail("card: size control", "chips and the size button both shown");
    const size = chips ?? picker ?? single;
    if (!size) { fail("card: size control", "no size shown"); continue; }
    if (chips) {
      if (chips.scrollWidth > chips.clientWidth + 1) fail("card: size chips do not fit", `${chips.scrollWidth}px of chips in ${chips.clientWidth}px (they scroll instead of using the size button)`);
      for (const c of chips.querySelectorAll("span")) if (c.scrollWidth > c.clientWidth + 1) fail("card: size chips do not fit", `"${c.textContent}" cut inside its chip`);
    }
    if (picker && picker.tagName !== "BUTTON") fail("card: size control", "size picker is not the Glide Select button");
    // The size button shows the whole size ("1500ML", never "1500…"), measured exactly.
    const label = picker && [...picker.querySelectorAll(".glide-select__label")].find(vis);
    if (label) {
      const cs = getComputedStyle(label), copy = document.createElement("span");
      Object.assign(copy.style, { position: "absolute", visibility: "hidden", whiteSpace: "nowrap", font: cs.font, letterSpacing: cs.letterSpacing });
      copy.textContent = label.textContent; document.body.append(copy);
      const need = copy.getBoundingClientRect().width; copy.remove();
      const room = label.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (need > room + 0.01) fail("card: size button cuts the size", `"${label.textContent.trim()}" needs ${need.toFixed(2)}px, has ${room.toFixed(2)}px (shows "…")`);
    }

    // 3. Size and price in one row, side by side, inside the card.
    const sb = textBox(size), pb = textBox(amount);
    if (!sb || !pb) fail("card: size and price", "size or price text not found");
    else {
      const dy = (sb.top + sb.bottom) / 2 - ((pb.top + pb.bottom) / 2);
      if (Math.abs(dy) > 4) fail("card: size and price not in one row", `${a.dataset.density}: centres ${dy.toFixed(1)}px apart`);
      if (sb.right > pb.left + 0.5) fail("card: size and price overlap", `size ends ${(sb.right - pb.left).toFixed(1)}px into the price`);
      if (pb.right > r.right + 0.5 || sb.left < r.left - 0.5) fail("card: size or price outside the card", `${Math.max(pb.right - r.right, r.left - sb.left).toFixed(1)}px`);
    }

    // 4. A full-width quantity bar, below the price, 44px tall.
    const cs = getComputedStyle(body), B = body.getBoundingClientRect();
    const left = B.left + parseFloat(cs.paddingLeft), width = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (S.width < width - 1 || Math.abs(S.left - left) > 1) fail("card: quantity bar not full width", `${S.width.toFixed(1)}px of ${width.toFixed(1)}px`);
    if (S.top < D.bottom - 1 || (pb && S.top < pb.bottom)) fail("card: quantity bar not below the price", `bar top ${Math.round(S.top - r.top)}px, price row ends ${Math.round(D.bottom - r.top)}px`);
    if (Math.abs(S.height - 44) > 0.5) fail("card: quantity bar height", `${S.height.toFixed(1)}px (44px expected)`);
    if (S.bottom > r.bottom + 0.5) fail("card: quantity bar outside the card", `${(S.bottom - r.bottom).toFixed(1)}px below`);
  }
  // 5. Cards in one row line up: same height, price row and bar.
  const groups = [];
  for (const c of rows) { const g = groups.find(g => Math.abs(g[0].top - c.top) < 1); if (g) g.push(c); else groups.push([c]); }
  for (const g of groups) {
    if (g.length < 2) continue;
    for (const k of ["h", "details", "slot"]) {
      const spread = Math.max(...g.map(c => c[k])) - Math.min(...g.map(c => c[k]));
      if (spread > 1) out.push({ sku: g.map(c => c.sku).join("/"), density: g[0].density, check: "card: row not aligned", detail: `${{ h: "card heights", details: "size and price rows", slot: "quantity bars" }[k]} differ by ${spread.toFixed(1)}px across ${g.length} cards`, severity: "fail" });
    }
  }
  return { out, cards: rows.length, standby };
}

/** Check the cards on screen now and record findings (once per screen and check). */
async function checkCards(run, screenName) {
  const res = await run.page.evaluate(cardFacts).catch(e => ({ out: [{ check: "card audit failed", detail: e.message.slice(0, 120), severity: "fail" }], cards: 0 }));
  const byCheck = new Map();
  for (const f of res.out) { const list = byCheck.get(f.check) ?? []; list.push(f); byCheck.set(f.check, list); }
  for (const [check, list] of byCheck) note(run, screenName, check, list.slice(0, 3).map(f => `${f.density} ${f.sku}: ${f.detail}`).join("; ") + (list.length > 3 ? ` (+${list.length - 3} more)` : ""), list[0].severity);
  tally.cards += res.cards;
  return res;
}
/** Scroll the whole result list, checking every card (each activates as it nears the screen). */
async function scanCards(run, screenName) {
  const { page } = run;
  const y0 = await page.evaluate(() => scrollY);
  const H = page.viewportSize().height;
  const end = await page.evaluate(sel => { const all = document.querySelectorAll(sel); return all.length ? all[all.length - 1].getBoundingClientRect().bottom + scrollY : 0; }, FAMILY);
  const before = findings.length;
  let checked = 0;
  for (let y = 0; y < end; y += Math.round(H * 0.7)) {
    await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
    await page.waitForTimeout(300);
    checked += (await checkCards(run, screenName)).cards;
  }
  // One finding per check for the whole scan.
  const added = findings.splice(before);
  const merged = new Map();
  for (const f of added) { const m = merged.get(f.check); if (m) m.detail = m.detail.length < 400 && !m.detail.includes(f.detail) ? m.detail + "; " + f.detail : m.detail; else merged.set(f.check, { ...f }); }
  findings.push(...merged.values());
  await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y0);
  return checked;
}

async function shopState(page) {
  return page.evaluate(sel => {
    const tools = document.querySelector("section > [role=group][aria-label]");
    const [from, to, total, pageNo, pages] = (tools?.getAttribute("aria-label").match(/\d+/g) ?? []).map(Number);
    const per = Number(document.querySelector("section > [role=group] [role=combobox]")?.getAttribute("aria-label").match(/\d+/g)?.at(-1));
    const cards = [...document.querySelectorAll(sel)];
    const first = cards[0]?.getBoundingClientRect();
    const perRow = first ? cards.filter(c => Math.abs(c.getBoundingClientRect().top - first.top) < 1).length : 0;
    return { from, to, total, page: pageNo, pages, per, cards: cards.length, perRow, first: cards[0]?.dataset.family, firstTop: first?.top ?? null, H: innerHeight, laptop: matchMedia("(min-width: 1024px)").matches };
  }, FAMILY);
}
async function waitShop(run) {
  await run.page.waitForFunction(() => !document.querySelector('.shop-results[aria-busy="true"], section [aria-busy="true"]:not(button)'), null, { timeout: 10000 }).catch(() => {});
  await run.settle();
  await run.page.waitForTimeout(650); // cards enter in up to 520ms + 300ms delay; grid moves 480ms
}
const rowButtons = run => run.page.locator("[role=group] [data-band] button").filter({ visible: true });

async function cardSnapshot(page, fam) {
  return page.evaluate(fam => {
    const a = document.querySelector(`article[data-family="${fam}"]`);
    const plus = a.querySelector("button[aria-busy]:not([role])"), pill = plus.parentElement, slot = pill.parentElement;
    const r = a.getBoundingClientRect(), s = slot.getBoundingClientRect(), p = a.firstElementChild.getBoundingClientRect();
    const count = pill.querySelector("span[aria-hidden=true]")?.textContent.trim();
    let lines = []; try { lines = JSON.parse(localStorage.getItem("jojo-usafi.cart.v1") || "[]"); } catch { /* empty */ }
    const stored = (Array.isArray(lines) ? lines : lines.lines ?? []).filter(l => l.sku === a.dataset.sku).reduce((n, l) => n + l.quantity, 0);
    const after = document.querySelector("footer")?.getBoundingClientRect().top ?? 0;
    return { sku: a.dataset.sku, density: a.dataset.density, open: pill.dataset.open === "true", shown: pill.dataset.open === "true" ? Number(count) : 0, stored, h: r.height, slotTop: s.top - r.top, slotH: s.height, photoH: p.height, below: after - r.top };
  }, fam);
}
/** Sample the card every frame while it animates (height, bar position, bar height, photo). */
async function sampleCard(page, fam, ms = 800) {
  await page.evaluate(({ fam, ms }) => {
    const a = document.querySelector(`article[data-family="${fam}"]`);
    const s = window.__cardSamples = [];
    const t0 = performance.now();
    const tick = () => {
      const r = a.getBoundingClientRect(), b = a.querySelector("button[aria-busy]:not([role])").parentElement.parentElement.getBoundingClientRect();
      s.push([r.height, b.top - r.top, b.height, a.firstElementChild.getBoundingClientRect().height]);
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { fam, ms });
}
const sampled = page => page.evaluate(() => {
  const s = window.__cardSamples ?? [];
  const spread = i => s.length ? Math.max(...s.map(x => x[i])) - Math.min(...s.map(x => x[i])) : 0;
  return { frames: s.length, h: spread(0), bar: spread(1), barH: spread(2), photo: spread(3) };
});
async function tapPoint(run, box) {
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  if (run.touch) await run.page.touchscreen.tap(x, y); else await run.page.mouse.click(x, y);
}
const centreOn = (page, fam) => page.evaluate(fam => document.querySelector(`article[data-family="${fam}"]`).scrollIntoView({ block: "center", behavior: "instant" }), fam);
const sizeLabel = card => card.evaluate(a =>
  a.querySelector("[role=group] button[aria-pressed=true]")?.getAttribute("aria-label").split(" · ")[0]
  ?? a.querySelector("[role=combobox]")?.getAttribute("aria-label").split(" · ").at(-1) ?? null);

/** Choose a size on a card (a chip, or the size button and its Glide Select list). Returns the label chosen. */
async function chooseSize(run, card, want, avoid) {
  const { page } = run;
  const chips = card.locator("[role=group] button").filter({ visible: true });
  if (await chips.count()) {
    for (let i = 0; i < await chips.count(); i++) {
      const label = (await chips.nth(i).getAttribute("aria-label")) ?? "";
      const [pack, out] = label.split(" · ");
      if ((want && pack !== want) || (!want && (pack === avoid || out))) continue;
      await run.tap(chips.nth(i));
      await page.waitForTimeout(350);
      return pack;
    }
    return null;
  }
  const picker = card.locator("[role=combobox]").filter({ visible: true }).first();
  if (!(await picker.count())) return null;
  await run.tap(picker);
  const list = page.locator("[role=listbox]").filter({ visible: true }).first();
  await list.waitFor({ timeout: 4000 });
  await page.waitForTimeout(450); // 180ms opening and the 380ms row entrance
  const options = list.locator("[role=option]");
  for (let i = 0; i < await options.count(); i++) {
    const pack = (await options.nth(i).locator(".glide-select__name").innerText()).trim();
    const out = await options.nth(i).locator(".glide-select__tag").count();
    if ((want && pack !== want) || (!want && (pack === avoid || out))) continue;
    await run.tap(options.nth(i));
    await page.waitForTimeout(450);
    return pack;
  }
  await closeList(run, "size list");
  return null;
}

/** A card of this kind ("chips" or "picker") with two sizes and nothing of it in the cart yet. */
async function pickCard(run, kind, skip = []) {
  const { page } = run;
  const fams = (await page.locator(FAMILY).evaluateAll(as => as.map(a => a.dataset.family))).filter(f => !skip.includes(f));
  const judge = fam => page.evaluate(({ fam, kind }) => {
      const a = document.querySelector(`article[data-family="${fam}"]`);
      const note = a.querySelector(":scope > a > span")?.dataset.note;
      if (note === "low" || note === "out") return "skip";
      const group = a.querySelector("[role=group]");
      if (group?.querySelector("a")) return "standby";
      const vis = el => el && el.getBoundingClientRect().width > 1 && getComputedStyle(el).display !== "none" && el.closest("[role=group], .glide-select") && getComputedStyle(el.closest("[role=group], .glide-select")).display !== "none";
      const chips = [...(group?.querySelectorAll("button") ?? [])];
      const chipsShown = chips.length > 1 && vis(chips[0]);
      const picker = a.querySelector("[role=combobox]");
      const pickerShown = !chipsShown && picker && vis(picker);
      if (kind === "chips" && (!chipsShown || chips.some(c => / · /.test(c.getAttribute("aria-label"))))) return "skip";
      if (kind === "picker" && !pickerShown) return "skip";
      let lines = []; try { lines = JSON.parse(localStorage.getItem("jojo-usafi.cart.v1") || "[]"); } catch { /* empty */ }
      return lines.some?.(l => l.sku === a.dataset.sku) ? "skip" : "ok";
    }, { fam, kind });
  for (const fam of fams) {
    let verdict = await judge(fam);
    if (verdict === "standby") { // far from the screen: bring it near so it activates, then look again
      await centreOn(page, fam);
      await page.waitForTimeout(450);
      verdict = await judge(fam);
    }
    if (verdict === "ok") return fam;
  }
  return null;
}

/** The quantity bar by hand: 0 → 1 → 2 at the same point, change size, remembered per size, back to 0. */
/** Close an open Glide Select list with Escape, as a keyboard user would, and make sure it closed. */
async function closeList(run, label) {
  const open = () => run.page.locator("[role=listbox]").filter({ visible: true }).count();
  await run.page.keyboard.press("Escape");
  await run.page.waitForFunction(() => ![...document.querySelectorAll("[role=listbox]")].some(l => l.getBoundingClientRect().height > 1), null, { timeout: 1500 }).catch(() => {});
  if (await open()) {
    const focus = await run.page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute("role") ?? ""}`);
    // Phones and tablets rarely have an Escape key; on a laptop it matters.
    note(run, run.current, "Escape did not close the list", `${label} opened by ${run.touch ? "tap" : "click"} stayed open (focus on ${focus})`, run.touch ? "warn" : "fail");
    await run.page.mouse.click(2, Math.round(run.page.viewportSize().height / 2)); // a tap beside it, like a shopper would
    await run.page.waitForTimeout(400);
  }
  await run.page.waitForTimeout(250);
}

/** The other sizes of a card that can be bought (chips read directly; the size list is opened and closed). */
async function otherSizes(run, card, current) {
  const chips = card.locator("[role=group] button").filter({ visible: true });
  if (await chips.count()) return (await chips.evaluateAll(bs => bs.map(b => b.getAttribute("aria-label").split(" · ")))).filter(([p, out]) => p !== current && !out).map(([p]) => p);
  const picker = card.locator("[role=combobox]").filter({ visible: true }).first();
  if (!(await picker.count())) return [];
  await run.tap(picker);
  const list = run.page.locator("[role=listbox]").filter({ visible: true }).first();
  await list.waitFor({ timeout: 4000 });
  await run.page.waitForTimeout(450);
  const packs = await list.locator("[role=option]").evaluateAll(os => os.filter(o => !o.querySelector(".glide-select__tag")).map(o => o.querySelector(".glide-select__name").textContent.trim()));
  await closeList(run, "size list");
  return packs.filter(p => p !== current);
}

async function cardQuantity(run, kind, screenName) {
  const { page } = run;
  let fam = null, card = null;
  const tried = [];
  for (let k = 0; k < 6 && !fam; k++) {
    const f = await pickCard(run, kind, tried);
    if (!f) break;
    tried.push(f);
    const c = page.locator(`article[data-family="${f}"]`);
    await centreOn(page, f);
    await page.waitForTimeout(400);
    if ((await otherSizes(run, c, await sizeLabel(c))).length) { fam = f; card = c; }
  }
  // Narrow cards use the size button instead of chips by design, so a missing kind is information.
  if (!fam) { note(run, screenName, "card kind not on this screen", `no ${kind} card with two sizes in stock here`, "info"); return false; }
  // Bring the card's bar (not the whole card) to the middle: on a landscape phone a centred
  // card's bar sits behind the bottom dock, where a shopper would scroll a little first.
  await page.evaluate(fam => document.querySelector(`article[data-family="${fam}"] button[aria-busy]:not([role])`).parentElement.parentElement.scrollIntoView({ block: "center", behavior: "instant" }), fam);
  await page.waitForTimeout(350);
  const clear = await page.evaluate(fam => {
    const slot = document.querySelector(`article[data-family="${fam}"] button[aria-busy]:not([role])`).parentElement.parentElement, r = slot.getBoundingClientRect();
    return slot.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }, fam);
  if (!clear) note(run, screenName, "card check skipped", "the quantity bar is under page chrome even when scrolled to the middle", "warn");
  const slot = card.locator(PLUS).locator("xpath=../..");
  const minus = card.locator(PLUS).locator("xpath=preceding-sibling::div[1]//button");
  const s0 = await cardSnapshot(page, fam);
  const A = await sizeLabel(card);
  const issues = [];
  const same = (label, s) => {
    if (Math.abs(s.h - s0.h) > 0.5 || Math.abs(s.slotTop - s0.slotTop) > 0.5 || Math.abs(s.slotH - s0.slotH) > 0.5 || Math.abs(s.photoH - s0.photoH) > 0.5)
      issues.push(`${label}: card ${s0.h.toFixed(1)} → ${s.h.toFixed(1)}px, bar at ${s0.slotTop.toFixed(1)} → ${s.slotTop.toFixed(1)}px, bar ${s0.slotH} → ${s.slotH}px`);
    if (Math.abs(s.below - s0.below) > 0.5) issues.push(`${label}: the page below moved ${(s.below - s0.below).toFixed(1)}px`);
  };
  const expect = (label, s, n) => { if (s.shown !== n || s.stored !== n) issues.push(`${label}: bar shows ${s.shown}, cart holds ${s.stored}, expected ${n}`); };
  const motion = async (label, act) => {
    await sampleCard(page, fam);
    await act();
    await page.waitForTimeout(850);
    const m = await sampled(page);
    if (m.h > 0.5 || m.bar > 0.5 || m.barH > 0.5 || m.photo > 0.5) issues.push(`${label}, during the motion (${m.frames} frames): card ${m.h.toFixed(1)}px, bar ${m.bar.toFixed(1)}px, bar height ${m.barH.toFixed(1)}px, photo ${m.photo.toFixed(1)}px`);
  };
  let s, B = null;
  try {
    // The same point twice: the plus stays under the thumb for repeated adds.
    const point = await slot.boundingBox();
    await motion("0 → 1", () => tapPoint(run, point));
    s = await cardSnapshot(page, fam); expect("first tap", s, 1); same("at 1", s);
    if (s.shown !== 1) throw Error(`the first tap on the bar did not add (bar shows ${s.shown}, cart ${s.stored})`);
    if (run.size === "390x844") await run.screen(`card at 1 (${s.density}, ${kind})`, { end: false, shot: true });
    await motion("1 → 2", () => tapPoint(run, point));
    s = await cardSnapshot(page, fam); expect("second tap at the same point", s, 2); same("at 2", s);
    B = await chooseSize(run, card, null, A);
    if (!B) issues.push(`could not choose a second size after ${A}`);
    else {
      s = await cardSnapshot(page, fam);
      if (s.sku === s0.sku) issues.push(`choosing ${B} did not change the card's size`);
      expect(`${B} chosen`, s, 0); same(`${B} chosen`, s);
      const again = await slot.boundingBox();
      await motion(`0 → 1 on ${B}`, () => tapPoint(run, again));
      s = await cardSnapshot(page, fam); expect(`${B} added`, s, 1); same(`${B} at 1`, s);
      if (run.size === "390x844") await run.screen(`card size changed (${s.density}, ${kind})`, { end: false, shot: true });
      await chooseSize(run, card, A);
      s = await cardSnapshot(page, fam); expect(`back to ${A} (remembered)`, s, 2); same(`back to ${A}`, s);
      await chooseSize(run, card, B);
      s = await cardSnapshot(page, fam); expect(`back to ${B} (remembered)`, s, 1);
      await motion(`1 → 0 on ${B}`, () => run.tap(minus.first()));
      s = await cardSnapshot(page, fam); expect(`${B} removed`, s, 0); same(`${B} back at 0`, s);
      await chooseSize(run, card, A);
    }
    // Leave the cart as it was: 2 → 1 → 0.
    await run.tap(minus.first()); await page.waitForTimeout(450);
    await motion("1 → 0", () => run.tap(minus.first()));
    s = await cardSnapshot(page, fam); expect(`${A} removed`, s, 0); same(`${A} back at 0`, s);
  } catch (e) {
    issues.push(`stopped: ${e.message.split("\n")[0].slice(0, 160)}`);
    const shot = `${String(++shotCount).padStart(3, "0")}-${run.browser}-${run.size}-${run.lang}-card-${kind}-stopped.jpg`;
    await page.screenshot({ path: path.join(OUT, "shots", shot), type: "jpeg", quality: 70 }).catch(() => {});
    issues.push(`picture ${shot}`);
  } finally {
    for (const i of issues) note(run, screenName, "card quantity", `${s0.density} ${kind} ${s0.sku} (${A}${B ? "/" + B : ""}): ${i}`);
    tally.handTests.push(`${run.browser} ${run.size} ${run.lang} ${s0.density} ${kind} ${s0.sku}${issues.length ? " ✗" : " ✓"}`);
  }
  return true;
}

// ---------------------------------------------------------------- the shopper's journey
async function journey(run) {
  const { page } = run;
  await step(run, "home", async () => { await run.goto("/"); await run.screen("home", { shot: run.size === "390x844" }); });
  await step(run, "category tile", async () => {
    // Phones and tablets: the category tiles. Laptop Home (unchanged by design) has category links instead.
    const tiles = page.locator("[data-category-tile]").filter({ visible: true });
    const tile = (await tiles.count()) ? tiles.first() : page.locator('main a[href*="/shop?category="], header a[href*="/shop?category="]').filter({ visible: true }).first();
    await run.tapTo(tile, /\/shop/, "category tile");
    await run.screen("shop by category", { shot: run.size === "390x844" });
  });
  await step(run, "products per row", async () => {
    // Every choice this screen offers: the columns, every card on the page against the card
    // rules, and the quantity bar by hand on one card each time. Then back to the default.
    await run.goto("/shop");
    if (!(await newShop(run, "shop, products per row"))) return;
    const buttons = rowButtons(run);
    const n = await buttons.count();
    if (n < 2) throw Error(`products-per-row control offers ${n} choice(s)`);
    const labels = await buttons.evaluateAll(bs => bs.map(b => Number(b.getAttribute("aria-label").match(/\d+/)[0])));
    const start = await buttons.evaluateAll(bs => bs.findIndex(b => b.getAttribute("aria-pressed") === "true"));
    // WebKit can exclude a classic scrollbar from the width used by CSS.
    const want = await page.evaluate(() => matchMedia("(min-width: 1024px)").matches ? [3, 4, 5]
      : matchMedia("(min-width: 600px)").matches ? [2, 3, 4] : [1, 2]);
    if (labels.join() !== want.join()) note(run, "shop, products per row", "per-row choices", `offers ${labels.join(", ")}; expected ${want.join(", ")}`, "warn");
    for (const i of [...labels.keys()].filter(i => i !== start).concat(start)) {
      if ((await rowButtons(run).nth(i).getAttribute("aria-pressed")) !== "true") await run.tap(rowButtons(run).nth(i));
      await waitShop(run);
      const st = await shopState(page);
      const name = `shop, ${labels[i]} per row`;
      if (st.perRow !== Math.min(labels[i], st.cards)) note(run, name, "products per row", `chose ${labels[i]} per row, the first row shows ${st.perRow}`);
      if (st.cards !== st.to - st.from + 1) note(run, name, "cards do not match the range", `${st.cards} cards for ${st.from}–${st.to}`);
      if ((await rowButtons(run).nth(i).getAttribute("aria-pressed")) !== "true") note(run, name, "per-row choice not shown as chosen", `${labels[i]}`);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await run.screen(name, { shot: run.size === "390x844" || run.size === "1440x900" || run.size === "320x568" });
      await scanCards(run, name);
      if (i !== start) await cardQuantity(run, (await pickCard(run, "chips")) ? "chips" : "picker", name);
    }
    const st = await shopState(page);
    const def = st.laptop ? 24 : 12;
    if (st.per !== def) note(run, "shop, default", "default products per page", `${st.per} per page; the owner set ${def} on ${st.laptop ? "laptops" : "phones and tablets"}`);
  });
  await step(run, "products per page", async () => {
    const trigger = page.locator("section > [role=group] [role=combobox]").filter({ visible: true }).first();
    const before = await shopState(page);
    const choose = async pick => {
      await run.tap(trigger);
      const list = page.locator("[role=listbox]").filter({ visible: true }).first();
      await list.waitFor({ timeout: 4000 });
      await page.waitForTimeout(450);
      // Each row holds a short number and the wording ("24" + "24 per page"): read the number once.
      const values = await list.locator("[role=option]").evaluateAll(os => os.map(o => ({ n: Number((o.querySelector(".glide-select__name span") ?? o).textContent.match(/\d+/)?.[0]), selected: o.getAttribute("aria-selected") === "true" })));
      const target = pick(values);
      return { values, target, go: async () => { await run.tap(list.locator("[role=option]").nth(target)); await waitShop(run); } };
    };
    const open = await choose(vs => { const at = vs.findIndex(v => v.selected); return at + 1 < vs.length ? at + 1 : at - 1; });
    await run.screen("per-page choice open", { end: false, shot: run.size === "390x844" });
    const chosen = open.values[open.target].n;
    await open.go();
    const st = await shopState(page);
    const name = `shop, ${chosen} per page`;
    if (st.per !== chosen) note(run, name, "products per page", `chose ${chosen}, the page says ${st.per}`);
    if (st.cards !== Math.min(chosen, st.total)) note(run, name, "products per page", `chose ${chosen}, ${st.cards} products shown of ${st.total}`);
    await run.screen(name);
    const back = await choose(vs => vs.findIndex(v => v.n === before.per));
    if (back.target < 0) { await page.keyboard.press("Escape"); throw Error(`${before.per} is not offered any more: ${back.values.map(v => v.n).join(", ")}`); }
    await back.go();
    if ((await shopState(page)).per !== before.per) note(run, "shop, per page restored", "products per page", `could not return to ${before.per}`);
  });
  await step(run, "next page", async () => {
    if (!(await newShop(run, "shop page 2"))) return;
    const next = () => page.locator('section nav [rel="next"]:not([aria-disabled])').filter({ visible: true }).first();
    if (!(await next().count())) await run.goto("/shop");
    const before = await shopState(page);
    await run.tapTo(next(), /page=2/, "Next page"); // by address: WebKit can cancel its own navigation when the router takes over
    await waitShop(run);
    const after = await shopState(page);
    if (after.page !== 2 || after.from !== before.to + 1) note(run, "shop page 2", "next page shows the wrong products", `${before.from}–${before.to} → ${after.from}–${after.to} (page ${after.page})`);
    if (after.first === before.first) note(run, "shop page 2", "next page shows the same products", "first card unchanged");
    if (after.cards !== after.to - after.from + 1) note(run, "shop page 2", "cards do not match the range", `${after.cards} cards for ${after.from}–${after.to}`);
    // The shopper lands where the new products start, not somewhere further down.
    if (after.firstTop === null || after.firstTop > after.H - 60 || after.firstTop < -200) note(run, "shop page 2", "next page lands away from its first products", `first product at ${Math.round(after.firstTop)}px on a ${after.H}px screen`);
    await run.screen("shop page 2", { shot: run.size === "390x844" });
  });
  await step(run, "filter", async () => {
    // Phones and tablets: Filter opens a sheet (choose a brand, then "Show N"). Laptops: the
    // sidebar's brand links.
    const before = await shopState(page);
    const trigger = page.locator("button.shop-sheet-trigger").filter({ visible: true });
    if (await trigger.count()) {
      await run.tap(trigger.first());
      const sheet = page.locator("dialog[open], [aria-modal=true]").filter({ visible: true }).first();
      await sheet.waitFor();
      await sheet.locator("label:has(input[type=checkbox])").first().waitFor({ timeout: 8000 });
      await page.waitForTimeout(400);
      await run.screen("filter sheet", { end: false, shot: run.size === "390x844" });
      await behindLocked(run, "filter sheet");
      await run.tap(sheet.locator("label:has(input[type=checkbox])").filter({ visible: true }).first());
      await page.waitForTimeout(300);
      await run.tap(sheet.locator("button").filter({ hasText: /\d/ }).filter({ visible: true }).last());
    } else {
      await run.tap(page.locator(".shop-side a[data-brand]").filter({ visible: true }).first());
    }
    await page.waitForURL(/brand=/, { timeout: 10000 });
    await waitShop(run);
    const after = await shopState(page);
    if (!(after.total < before.total) && !(after.first !== before.first)) note(run, "shop, filtered", "filter changed nothing", `${before.total} → ${after.total} products`);
    await run.screen("shop, filtered");
  });
  await step(run, "add from a card", async () => {
    if (!(await page.locator(FAMILY).count())) await run.goto("/shop");
    const add = page.locator(FAMILY).locator(`${PLUS}[aria-busy=false]:enabled`).filter({ visible: true }).first();
    const fam = await add.locator("xpath=ancestor::article[1]").getAttribute("data-family");
    await run.tap(add);
    await page.waitForTimeout(700);
    const s = await cardSnapshot(page, fam);
    if (s.shown !== 1 || s.stored !== 1) note(run, "card added", "card quantity", `after one tap the bar shows ${s.shown} and the cart holds ${s.stored}`);
    await run.screen("card added");
  });
  await step(run, "change size on a card", async () => {
    // Both kinds of size control at the default products per row.
    if (!(await newShop(run, "card size changed"))) await run.goto("/shop");
    let ran = 0;
    for (const kind of ["chips", "picker"]) {
      if (!(await pickCard(run, kind)) && !/\/shop$/.test(new URL(page.url()).pathname + new URL(page.url()).search)) await run.goto("/shop");
      if (await cardQuantity(run, kind, `card size and quantity (${kind})`)) ran++;
    }
    if (!ran) throw Error("no card with two sizes to change");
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
      await run.tapTo(page.locator('header a[href*="/product/"], [role=listbox] a[href*="/product/"], [role=option] a[href*="/product/"]').filter({ visible: true }).first(), /\/product\//, "search suggestion");
      if ((await page.locator(".pdp-add-row").getAttribute("data-in-cart")) !== "true") await run.tap(page.locator(".pdp-add-row > button"));
      await page.waitForTimeout(600);
      await run.screen("product from search", { end: false });
    }
  });
  await step(run, "cart drawer", async () => {
    await openPanel(run, "cart");
    await run.screen("cart drawer", { end: false });
    await behindLocked(run, "cart drawer");
    await run.tapTo(page.locator('.slide-over-panel a[href$="/cart"]').filter({ visible: true }).first(), /\/cart$/, "View Cart in the drawer");
    await run.screen("cart", { shot: run.size === "390x844" });
  });
  await step(run, "checkout with a mistake", async () => {
    const go = page.locator('[data-checkout-bar] a, main a[href$="/checkout"]').filter({ visible: true }).first();
    await run.tapTo(go, /\/checkout/, "Checkout on the cart page");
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
    await run.tapTo(page.locator('a[href*="/track-order?order="]').filter({ visible: true }).first(), /track-order/, "Track My Order");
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
      await run.tapTo(page.locator('.slide-over-panel a[href$="/contact"]').filter({ visible: true }).first(), /\/contact/, "Contact in the menu");
    } else await run.tapTo(page.locator('a[href$="/contact"]').filter({ visible: true }).first(), /\/contact/, "Contact");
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
    run.offline = true;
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
    // Count only this shopper's orders: other journeys place orders on the shared local database meanwhile.
    const since = new Date(Date.now() - 1000).toISOString();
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
    await page.waitForTimeout(1500);
    const mine = (await suiteOrders(since)).filter(o => o.customer_name === "Offline Shopper");
    if (mine.length !== 1) note(run, "offline order", "order count after reconnecting", `${mine.length} orders by the offline shopper (expected exactly 1): ${mine.map(o => o.order_number).join(", ")}`);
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
    // Cards open on a size in stock. Choose the sold-out size (marked in the chips or the size
    // list): the card must say so and its Add must be disabled.
    const { page } = run;
    let checked = false;
    for (const fam of await page.locator(FAMILY).evaluateAll(as => as.map(a => a.dataset.family))) {
      const card = page.locator(`article[data-family="${fam}"]`);
      await centreOn(page, fam); await page.waitForTimeout(400);
      let pack = null;
      const chips = card.locator("[role=group] button").filter({ visible: true });
      if (await chips.count()) {
        const out = (await chips.evaluateAll(bs => bs.map(b => b.getAttribute("aria-label")))).find(l => l.includes(" · "));
        if (out) pack = await chooseSize(run, card, out.split(" · ")[0]);
      } else if (await card.locator("[role=combobox]").filter({ visible: true }).count()) {
        await run.tap(card.locator("[role=combobox]").filter({ visible: true }).first());
        const list = page.locator("[role=listbox]").filter({ visible: true }).first();
        await list.waitFor({ timeout: 4000 }); await page.waitForTimeout(450);
        const out = list.locator("[role=option]").filter({ has: page.locator(".glide-select__tag") });
        if (await out.count()) { pack = (await out.first().locator(".glide-select__name").innerText()).trim(); await run.tap(out.first()); await page.waitForTimeout(450); }
        else await closeList(run, "size list");
      }
      if (!pack) continue;
      const state = await card.evaluate(a => ({ sku: a.dataset.sku, note: a.querySelector(":scope > a > span")?.dataset.note, tag: a.querySelector(":scope > a > span")?.textContent.trim(), disabled: a.querySelector("button[aria-busy]:not([role])").disabled }));
      if (!state.disabled) note(run, "shop with sold-out sizes", "sold-out size can be added from a card", `${state.sku} (${pack})`);
      if (state.note !== "out") note(run, "shop with sold-out sizes", "sold-out size not marked on the card", `${state.sku} (${pack}) shows "${state.tag}"`);
      await run.screen("card on a sold-out size", { end: false, shot: true });
      checked = true;
      break;
    }
    if (!checked) note(run, "shop with sold-out sizes", "sold-out size not found on any card", "no Ozone card offers a sold-out size", "warn");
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
    await page.waitForFunction(() => /page=2/.test(location.search), null, { timeout: 10000 }).catch(() => {}); await waitShop(run); // let page 2 arrive before leaving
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
  deadTaps: tally.deadTaps,
  cards: { measured: tally.cards, handTests: tally.handTests.length, handTestsPassed: tally.handTests.filter(t => t.endsWith("✓")).length, list: tally.handTests },
  ranPairs: jobs.map(j => `${j.browser}|${j.size.join("x")}|${j.scenario}`),
  orders: { before: ordersBefore, after: ordersAfter, placedBySuite: placed.length, createdBySuiteShoppers: ours.length, createdByAnyone: ordersAfter - ordersBefore, notConfirmed: unseen.map(o => o.order_number), numbers: placed },
  styles: { mainButtons: Object.fromEntries(styleSeen.buttons), prices: Object.fromEntries(styleSeen.prices) },
};
writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ summary, findings }, null, 1));
const byCheck = {};
for (const f of findings) byCheck[`${f.severity} · ${f.check}`] = (byCheck[`${f.severity} · ${f.check}`] ?? 0) + 1;
console.log(`\n${summary.runs} runs, ${summary.screens} screens in ${summary.minutes} min.`);
console.log(`Local orders: ${ordersBefore} -> ${ordersAfter}; by this suite's shoppers: ${ours.length}; confirmed on screen: ${placed.length}.`);
console.log(`Product cards measured: ${tally.cards}; quantity bars tested by hand: ${tally.handTests.length} (${summary.cards.handTestsPassed} clean).`);
console.table(byCheck);
if (unseen.length) console.log(`WARNING: ${unseen.length} order(s) were saved without the suite seeing Order Received: ${unseen.map(o => o.order_number).join(", ")}`);
if (ordersAfter - ordersBefore !== ours.length) console.log(`Note: ${ordersAfter - ordersBefore - ours.length} other local order(s) appeared meanwhile (another worker on the shared local database).`);
process.exitCode = findings.some(f => f.severity === "fail") ? 1 : 0;
