// REDESIGN-SUPPORT-PAGES: screenshots and measurements of the real Track Order and Contact pages.
//
// LOCAL ONLY: every request that is not the local build ([::1]:3407) or the local Supabase
// (127.0.0.1:54321) is aborted, and page-view beacons (/api/events) are dropped. Lookups use the
// LOCAL DEMO orders (read-only `stable` function). "Offline" fails only the lookup request, so the
// page's own no-connection answer shows. The report form is never sent (only empty submits).
//
//   . ./scripts/dev/Use-LocalSupabase.ps1
//   node docs/qa/REDESIGN-SUPPORT-PAGES/tools/capture.mjs [--sizes=390x844,...] [--langs=en,sw]
//        [--only=track-form,contact,...] [--out=dir] [--tag=no-numbers]
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

// Port 3407 (3403 belongs to another worker). [::1]: this build listens on all addresses, and the
// IPv6 loopback can never reach another worker's 127.0.0.1-only server. Override with SUPPORT_BASE.
const BASE = process.env.SUPPORT_BASE ?? "http://[::1]:3407";
const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");

const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const SIZES = arg("sizes", "320x568,360x800,390x844,430x932,844x390,768x1024,820x1180,1440x900").split(",").map(s => s.split("x").map(Number));
const LANGS = arg("langs", "en,sw").split(",");
const ONLY = arg("only", "") ? new Set(arg("only", "").split(",")) : null;
const TAG = arg("tag", "default");
const OUT = arg("out", join(tmpdir(), "jojo-support", "real", TAG));
mkdirSync(OUT, { recursive: true });

/** Local DEMO orders, one per state (customer_name 'DEMO …'). */
const ORDERS = {
  preparing: ["JU-900251", "0700 000 007"],
  new: ["JU-900255", "0700 000 007"],
  out_for_delivery: ["JU-900240", "0700 000 009"],
  completed: ["JU-900005", "0700 000 005"],
  cancelled: ["JU-900172", "0700 000 012"],
  delivery_failed: ["JU-900008", "0700 000 008"],
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const path = (lang, p) => (lang === "sw" ? "/sw" + p : p);

async function open(browser, [width, height], lang, { offline = false, session = {}, reduced = true } = {}) {
  const phone = width < 1024;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone,
    reducedMotion: reduced ? "reduce" : "no-preference", locale: "en-GB", timezoneId: "Africa/Dar_es_Salaam",
  });
  const blocked = [];
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === BASE && url.pathname === "/api/events") return route.abort();
    if (offline && url.origin === BASE && request.method() === "POST" && request.headers()["next-action"]) return route.abort("internetdisconnected");
    if (url.origin === BASE || url.origin === DB || url.protocol === "data:") return route.continue();
    blocked.push(url.href);
    return route.abort();
  });
  await context.addInitScript(([lang, session]) => {
    try {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      for (const [k, v] of Object.entries(session)) sessionStorage.setItem(k, v);
    } catch {}
  }, [lang, session]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
  return { context, page, blocked, errors };
}

