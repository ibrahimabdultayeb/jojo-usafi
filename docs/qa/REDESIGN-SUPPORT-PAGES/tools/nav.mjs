// Track Order and Contact with the NEW header, bottom bar and menu (local only, sends nothing).
//   node nav.mjs [sizes] [langs]      e.g. node nav.mjs 320x568,390x844 en,sw
// Per size and language it checks: the title (below the header, left, 26 px), the sticky header
// (hides on the way down, returns on the way up, never covers the title or a fold), one bottom bar,
// Track's empty-field messages, the folds, #report / #delivery-areas / #returns (open, not under the
// header), the in-page #report link, the language switch from the menu, and Back (menu, page, language).
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.SUPPORT_BASE ?? "http://[::1]:3407";
const DB = "http://127.0.0.1:54321";
const SIZES = (process.argv[2] ?? "320x568,360x640,390x844,430x932,844x390,768x1024,820x1180").split(",").map(s => s.split("x").map(Number));
const LANGS = (process.argv[3] ?? "en,sw").split(",");
const OUT = join(tmpdir(), "jojo-support", "nav");
mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = [];

async function open(browser, [w, h], lang) {
  const touch = w < 1024;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch, reducedMotion: "reduce" });
  await context.route("**/*", r => { const u = new URL(r.request().url()); if (u.pathname === "/api/events") return r.abort(); return u.origin === BASE || u.origin === DB ? r.continue() : r.abort(); });
  await context.addInitScript(l => { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); }, lang);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  return { context, page, errors };
}
const P = (lang, p) => (lang === "sw" ? "/sw" + p : p);
async function go(page, url) { await page.goto(BASE + url, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready); await wait(900); }

/** The top bar's bottom edge (0 when hidden) and the fixed bars along the bottom. */
const bars = page => page.evaluate(() => {
  const vh = innerHeight, vw = innerWidth;
  const fixed = [...document.querySelectorAll("body *")].filter(el => {
    const s = getComputedStyle(el); return (s.position === "fixed" || s.position === "sticky") && s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0.05;
  }).map(el => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width > vw / 2 && r.height >= 30 && r.height < 200);
  const top = fixed.filter(({ r }) => r.top <= 1 && r.bottom > 0);
  const bottom = fixed.filter(({ r }) => r.bottom >= vh - 1 && r.top < vh && r.top > vh / 2);
  // Nested fixed elements count once: keep the outermost.
  const outer = list => list.filter(a => !list.some(b => b !== a && b.el.contains(a.el)));
  return { headerBottom: Math.round(Math.max(0, ...top.map(({ r }) => r.bottom))), bottomBars: outer(bottom).map(({ el, r }) => `${el.tagName.toLowerCase()}${el.dataset.qa ? "[" + el.dataset.qa + "]" : ""} ${Math.round(r.top)}`) };
});
const record = (lang, size, page, name, ok, detail = "") => {
  results.push({ lang, size, page, name, ok: !!ok, detail });
  if (!ok) console.log(`FAIL ${lang} ${size} ${page}: ${name} — ${detail}`);
};

