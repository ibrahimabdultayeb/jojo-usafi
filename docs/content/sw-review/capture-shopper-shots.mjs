/**
 * Pictures for the reviewer pack (docs/content/SW-REVIEW-SHOPPER.*). Local only.
 *
 * Needs `next dev -p 3407 -H 127.0.0.1` started after `. ./scripts/dev/Use-LocalSupabase.ps1`.
 * Opens Kiswahili pages at 390px in an isolated Chromium that can reach only the dev server and
 * the local database (analytics events are blocked). Forms are submitted EMPTY, so the page's own
 * checks stop them in the browser: nothing is sent, no order or report is made.
 *
 *   node docs/content/sw-review/capture-shopper-shots.mjs
 *
 * Writes docs/content/sw-review-shopper/<shot>.jpg and shots.json, which records the Kiswahili each
 * picture shows (every row of shopper.mjs that names the shot). build-shopper-pack.mjs leaves a
 * picture out if that wording has changed since, until this script is run again.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { loadDictionaries, loadHomeCopy } from "./dictionaries.mjs";
import { PLACES } from "./shopper.mjs";

const PORT = process.env.SHOTS_PORT ?? "3407";
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join("docs", "content", "sw-review-shopper");
const { sw } = loadDictionaries();
const home = loadHomeCopy();
const live = ref => {
  const [source, key] = ref.split(":");
  const text = source === "app" ? sw.get(key) : source === "home" ? home.sw.get(key) : undefined;
  assert.equal(typeof text, "string", `a picture's phrase must be in the app: ${ref}`);
  return text;
};
const refsOf = shot => PLACES.flatMap(place => place.rows).filter(row => row.shot === shot).map(row => row.ref);
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const template = key => new RegExp(escape(sw.get(key)).replace(/\\\{\w+\\\}/g, "\\d+"));

/**
 * A clip around one or more elements. The area is scrolled to sit just below the phone's top bar;
 * a fixed or sticky bar that would still cover part of it is hidden for the picture.
 */
async function clipAround(page, locators, pad = 8) {
  const union = async () => {
    const boxes = await Promise.all(locators.map(locator => locator.boundingBox()));
    return { top: Math.min(...boxes.map(b => b.y)) - pad, bottom: Math.max(...boxes.map(b => b.y + b.height)) + pad,
      left: Math.max(0, Math.min(...boxes.map(b => b.x)) - pad),
      right: Math.min(page.viewportSize().width, Math.max(...boxes.map(b => b.x + b.width)) + pad) };
  };
  // Scroll whichever box holds the area (the page, or a panel with its own scrolling) by exactly
  // the distance that brings its top just below the top bar; at the end of a page it stops early.
  let tried = "";
  for (let attempt = 0; attempt < 3; attempt++) {
  tried += await locators[0].evaluate((element, pad) => {
    element.scrollIntoView({ block: "nearest", behavior: "instant" });
    const panels = [];
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
      if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) panels.push(box);
    }
    // <body> can report itself scrollable while the document does the scrolling: try each, keep the one that moves.
    const log = [];
    for (const scroller of [...panels, document.scrollingElement]) {
      const before = element.getBoundingClientRect().top;
      scroller.scrollBy({ top: before - (88 + pad), behavior: "instant" });
      const after = element.getBoundingClientRect().top;
      log.push(`${scroller.tagName}.${String(scroller.className).split(" ")[0]} ${Math.round(before)}→${Math.round(after)}`);
      if (Math.abs(after - before) > .5) break;
    }
    return log.join(", ") + "; ";
  }, pad);
  // Some pages finish their own scrolling a moment later; scroll again until the area stays put.
  await page.waitForTimeout(400);
  const settled = await union();
  if (settled.top >= 0 && settled.bottom <= page.viewportSize().height) break;
  }
  if (process.env.SHOTS_DEBUG) console.log("scroll:", tried); // SHOTS_DEBUG=1 shows what was scrolled
  const box = await union();
  if (!(box.top >= 0 && box.bottom <= page.viewportSize().height)) {
    const scroll = await page.evaluate(() => ({ top: document.scrollingElement.scrollTop, height: document.scrollingElement.scrollHeight,
      inner: innerHeight, body: getComputedStyle(document.body).overflowY, html: getComputedStyle(document.documentElement).overflowY }));
    assert.fail(`picture area must fit the screen: ${JSON.stringify({ box, scroll })}`);
  }
  await page.evaluate(box => {
    for (const element of document.querySelectorAll("body *")) {
      const style = getComputedStyle(element);
      if (style.position !== "fixed" && style.position !== "sticky") continue;
      const r = element.getBoundingClientRect();
      if (r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right) element.style.visibility = "hidden";
    }
  }, box);
  return { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
}