async function go(page, url, settle = 900) {
  await page.goto(BASE + url, { waitUntil: "load", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await wait(settle);
}

async function lookUp(page, [number, phone]) {
  await page.fill("#order-number", number);
  await page.fill("#phone", phone);
  // Like a person: leave the field, scroll the button clear of the bottom bar, then tap it.
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  const button = page.locator("form button[type=submit]").first();
  await button.evaluate(el => el.scrollIntoView({ block: "center" }));
  await wait(300);
  await button.click();
  // A result, a lookup answer (not found / offline), or the page's own field message (bad phone).
  await page.waitForFunction(() => document.querySelector("[data-qa-anchor=track-result], #track-error, #track-phone-error, #track-order-error"), null, { timeout: 20000 });
  await wait(700);
}

/** What the redesign rules can measure on screen. */
async function measure(page) {
  return page.evaluate(() => {
    const vw = innerWidth;
    const root = document.querySelector(".sp-page") ?? document.querySelector("main");
    const visible = el => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return false;
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.display === "none" || s.visibility === "hidden") return false;
      }
      return !el.closest(".sr-only");
    };
    const sizes = new Set(), weights = new Set(), families = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (!walker.currentNode.textContent.trim() || !el || !visible(el) || el.closest("svg")) continue;
      const s = getComputedStyle(el);
      sizes.add(parseFloat(s.fontSize)); weights.add(Number(s.fontWeight)); families.add(s.fontFamily.split(",")[0].replace(/"/g, ""));
    }
    const small = [];
    for (const el of root.querySelectorAll("a[href],button,input:not([type=hidden]),textarea,select,[role=radio]")) {
      if (!visible(el)) continue;
      let box = el;
      if (el.matches("input[type=radio]")) box = el.closest("label") ?? el;
      const r = box.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) small.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    const pastEdge = [...root.querySelectorAll("*")].filter(el => visible(el) && el.getBoundingClientRect().right > vw + 1).map(el => el.tagName.toLowerCase() + "." + String(el.className).split(" ")[0]).slice(0, 5);
    const active = document.activeElement;
    return {
      overflowX: document.documentElement.scrollWidth - vw,
      sizes: [...sizes].sort((a, b) => a - b), weights: [...weights].sort((a, b) => a - b), families: [...families],
      smallTargets: small.slice(0, 8), pastEdge,
      focus: active && active !== document.body ? `${active.tagName.toLowerCase()}${active.id ? "#" + active.id : ""} "${(active.textContent || active.getAttribute("aria-label") || "").trim().slice(0, 40)}"` : "body",
      tsh: /\btshs?\b/i.test(document.body.innerText),
      breadcrumb: !!(document.querySelector(".storefront-breadcrumbs") && visible(document.querySelector(".storefront-breadcrumbs"))),
      titleAlign: getComputedStyle(document.querySelector("h1")).textAlign,
      titleSize: parseFloat(getComputedStyle(document.querySelector("h1")).fontSize),
    };
  });
}

