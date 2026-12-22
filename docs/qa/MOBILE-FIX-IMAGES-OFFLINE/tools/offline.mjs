// Track Order with no connection, then back online; and the general error page with no connection.
//   node offline.mjs track <before|after>      360x640 and 390x844, EN and SW, twice each
//   node offline.mjs errorpage <before|after>  error page shown while nothing can be downloaded
// LOCAL ONLY. Order JU-000008 / 0712 884 210 exists in the local database (placed by MOBILE-AUDIT-DEC22 #3).
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");
const OUT = new URL("../", import.meta.url);
// fileURLToPath decodes the space in "Granular Worktrees" (a raw URL pathname would write to "Granular%20Worktrees").
const file = p => fileURLToPath(new URL(p, OUT));
const [mode, phase = "before"] = process.argv.slice(2);
const ORDER = process.env.ORDER ?? "JU-000008";
const PHONE = "0712 884 210";
const wait = ms => new Promise(r => setTimeout(r, ms));

async function phone(browser, [w, h], lang) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, lang);
  const page = await ctx.newPage();
  page.log = [];
  page.on("pageerror", e => page.log.push("pageerror " + String(e).slice(0, 160)));
  page.on("console", m => { if (m.type() === "error") page.log.push("console " + m.text().slice(0, 160)); });
  return { ctx, page };
}
// Does the page currently hold the error page's own styles, and is it showing the error page?
const inspect = page => page.evaluate(() => {
  const rules = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.selectorText ?? ""); } catch { return []; } });
  const recovery = document.querySelector(".recovery");
  const arrow = recovery?.querySelector("svg");
  return {
    recoveryStylesLoaded: rules.some(r => r.includes(".recovery-eyebrow")),
    errorPageShown: !!recovery,
    errorPageStyled: recovery ? getComputedStyle(recovery.querySelector(".recovery-eyebrow")).letterSpacing !== "normal" : null,
    firstIconWidth: arrow ? Math.round(arrow.getBoundingClientRect().width) : null,
  };
});

const browser = await chromium.launch();
const results = {};
try {
  if (mode === "track") {
    for (const size of [[360, 640], [390, 844]]) for (const lang of ["en", "sw"]) for (const rep of [1, 2]) {
      const key = `${lang}-${size[0]}x${size[1]}-r${rep}`;
      const { ctx, page } = await phone(browser, size, lang);
      await ctx.route("**/*", route => [BASE, DB].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
      await page.goto(BASE + (lang === "sw" ? "/sw" : "") + "/track-order", { waitUntil: "load" });
      await wait(1200);
      await page.locator("#order-number").tap(); await page.keyboard.type(ORDER, { delay: 10 });
      await page.locator("#phone").tap(); await page.keyboard.type(PHONE, { delay: 10 });
      await page.evaluate(() => document.activeElement?.blur());
      await wait(900);
      const button = page.locator("form:has(#order-number) button[type=submit]");
      await button.scrollIntoViewIfNeeded(); await wait(300);
      await ctx.setOffline(true);
      await button.tap(); await wait(4500);
      const offline = {
        url: page.url().replace(BASE, ""),
        formKept: await page.locator("#order-number").count() === 1,
        typed: await page.locator("#order-number").count() ? [await page.locator("#order-number").inputValue(), await page.locator("#phone").inputValue()] : null,
        message: (await page.locator("#track-error").count()) ? (await page.locator("#track-error").textContent())?.trim() : null,
        tryAgain: (await page.locator("form:has(#order-number) button[type=button]").count()) ? await page.locator("form:has(#order-number) button[type=button]").first().textContent() : null,
        lang: await page.evaluate(() => document.documentElement.lang),
        ...(await inspect(page)),
      };
      await page.screenshot({ path: file(`${phase}/track-offline-${key}.png`) });
      await ctx.setOffline(false); await wait(800);
      let online = null;
      if (offline.formKept && offline.message) {
        await page.locator("form:has(#order-number) button[type=button]").first().tap(); await wait(4000);
        await page.locator("[data-qa-anchor=track-result] h2").waitFor({ timeout: 8000 }).catch(() => {});
        online = { result: (await page.locator("[data-qa-anchor=track-result] h2").count()) ? await page.locator("[data-qa-anchor=track-result] h2").textContent() : null, messageGone: !(await page.locator("#track-error").count()), typedKept: [await page.locator("#order-number").inputValue(), await page.locator("#phone").inputValue()] };
        await page.screenshot({ path: file(`${phase}/track-online-again-${key}.png`) });
      }
      results[key] = { offline, online, log: page.log };
      console.log(key, JSON.stringify({ offline, online }));
      await ctx.close();
    }
  }

  if (mode === "errorpage") {
    for (const lang of ["en", "sw"]) for (const rep of [1, 2]) {
      const key = `${lang}-360x640-r${rep}`;
      const { ctx, page } = await phone(browser, [360, 640], lang);
      await ctx.route("**/*", route => [BASE, DB].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
      await page.goto(BASE + (lang === "sw" ? "/sw" : "") + "/shop", { waitUntil: "load" });
      await wait(1500);
      const beforeError = await inspect(page);
      // A failing connection: the next page's data still arrives, but nothing else can be
      // downloaded (no scripts, styles or images). The new page's code cannot load, so the
      // site falls into its general error page, which must manage with what is already loaded.
      await ctx.unrouteAll({ behavior: "ignoreErrors" });
      let dataAllowed = 0, blocked = 0;
      await ctx.route("**/*", route => {
        const req = route.request();
        if (req.headers()["rsc"] === "1" && new URL(req.url()).origin === BASE) { dataAllowed++; return route.continue(); }
        blocked++;
        return route.abort("internetdisconnected");
      });
      // Follow a real link (in the footer) to a page whose code the shop has not loaded yet.
      const target = process.env.TARGET ?? "/track-order";
      const href = (lang === "sw" ? "/sw" : "") + target;
      const clicked = await page.evaluate(h => { const a = document.querySelector(`a[href="${h}"]`); a?.click(); return !!a; }, href);
      await wait(5000);
      const after = { target: href, linkFound: clicked, url: page.url().replace(BASE, ""), dataAllowed, blocked, ...(await inspect(page)) };
      await page.screenshot({ path: file(`${phase}/error-page-offline-${key}.png`) });
      results[key] = { beforeError, after, log: page.log };
      console.log(key, JSON.stringify({ beforeError, after }));
      await ctx.close();
    }
  }
} finally {
  mkdirSync(file("measurements/"), { recursive: true });
  writeFileSync(file(`measurements/${mode}-${phase}.json`), JSON.stringify(results, null, 1));
  await browser.close();
}