const SHOTS = {
  /** The first row of small cards with a real low-stock card in it. */
  "card-low": {
    url: "/dev/family-card?lang=sw&stock=1",
    async take(page) {
      const cards = page.locator('[data-grid="compact"] > article');
      const index = await page.evaluate(() =>
        [...document.querySelectorAll('[data-grid="compact"] > article')].findIndex(c => c.querySelector('[data-note="low"]')));
      assert.ok(index >= 0, "a low-stock card in the local data");
      const start = Math.floor(index / 3) * 3;
      const text = await cards.nth(index).locator("[data-note]").textContent();
      assert.match(text, template("product.leftShort"), "the card shows today's leftShort");
      return clipAround(page, [cards.nth(start), cards.nth(start + 2)]);
    },
  },
  /** The test page's sold-out size with no photo, small card. */
  "card-nophoto": {
    url: "/dev/family-card?lang=sw",
    async take(page) {
      const card = page.locator('[data-fixture] > article[data-density="compact"]');
      assert.ok((await card.textContent()).includes(sw.get("product.noPhoto")));
      return clipAround(page, [card], 12);
    },
  },
  /** The tools above the products: range, per page, per row, page counter. */
  "shop-top": {
    url: "/dev/shop-paging?lang=sw",
    async take(page) {
      const tools = page.locator(`section[aria-label="${sw.get("shop.paging.results")}"] > [role="group"]`);
      const text = await tools.textContent();
      assert.ok(text.includes(sw.get("shop.paging.of")) && text.includes(sw.get("shop.paging.page")));
      return clipAround(page, [tools]);
    },
  },
  /** The pager below the products (its arrows are read out as previousPage / nextPage). */
  "shop-bottom": {
    url: "/dev/shop-paging?lang=sw",
    async take(page) {
      const nav = page.locator(`nav[aria-label="${sw.get("shop.paging.bottom")}"]`);
      assert.equal(await nav.locator('a[rel="prev"]').getAttribute("aria-label"), sw.get("shop.paging.previousPage"));
      assert.equal(await nav.locator('a[rel="next"]').getAttribute("aria-label"), sw.get("shop.paging.nextPage"));
      return clipAround(page, [nav]);
    },
  },
  /** Track Order with both fields left empty and the button pressed. */
  "track-empty": {
    url: "/sw/track-order",
    async take(page) {
      const form = page.locator(".sp-form").first();
      await form.locator('button[type="submit"]').click();
      await page.getByText(sw.get("issue.orderRequired"), { exact: true }).waitFor();
      await page.getByText(sw.get("issue.phoneRequired"), { exact: true }).waitFor();
      return clipAround(page, [form]);
    },
  },
  /** Contact's problem form sent empty: the choice and Details messages. */
  "contact-empty": {
    url: "/sw/contact", // on phones the form is a fold, opened below by tapping its title
    async take(page) {
      const form = page.locator("#report form");
      const send = form.locator('button[type="submit"]');
      if (!(await send.isVisible())) {
        await page.getByText(sw.get("issue.title"), { exact: true }).first().click();
        await page.waitForTimeout(900); // the fold opens and settles its own scrolling
      }
      await send.click();
      await page.waitForTimeout(900); // the form scrolls its first message into view
      const kind = page.locator(".sp-msg", { hasText: sw.get("issue.kindRequired") }).first();
      const message = page.locator(".sp-msg", { hasText: sw.get("issue.messageRequired") }).first();
      await kind.waitFor();
      await message.waitFor();
      return clipAround(page, [kind.locator("xpath=.."), message]);
    },
  },
};

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const manifest = { captured: new Date().toISOString().slice(0, 10), viewport: "390x844, Kiswahili, local dev server", shots: {} };
try {
  for (const [id, shot] of Object.entries(SHOTS)) {
    const refs = refsOf(id);
    assert.ok(refs.length, `shopper.mjs names no row for picture ${id}`);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true, reducedMotion: "reduce" });
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      const local = (url.hostname === "127.0.0.1" || url.hostname === "localhost") && (url.port === PORT || url.port === "54321");
      return local && url.pathname !== "/api/events" ? route.continue() : route.abort();
    });
    await context.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "sw"));
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text().slice(0, 160)); });
    await page.goto(BASE + shot.url, { waitUntil: "load" });
    // The development server's own badge is not part of the shop.
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.images];
      for (const img of images) img.loading = "eager";
      await Promise.all(images.map(img => img.decode().catch(() => {})));
    });
    await page.waitForTimeout(600);
    const clip = await shot.take(page);
    const file = `${id}.jpg`;
    await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 72, clip });
    manifest.shots[id] = { file, width: Math.round(clip.width), height: Math.round(clip.height),
      refs: Object.fromEntries(refs.map(ref => [ref, live(ref)])) };
    console.log(`${id}: ${Math.round(clip.width)}x${Math.round(clip.height)} css px, ${refs.length} phrases` +
      (problems.length ? `; browser console: ${[...new Set(problems)].join(" | ")}` : ""));
    await context.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(OUT, "shots.json"), JSON.stringify(manifest, null, 2) + "\n");