const browser = await chromium.launch();
try {
  for (const lang of LANGS) for (const size of SIZES) {
    const [W, H] = size; const tag = `${W}x${H}`;
    // Upright phones have the bottom bar. Phones sideways and tablets use the header instead (the new
    // navigation's choice); there the rule is simply never more than one bar.
    const phone = W < 768 && H >= 500;
    const barRule = (list) => (phone ? list.length === 1 : list.length <= 1);
    const barName = phone ? "exactly one bottom bar" : "at most one bottom bar (sideways and tablets use the header)";

    // ---------------- Track Order
    {
      const { context, page, errors } = await open(browser, size, lang);
      await go(page, P(lang, "/track-order"));
      let b = await bars(page);
      const title = await page.evaluate(() => { const h = document.querySelector("h1"); const r = h.getBoundingClientRect(); const s = getComputedStyle(h); return { top: Math.round(r.top), align: s.textAlign, size: parseFloat(s.fontSize) }; });
      record(lang, tag, "track", "title below the header, left-aligned, 26 px", title.top >= b.headerBottom && ["left", "start"].includes(title.align) && title.size === 26, `${JSON.stringify(title)} header ${b.headerBottom}`);
      record(lang, tag, "track", barName, barRule(b.bottomBars), b.bottomBars.join(" | ") || "none");
      // Empty send: messages under both fields in the page's language, focus on the first.
      await page.evaluate(() => document.querySelector(".sp-form button[type=submit]").scrollIntoView({ block: "center" })); await wait(200);
      await page.locator(".sp-form button[type=submit]").click(); await wait(500);
      const empty = await page.evaluate(() => ({
        focus: document.activeElement?.id, order: document.getElementById("track-order-error")?.textContent, phone: document.getElementById("track-phone-error")?.textContent,
        invalid: document.getElementById("order-number")?.getAttribute("aria-invalid"), lookups: document.querySelectorAll("[data-qa-anchor=track-result],#track-error").length,
        focusTop: Math.round(document.activeElement?.getBoundingClientRect().top ?? -1),
      }));
      const want = lang === "sw" ? ["Weka namba ya agizo lako.", "Weka namba ya simu uliyotumia kuagiza."] : ["Enter your order number.", "Enter the phone number you ordered with."];
      b = await bars(page);
      record(lang, tag, "track", "empty send: our messages under each field, focus on the first (visible), no lookup", empty.focus === "order-number" && empty.order === want[0] && empty.phone === want[1] && empty.invalid === "true" && empty.lookups === 0 && empty.focusTop >= b.headerBottom, JSON.stringify(empty));
      // A bad phone: our message under the phone field, focus there.
      await page.fill("#order-number", "JU-900251"); await page.fill("#phone", "12345");
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.evaluate(() => document.querySelector(".sp-form button[type=submit]").scrollIntoView({ block: "center" })); await wait(200);
      await page.locator(".sp-form button[type=submit]").click(); await wait(500);
      const bad = await page.evaluate(() => ({ focus: document.activeElement?.id, phone: document.getElementById("track-phone-error")?.textContent, order: !!document.getElementById("track-order-error") }));
      record(lang, tag, "track", "bad phone: message under the phone field, focus there", bad.focus === "phone" && /0712 884 210/.test(bad.phone ?? "") && !bad.order, JSON.stringify(bad));
      // Sticky header: away on the way down, back on the way up. The header freezes while a text
      // field has focus (by design: the keyboard must not make it jump), so leave the field first.
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.evaluate(() => window.scrollTo(0, 0)); await wait(300);
      await page.mouse.wheel(0, 500); await wait(700);
      const down = await bars(page);
      await page.mouse.wheel(0, -200); await wait(700);
      const up = await bars(page);
      // The header only slides away on phones under 600 px wide; tablets keep it in place.
      const shortPage = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight < 120);
      record(lang, tag, "track", "sticky header: hides scrolling down (phones), returns scrolling up", up.headerBottom > 0 && (W >= 600 || shortPage || down.headerBottom === 0), `down ${down.headerBottom} up ${up.headerBottom}`);
      // Stages fold (phones and tablets).
      if (W < 1024) {
        const fold = page.locator(".sp-fold > button").first();
        await fold.scrollIntoViewIfNeeded(); await fold.click(); await wait(400);
        record(lang, tag, "track", "What The Stages Mean opens", (await fold.getAttribute("aria-expanded")) === "true");
      }
      // Menu: Back closes it and keeps the page (and what was typed).
      await page.evaluate(() => window.scrollTo(0, 0)); await wait(300);
      const menu = page.locator('[data-qa-anchor="menu"]:visible').first();
      await menu.click(); await wait(900);
      const menuOpen = await page.locator('[data-choose-language]').isVisible();
      await page.goBack(); await wait(900);
      const after = await page.evaluate(() => ({ url: location.pathname, open: !!document.querySelector("[data-choose-language]") && document.querySelector("[data-choose-language]").getBoundingClientRect().width > 0, typed: document.getElementById("order-number")?.value }));
      record(lang, tag, "track", "menu opens; Back closes it, same page, typed details kept", menuOpen && !after.open && after.url === P(lang, "/track-order") && after.typed === "JU-900251", JSON.stringify(after));
      // Language switch from the menu, then Back.
      await menu.click(); await wait(900);
      await page.locator("[data-choose-language]").click(); await wait(900);
      const other = lang === "en" ? "sw" : "en";
      await page.locator(`[data-language-switch="chooser"] button[lang="${other}"]`).click();
      await page.waitForURL(url => url.pathname === P(other, "/track-order"), { timeout: 20000 }); await wait(1200);
      const switched = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector("h1")?.textContent }));
      record(lang, tag, "track", `language switch from the menu → ${other}`, switched.lang.startsWith(other) && switched.h1 === (other === "sw" ? "Fuatilia Agizo Lako" : "Track Your Order"), JSON.stringify(switched));
      // The navigation re-opens the menu after a switch made from it; Back closes that menu first
      // (as Back always closes the menu), and the next Back returns to the first language.
      const menuAgain = await page.evaluate(() => { const b = document.querySelector("[data-choose-language]"); return !!b && b.getBoundingClientRect().width > 0; });
      if (menuAgain) { await page.goBack(); await wait(1200); }
      const closed = await page.evaluate(() => ({ path: location.pathname, open: (() => { const b = document.querySelector("[data-choose-language]"); return !!b && b.getBoundingClientRect().width > 0; })() }));
      await page.goBack(); await wait(1500);
      const back = await page.evaluate(() => ({ path: location.pathname, lang: document.documentElement.lang }));
      record(lang, tag, "track", "Back after the switch: closes the re-opened menu, then returns to the first language",
        !closed.open && closed.path === P(other, "/track-order") && back.path === P(lang, "/track-order") && back.lang.startsWith(lang), JSON.stringify({ menuAgain, closed, back }));
      if (errors.length) record(lang, tag, "track", "no page errors", false, errors.join(" | "));
      await context.close();
    }

    // ---------------- Contact
    {
      const { context, page, errors } = await open(browser, size, lang);
      await go(page, P(lang, "/contact"));
      const b = await bars(page);
      const title = await page.evaluate(() => { const h = document.querySelector("h1"); const r = h.getBoundingClientRect(); const s = getComputedStyle(h); return { top: Math.round(r.top), align: s.textAlign, size: parseFloat(s.fontSize) }; });
      const wide = W >= 1024;
      record(lang, tag, "contact", "title below the header" + (wide ? "" : ", left-aligned, 26 px"), title.top >= b.headerBottom && (wide || (["left", "start"].includes(title.align) && title.size === 26)), JSON.stringify(title));
      record(lang, tag, "contact", barName, barRule(b.bottomBars), b.bottomBars.join(" | ") || "none");
      if (W < 1024) {
        for (const hash of ["report", "delivery-areas", "returns"]) {
          await go(page, P(lang, "/contact") + "#" + hash);
          await wait(600);
          const s = await page.evaluate(h => {
            const fold = h === "report" ? document.getElementById("report").closest(".sp-fold") : document.getElementById(h);
            const button = fold.querySelector(":scope > button");
            const r = button.getBoundingClientRect();
            return { expanded: button.getAttribute("aria-expanded"), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight };
          }, hash);
          const now = await bars(page);
          record(lang, tag, "contact", `#${hash}: opens, its heading below the header and on screen`, s.expanded === "true" && s.top >= now.headerBottom && s.bottom <= s.vh, `${JSON.stringify(s)} header ${now.headerBottom}`);
        }
        // The in-page link to #report (in Returns), twice: the address does not change the second time.
        for (const round of [1, 2]) {
          if (round === 2) { await page.locator(".sp-fold > button[aria-expanded=true]").first().click(); await wait(300); }
          const link = page.locator("a[href='#report']");
          await link.scrollIntoViewIfNeeded(); await link.click(); await wait(900);
          const s = await page.evaluate(() => { const button = document.getElementById("report").closest(".sp-fold").querySelector(":scope > button"); const r = button.getBoundingClientRect(); return { expanded: button.getAttribute("aria-expanded"), top: Math.round(r.top), vh: innerHeight }; });
          const now = await bars(page);
          record(lang, tag, "contact", `in-page #report link, tap ${round}: open, below the header`, s.expanded === "true" && s.top >= now.headerBottom && s.top < s.vh, `${JSON.stringify(s)} header ${now.headerBottom}`);
        }
      }
      // Back from Contact to the page before it.
      await go(page, P(lang, "/track-order"));
      await page.locator(`a[href="${P(lang, "/contact")}"]:visible`).first().click();
      await page.waitForURL(url => url.pathname === P(lang, "/contact"), { timeout: 20000 }); await wait(800);
      await page.goBack(); await wait(1200);
      record(lang, tag, "contact", "Back from Contact returns to Track Order", (await page.evaluate(() => location.pathname)) === P(lang, "/track-order"));
      if (errors.length) record(lang, tag, "contact", "no page errors", false, errors.join(" | "));
      await page.goto(BASE + P(lang, "/contact"), { waitUntil: "load" }); await wait(700);
      await page.screenshot({ path: join(OUT, `contact-${lang}-${tag}.png`) });
      await context.close();
    }
    const mine = results.filter(r => r.lang === lang && r.size === tag);
    console.log(`${lang} ${tag}: ${mine.filter(r => r.ok).length}/${mine.length}`);
  }
} finally {
  await browser.close();
  writeFileSync(join(OUT, `nav-${LANGS.join("")}-${SIZES.map(s => s.join("x")).join("_")}.json`), JSON.stringify(results, null, 1));
  const failed = results.filter(r => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} passed`);
}