const results = [];
const want = name => !ONLY || ONLY.has(name) || [...ONLY].some(o => name.startsWith(o + "-") || name.startsWith(o));
const browser = await chromium.launch();
try {
  for (const lang of LANGS) for (const size of SIZES) {
    const [W, H] = size;
    const tag = `${lang}-${W}x${H}`;
    const shotFull = async (page, name, extra = {}) => {
      const file = join(OUT, tag, `${name}.png`);
      mkdirSync(join(OUT, tag), { recursive: true });
      const m = await measure(page); // before scrolling: "focus" is where the page put it
      // From the top, so the sticky header and fixed bars are drawn where they belong.
      await page.evaluate(() => window.scrollTo(0, 0)); await wait(350);
      await page.screenshot({ path: file, fullPage: true, scale: "css", animations: "disabled" });
      results.push({ lang, size: `${W}x${H}`, state: name, ...m, ...extra });
      const flags = [m.overflowX > 0 && `overflowX ${m.overflowX}`, m.smallTargets.length && `small ${m.smallTargets.length}`, m.pastEdge.length && "pastEdge", m.tsh && "TSh"].filter(Boolean);
      console.log(`${tag.padEnd(14)} ${name.padEnd(26)} sizes ${m.sizes.join("/")} weights ${m.weights.join("/")} focus ${m.focus.slice(0, 40)} ${flags.join(" ")}`);
    };
    const run = async (name, fn, opts) => {
      if (!want(name)) return;
      const { context, page, errors, blocked } = await open(browser, size, lang, opts);
      try { await fn(page); await shotFull(page, name, { errors, blocked: blocked.length }); }
      catch (error) { console.log(`${tag} ${name} FAILED ${String(error).slice(0, 160)}`); results.push({ lang, size: `${W}x${H}`, state: name, failed: String(error).slice(0, 300) }); }
      finally { await context.close(); }
    };

    // ---- Track Order
    await run("track-form", page => go(page, path(lang, "/track-order")));
    await run("track-found", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, ORDERS.preparing); });
    for (const state of ["new", "out_for_delivery", "completed", "cancelled", "delivery_failed"]) {
      if (W === 390 || W === 1440) await run(`track-state-${state}`, async page => { await go(page, path(lang, "/track-order")); await lookUp(page, ORDERS[state]); });
    }
    // Empty send: our messages under each field (page language), focus on the first; no lookup.
    await run("track-empty", async page => {
      await go(page, path(lang, "/track-order"));
      const button = page.locator("form button[type=submit]").first();
      await button.evaluate(el => el.scrollIntoView({ block: "center" })); await wait(200);
      await button.click(); await wait(600);
    });
    await run("track-notfound", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, ["JU-999999", "0700 000 007"]); });
    await run("track-wrongphone", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, [ORDERS.preparing[0], "0700 000 001"]); });
    await run("track-badphone", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, [ORDERS.preparing[0], "12345"]); });
    await run("track-offline", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, ORDERS.preparing); }, { offline: true });
    // The saved lookup from Order Received: the receipt in this tab + ?order= checks itself.
    const receipt = { order: { orderNumber: ORDERS.preparing[0], totalTzs: 1, subtotalTzs: 1, deliveryFeeTzs: 0, zoneName: "", address: "", paymentPreference: "cash_on_delivery", items: [] }, name: "DEMO", phone: ORDERS.preparing[1] };
    await run("track-from-receipt", async page => {
      await go(page, path(lang, `/track-order?order=${ORDERS.preparing[0]}`), 300);
      await page.waitForSelector("[data-qa-anchor=track-result]", { timeout: 20000 }); await wait(700);
    }, { session: { "jojo-usafi.receipt.v1": JSON.stringify(receipt) } });
    await run("track-saved", page => go(page, path(lang, "/track-order")),
      { session: { "jojo-usafi.last-order.v1": JSON.stringify({ order: ORDERS.preparing[0], phone: ORDERS.preparing[1] }) } });
    if (W < 1024) {
      await run("track-another", async page => { await go(page, path(lang, "/track-order")); await lookUp(page, ORDERS.preparing); await page.getByRole("button", { name: lang === "sw" ? "Fuatilia Agizo Lingine" : "Track Another Order" }).click(); await wait(400); });
      await run("track-stages-open", async page => { await go(page, path(lang, "/track-order")); await page.locator(".sp-fold > button").first().click(); await wait(400); });
    }

    // ---- Contact
    await run("contact", page => go(page, path(lang, "/contact")));
    if (W < 1024) {
      await run("contact-report", async page => { await go(page, path(lang, "/contact#report"), 1500); });
      await run("contact-report-errors", async page => {
        await go(page, path(lang, "/contact#report"), 1500);
        await page.locator("#report form button[type=submit]").click(); await wait(500);
      });
      await run("contact-report-badphone", async page => {
        await go(page, path(lang, "/contact#report"), 1500);
        await page.fill("#report [name=orderNumber]", "JU-900251");
        await page.fill("#report [name=phone]", "12345");
        await page.locator("#report label.sp-pill").first().click();
        await page.fill("#report [name=message]", "Test only — never sent.");
        await page.locator("#report form button[type=submit]").click(); await wait(500);
      });
      await run("contact-areas", async page => { await go(page, path(lang, "/contact#delivery-areas"), 1500); });
      await run("contact-returns", async page => { await go(page, path(lang, "/contact#returns"), 1500); });
    } else {
      await run("contact-report-errors", async page => {
        await go(page, path(lang, "/contact#report"), 1200);
        await page.locator("#report form button[type=submit]").click(); await wait(500);
      });
    }
  }
} finally {
  await browser.close();
  writeFileSync(join(OUT, `results-${LANGS.join("")}-${SIZES.map(s => s.join("x")).join("_")}${ONLY ? "-" + [...ONLY].join("_") : ""}.json`), JSON.stringify(results, null, 1));
  console.log("results ->", OUT);
}
