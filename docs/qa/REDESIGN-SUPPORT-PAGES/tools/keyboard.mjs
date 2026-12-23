// Keyboard, link and reduced-motion checks for Track Order and Contact (local only, never sends a report).
//   node docs/qa/REDESIGN-SUPPORT-PAGES/tools/keyboard.mjs [en|sw] [390x844]
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.SUPPORT_BASE ?? "http://[::1]:3407";
const DB = "http://127.0.0.1:54321";
const [lang = "en", size = "390x844"] = process.argv.slice(2);
const [W, H] = size.split("x").map(Number);
const P = p => (lang === "sw" ? "/sw" + p : p);
const OUT = join(tmpdir(), "jojo-support", "keyboard");
mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

async function open(browser, { reduced = true, phone = W < 1024 } = {}) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: false, hasTouch: false, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/events") return route.abort();
    return url.origin === BASE || url.origin === DB ? route.continue() : route.abort();
  });
  await context.addInitScript(l => localStorage.setItem("jojo-usafi.locale.v1", l), lang);
  const page = await context.newPage();
  void phone;
  return { context, page };
}
const focused = page => page.evaluate(() => {
  const el = document.activeElement;
  return el ? `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}|${(el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || "").trim().slice(0, 50)}` : "";
});
async function tabTo(page, test, limit = 60) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(test)) return i + 1;
  }
  return -1;
}

const browser = await chromium.launch();
try {
  // ---- Track Order by keyboard
  {
    const { context, page } = await open(browser);
    await page.goto(BASE + P("/track-order"), { waitUntil: "load" }); await wait(700);
    const steps = await tabTo(page, () => document.activeElement?.id === "order-number");
    check("Track: Tab reaches the order number field", steps > 0, `${steps} Tab presses from the top`);
    await page.keyboard.type("JU-900251");
    await page.keyboard.press("Tab");
    check("Track: next Tab is the phone field", (await focused(page)).startsWith("input#phone"));
    await page.keyboard.type("0700 000 007");
    await page.keyboard.press("Enter");
    await page.waitForSelector("[data-qa-anchor=track-result]", { timeout: 20000 }); await wait(500);
    check("Track: Enter submits; focus moves to the result", (await focused(page)).startsWith("section"), await focused(page));
    const another = await tabTo(page, () => /Track Another Order|Fuatilia Agizo Lingine/.test(document.activeElement?.textContent ?? ""), 30);
    check("Track: Track Another Order is reachable by Tab", another > 0, `${another} Tab presses`);
    await page.keyboard.press("Enter"); await wait(300);
    const f = await focused(page);
    check("Track: Enter on it brings the form back with the order number field focused, typed details kept",
      f.startsWith("input#order-number") && (await page.inputValue("#order-number")) === "JU-900251" && (await page.inputValue("#phone")) === "0700 000 007", f);
    const fold = await tabTo(page, () => document.activeElement?.closest(".sp-fold") && document.activeElement.tagName === "BUTTON", 30);
    await page.keyboard.press("Enter"); await wait(200);
    check("Track: What The Stages Mean opens with Enter", fold > 0 && (await page.evaluate(() => document.activeElement?.getAttribute("aria-expanded"))) === "true");
    await page.keyboard.press("Space"); await wait(200);
    check("Track: and closes with Space", (await page.evaluate(() => document.activeElement?.getAttribute("aria-expanded"))) === "false");
    await context.close();
  }

  // ---- Contact: the report form by keyboard
  {
    const { context, page } = await open(browser);
    await page.goto(BASE + P("/contact"), { waitUntil: "load" }); await wait(700);
    const steps = await tabTo(page, () => /Report A Problem|Ripoti Tatizo/.test(document.activeElement?.textContent ?? "") && document.activeElement.tagName === "BUTTON");
    check("Contact: Tab reaches the Report fold", steps > 0, `${steps} Tab presses`);
    await page.keyboard.press("Enter"); await wait(300);
    check("Contact: Enter opens it", (await page.evaluate(() => document.activeElement?.getAttribute("aria-expanded"))) === "true");
    const submit = await tabTo(page, () => document.activeElement?.matches("#report button[type=submit]"), 30);
    await page.keyboard.press("Enter"); await wait(500);
    const first = await page.evaluate(() => ({ name: document.activeElement?.getAttribute("name"), described: document.activeElement?.getAttribute("aria-describedby"), invalid: document.activeElement?.getAttribute("aria-invalid") }));
    const message = first.described ? await page.evaluate(id => document.getElementById(id)?.textContent, first.described) : "";
    check("Contact: empty Send moves focus to the first field, marked invalid, its message linked",
      submit > 0 && first.name === "orderNumber" && first.invalid === "true" && !!message, `${first.name} → "${message}"`);
    const counts = await page.evaluate(() => [...document.querySelectorAll("#report .sp-msg")].filter(el => el.getBoundingClientRect().height > 0).length);
    check("Contact: one visible message per field (4)", counts === 4, `${counts}`);
    // Pills: Tab into the group, arrow keys choose.
    const pill = await tabTo(page, () => document.activeElement?.matches("input[name=kind-choice]"), 10);
    await page.keyboard.press("ArrowRight"); await wait(150);
    const chosen = await page.evaluate(() => document.querySelector("input[name=kind-choice]:checked")?.value);
    check("Contact: the What Went Wrong? pills work with Tab and arrow keys", pill > 0 && !!chosen, `chosen ${chosen}`);
    const kindMessage = await page.evaluate(() => [...document.querySelectorAll("#report .sp-msg")].filter(el => el.getBoundingClientRect().height > 0).length);
    check("Contact: choosing clears that field's message", kindMessage === 3, `${kindMessage} left`);
    await context.close();
  }

  // ---- #report every time: same page twice (address unchanged the second time), then from another page.
  {
    const { context, page } = await open(browser);
    await page.goto(BASE + P("/contact#returns"), { waitUntil: "load" }); await wait(900);
    const link = page.locator("a[href='#report']");
    for (const round of [1, 2]) {
      if (round === 2) { // close it again; the address already ends in #report
        await page.locator(".sp-fold > button[aria-expanded=true]").first().click(); await wait(200);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await wait(200);
      }
      await link.click(); await wait(900);
      const state = await page.evaluate(() => {
        const button = [...document.querySelectorAll(".sp-fold > button")].find(b => /Report A Problem|Ripoti Tatizo/.test(b.textContent));
        const form = document.querySelector("#report form");
        const r = form?.getBoundingClientRect();
        return { expanded: button?.getAttribute("aria-expanded"), focus: document.activeElement === button, formTop: Math.round(r?.top ?? -1), vh: innerHeight, hash: location.hash };
      });
      check(`#report link, tap ${round}: the form opens and is on screen, focus on its fold`,
        state.expanded === "true" && state.focus && state.formTop >= 0 && state.formTop < state.vh, JSON.stringify(state));
    }
    // From another page with a client-side link (as Order Received's "Report a problem").
    await page.goto(BASE + P("/track-order"), { waitUntil: "load" }); await wait(700);
    await page.evaluate(href => { const a = document.createElement("a"); a.href = href; a.textContent = "go"; document.querySelector("main").append(a); }, P("/contact#report"));
    await page.locator("main a", { hasText: "go" }).last().click();
    await page.waitForURL(/contact#report/); await wait(1500);
    const arrived = await page.evaluate(() => ({ expanded: [...document.querySelectorAll(".sp-fold > button")].find(b => /Report A Problem|Ripoti Tatizo/.test(b.textContent))?.getAttribute("aria-expanded"), top: Math.round(document.querySelector("#report")?.getBoundingClientRect().top ?? -1), vh: innerHeight }));
    check("#report from another page: open and on screen", arrived.expanded === "true" && arrived.top >= 0 && arrived.top < arrived.vh, JSON.stringify(arrived));
    await page.screenshot({ path: join(OUT, `report-arrival-${lang}-${size}.png`) });
    // The site's own client-side link (the footer's Next <Link> to Contact#returns): no full reload.
    await page.goto(BASE + P("/track-order"), { waitUntil: "load" }); await wait(900);
    await page.evaluate(() => { window.__sameDocument = true; });
    const footerLink = page.locator(`footer a[href$="/contact#returns"]`).first();
    await footerLink.evaluate(a => a.click()); // the footer group may be folded on phones
    await page.waitForURL(/contact#returns/); await wait(1500);
    const viaRouter = await page.evaluate(() => ({
      clientSide: window.__sameDocument === true,
      expanded: [...document.querySelectorAll(".sp-fold > button")].find(b => /Returns|Kurudisha/.test(b.textContent))?.getAttribute("aria-expanded"),
      top: Math.round(document.querySelector("#returns")?.getBoundingClientRect().top ?? -1), vh: innerHeight,
    }));
    check("#returns via the footer's client-side link: open and on screen", viaRouter.clientSide && viaRouter.expanded === "true" && viaRouter.top >= 0 && viaRouter.top < viaRouter.vh, JSON.stringify(viaRouter));
    await context.close();
  }

  // ---- Reduced motion
  for (const reduced of [true, false]) {
    const { context, page } = await open(browser, { reduced });
    await page.goto(BASE + P("/contact"), { waitUntil: "load" }); await wait(700);
    await page.locator(".sp-fold > button").first().click(); await wait(50);
    const motion = await page.evaluate(() => {
      const body = document.querySelector(".sp-fold-body");
      const chevron = document.querySelector(".sp-fold > button svg");
      return { animation: body ? getComputedStyle(body).animationDuration : "none", chevron: chevron ? getComputedStyle(chevron).transitionDuration : "" };
    });
    if (reduced) check("Reduced motion: the fold opens with no movement", parseFloat(motion.animation) < 0.01 || motion.animation === "0s", JSON.stringify(motion));
    else check("Normal motion: the fold fades up (260 ms)", motion.animation === "0.26s", JSON.stringify(motion));
    await context.close();
  }
} finally {
  await browser.close();
  writeFileSync(join(OUT, `keyboard-${lang}-${size}.json`), JSON.stringify(results, null, 1));
  const failed = results.filter(r => !r.ok).length;
  console.log(`${results.length - failed}/${results.length} passed`);
  assert.equal(failed, 0, "keyboard checks failed");
}
