// LOCAL STACK ONLY. Browser check for analytics S0a: staff devices and automated
// browsers are left out of website counts.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187),
// which must have been built and started after `. ./scripts/dev/Use-LocalSupabase.ps1`.
// Raw events are read from the local database container as postgres, because
// web_events grants nothing to any API role. The throwaway logins come from
// docs/qa/ADM-WEBSITE/seed-local-staff.mjs.
//
//   . ./scripts/dev/Use-LocalSupabase.ps1
//   node docs/qa/ANALYTICS-S0a/check.mjs
//
// Every claim is asserted. A failed assertion stops the run with its name, so a saved
// JPEG is never evidence of something that did not happen. results.json keeps the numbers.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
if (!/^http:\/\/127\.0\.0\.1:54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
  throw new Error("BLOCKED: run . ./scripts/dev/Use-LocalSupabase.ps1 first");
}
// The database behind 127.0.0.1:54321 (supabase/config.toml: project_id jojo-usafi).
const DB = "supabase_db_jojo-usafi";
const OWNER = "proof.owner@example.test";
const MANAGER = "proof.manager@example.test";
const PASSWORD = "Local-Proof-2026-x!"; // throwaway, local database only
const STAFF_KEY = "jojo.staff-device";
const TAB_KEY = "jojo.tab.v1";
const LOCALE_KEY = "jojo-usafi.locale.v1";
const SETTINGS = "/admin/more/settings#settings-device";
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const COPY = {
  en: {
    nav: "This Device", skip: "Not Counted", count: "Counted", saved: "Saved on this device.",
    skipHint: "Your visits to the website from this device are not counted.",
    countHint: "Your visits from this device are counted like a customer's. Choose this only for a device customers also use.",
  },
  sw: {
    nav: "Kifaa Hiki", skip: "Hakihesabiwi", count: "Kinahesabiwa", saved: "Imehifadhiwa kwenye kifaa hiki.",
    skipHint: "Ziara zako kwenye tovuti kutoka kifaa hiki hazihesabiwi.",
    countHint: "Ziara zako kutoka kifaa hiki zinahesabiwa kama za mteja. Chagua hili tu kwa kifaa ambacho wateja pia hukitumia.",
  },
};

const results = { base, checks: [], sessions: {}, server: {}, layout: [], pageErrors: [] };
const save = () => writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 2) + "\n");
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) { save(); throw new Error("ASSERTION FAILED: " + name); }
}
const shot = (target, name) => target.screenshot({ path: join(here, name + ".jpg"), type: "jpeg", quality: 72 });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const settle = () => wait(2500); // the events route writes after it has replied

function sql(query) {
  return execFileSync("docker", ["exec", DB, "psql", "-U", "postgres", "-At", "-c", query], { encoding: "utf8" }).trim();
}
/** Every stored event for one visit, oldest first, as "event path". */
function stored(session) {
  if (!UUID.test(session)) throw new Error("not a session id: " + session);
  const out = sql(`select event || ' ' || path from public.web_events where session_id = '${session}' order by occurred_at, id`);
  return out ? out.split(/\r?\n/) : [];
}

const slug = sql("select slug from public.product_shelf where in_stock and available > 2 order by slug limit 1");
check("an in-stock product exists in the local catalogue", /^[a-z0-9-]+$/.test(slug), slug);
const PRODUCT = "/product/" + slug;

/* ------------------------------------------------------------------ browsers */
// Plain Playwright: navigator.webdriver is true and the User-Agent says HeadlessChrome.
const automated = await chromium.launch();
const probe = await automated.newPage();
const headlessAgent = await probe.evaluate(() => navigator.userAgent);
await probe.close();
const humanAgent = headlessAgent.replace("HeadlessChrome", "Chrome");
// The same engine made to look like a shopper's browser, so the staff rule is tested on its own.
// The User-Agent is set for the whole browser: a send made while a tab closes is issued by the
// browser itself and ignores per-tab overrides, so it would otherwise say HeadlessChrome and be
// dropped by the events route (correctly, but it would hide what this check is measuring).
const human = await chromium.launch({ args: ["--disable-blink-features=AutomationControlled", "--user-agent=" + humanAgent] });

const sent = new Map();
function watch(context) {
  const list = [];
  sent.set(context, list);
  context.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/api/events") list.push(request.postData());
  });
  context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
}
async function humanContext(options = {}) {
  const context = await human.newContext({ userAgent: humanAgent, viewport: { width: 1440, height: 900 }, ...options });
  await context.addInitScript(([key]) => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false, configurable: true });
    try { if (!localStorage.getItem(key)) localStorage.setItem(key, "en"); } catch { /* storage blocked */ }
  }, [LOCALE_KEY]);
  watch(context);
  return context;
}
/** A tab whose visit ID is known in advance, so its rows can be looked up exactly. */
async function pageWithSession(context, session) {
  const page = await context.newPage();
  await page.addInitScript(([key, value]) => {
    try { if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, value); } catch { /* storage blocked */ }
  }, [TAB_KEY, JSON.stringify({ session_id: session, source: "direct", device: "desktop" })]);
  return page;
}
async function browse(page, paths) {
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(2500); // the tracker sends its queue after 1.4 s
  await page.goto("about:blank"); // pagehide: the tracker's last chance to send
}

const staffMark = page => page.evaluate(key => localStorage.getItem(key), STAFF_KEY);
/** The admin overview keeps polling, so it never goes network-idle: wait for load, then a beat. */
async function openAdmin(page) {
  await page.goto(base + "/admin", { waitUntil: "load" });
  await page.waitForTimeout(1500);
}
async function submitSignIn(page, email, password) {
  if (!new URL(page.url()).pathname.startsWith("/admin/sign-in")) await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
}
async function signIn(page, email = OWNER) {
  await submitSignIn(page, email, PASSWORD);
  await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  await page.waitForLoadState("load");
  await page.waitForTimeout(1000);
}
async function failSignIn(page, email = MANAGER) {
  await submitSignIn(page, email, "Wrong-Password-" + Date.now());
  await page.locator("#sign-in-error").filter({ hasText: /do not match/ }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(400);
}
// Admin pages poll in the background, so "networkidle" is unreliable there: wait for load,
// then for the switch itself, which only renders once the page has read this browser's choice.
async function openDevice(page) {
  await page.goto(base + SETTINGS, { waitUntil: "load" });
  const section = page.locator("#settings-device");
  await section.getByRole("radio").first().waitFor({ timeout: 30000 });
  await section.scrollIntoViewIfNeeded();
  return section;
}
const checkedText = async section =>
  ((await section.locator('[role="radio"][aria-checked="true"]').textContent()) ?? "").trim();

try {
  /* ---------------- (a) Signing in marks the device; Store Settings shows Not Counted */
  const staff = await humanContext();
  const admin = await staff.newPage();
  await admin.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  check("(a) the test browser does not identify as automated",
    await admin.evaluate(() => navigator.webdriver === false && !/Headless/.test(navigator.userAgent)));
  check("(a) a fresh browser starts unmarked", (await staffMark(admin)) === null);
  await signIn(admin);
  check("(a) signing in marks this browser as a staff device", (await staffMark(admin)) === "1");
  let section = await openDevice(admin);
  check("(a) Store Settings has the This Device section", (await section.locator("h2").textContent()).trim() === COPY.en.nav);
  check("(a) the switch shows Not Counted", (await checkedText(section)) === COPY.en.skip);
  check("(a) the hint says visits from this device are not counted", await section.getByText(COPY.en.skipHint).isVisible());
  await shot(section, "a-signed-in-not-counted-en-1440");

  // A browser signed in before S0a has no mark; opening the admin adds it.
  await admin.evaluate(key => localStorage.removeItem(key), STAFF_KEY);
  await openAdmin(admin);
  check("(a) opening the admin while signed in marks an unmarked browser", (await staffMark(admin)) === "1");

  /* ---------------- (d) A staff-marked device records nothing */
  const staffSession = randomUUID();
  results.sessions.staffNotCounted = staffSession;
  const staffShop = await pageWithSession(staff, staffSession);
  const before = sent.get(staff).length;
  await browse(staffShop, ["/", "/shop", PRODUCT, "/contact", "/checkout"]);
  await staffShop.close();
  check("(d) staff device: the browser sent nothing to /api/events", sent.get(staff).length === before, sent.get(staff).length - before);
  await settle();
  check("(d) staff device: web_events has no rows for its visit", stored(staffSession).length === 0, stored(staffSession));

  /* ---------------- (b) Switching to Counted saves and survives a reload */
  section = await openDevice(admin);
  await section.getByRole("radio", { name: COPY.en.count, exact: true }).click();
  await section.getByRole("status").filter({ hasText: COPY.en.saved }).waitFor({ timeout: 10000 });
  check("(b) choosing Counted shows the saved message", true, COPY.en.saved);
  check("(b) the browser now holds the Counted choice", (await staffMark(admin)) === "0");
  check("(b) the hint now says visits are counted", await section.getByText(COPY.en.countHint).isVisible());
  await admin.waitForTimeout(600);
  await shot(section, "b-counted-saved-en-1440");
  await admin.reload({ waitUntil: "load" });
  section = admin.locator("#settings-device");
  await section.getByRole("radio").first().waitFor({ timeout: 30000 });
  await section.scrollIntoViewIfNeeded();
  check("(b) after a reload the switch still shows Counted", (await checkedText(section)) === COPY.en.count);
  check("(b) after a reload the stored choice is still Counted", (await staffMark(admin)) === "0");
  check("(b) the saved message does not linger after the reload",
    ((await section.getByRole("status").textContent()) ?? "").trim() === "");
  await shot(section, "b-counted-after-reload-en-1440");
  await openAdmin(admin);
  check("(b) opening the admin again does not overwrite Counted", (await staffMark(admin)) === "0");

  // The switch has an effect: a Counted staff device is recorded like a customer.
  const countedSession = randomUUID();
  results.sessions.staffCounted = countedSession;
  const countedShop = await pageWithSession(staff, countedSession);
  await browse(countedShop, ["/", "/shop"]);
  await countedShop.close();
  await settle();
  const countedRows = stored(countedSession);
  check("(b) a staff device set to Counted is recorded", countedRows.includes("page_view /") && countedRows.includes("page_view /shop"), countedRows);

  /* ---------------- (c) A failed sign-in does not mark the device */
  const failing = await humanContext();
  const failPage = await failing.newPage();
  await failPage.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await failSignIn(failPage);
  check("(c) a failed sign-in leaves a fresh browser unmarked", (await staffMark(failPage)) === null);
  await shot(failPage, "c-failed-sign-in-unmarked-en-1440");
  const failedSession = randomUUID();
  results.sessions.afterFailedSignIn = failedSession;
  const failedShop = await pageWithSession(failing, failedSession);
  await browse(failedShop, ["/"]);
  await failedShop.close();
  await settle();
  check("(c) that browser's shop visits are still recorded", stored(failedSession).includes("page_view /"), stored(failedSession));
  await signIn(failPage, MANAGER);
  check("(c) a later correct sign-in in the same browser marks it", (await staffMark(failPage)) === "1");
  await failing.close();

  for (const [value, label] of [["0", "Counted"], ["1", "Not Counted"]]) {
    const context = await humanContext();
    const page = await context.newPage();
    await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
    await page.evaluate(([key, v]) => localStorage.setItem(key, v), [STAFF_KEY, value]);
    await failSignIn(page);
    check(`(c) a failed sign-in leaves an earlier ${label} choice alone`, (await staffMark(page)) === value);
    await context.close();
  }

  /* ---------------- (d) An unmarked shopper is recorded; checkout needs something to buy */
  const shopper = await humanContext();
  const shop = await shopper.newPage();
  for (const path of ["/", "/shop", PRODUCT, "/checkout"]) {
    await shop.goto(base + path, { waitUntil: "networkidle" });
    await shop.waitForTimeout(500);
  }
  await shop.waitForTimeout(2500);
  const shopperSession = JSON.parse((await shop.evaluate(key => sessionStorage.getItem(key), TAB_KEY)) ?? "null")?.session_id;
  results.sessions.shopper = shopperSession;
  check("(d) the shopper's browser started a visit", UUID.test(shopperSession ?? ""), shopperSession);
  check("(d) the shopper's browser sent events", sent.get(shopper).length > 0, sent.get(shopper).length);
  check("(d) browsing the shop never marks a browser as staff", (await staffMark(shop)) === null);
  await settle();
  let rows = stored(shopperSession);
  const expected = ["session_start /", "page_view /", "page_view /shop", `page_view ${PRODUCT}`, `product_view ${PRODUCT}`, "page_view /checkout"];
  check("(d) unmarked shopper: the visit, every page and the product view are stored", expected.every(row => rows.includes(row)), rows);
  check("(d) checkout with an empty cart is not a checkout start", !rows.some(row => row.startsWith("checkout_start")));

  await shop.goto(base + PRODUCT, { waitUntil: "networkidle" });
  await shop.getByRole("button", { name: /add to cart/i }).first().click();
  await shop.waitForTimeout(1200);
  await shop.goto(base + "/checkout", { waitUntil: "networkidle" });
  await shop.waitForTimeout(2500);
  await shop.goto("about:blank");
  await settle();
  rows = stored(shopperSession);
  check("(d) adding to the cart is stored", rows.some(row => row.startsWith("cart_add")), rows);
  check("(d) checkout with an item counts exactly once", rows.filter(row => row.startsWith("checkout_start")).length === 1, rows);
  await shopper.close();

  /* ---------------- Automated browsers record nothing */
  const bot = await automated.newContext({ viewport: { width: 1440, height: 900 } });
  watch(bot);
  const botSession = randomUUID();
  results.sessions.automatedBrowser = botSession;
  const botPage = await pageWithSession(bot, botSession);
  await botPage.goto(base + "/", { waitUntil: "networkidle" });
  check("(auto) plain Playwright reports navigator.webdriver and HeadlessChrome",
    await botPage.evaluate(() => navigator.webdriver === true && /HeadlessChrome/.test(navigator.userAgent)));
  await browse(botPage, ["/shop", PRODUCT]);
  check("(auto) an automated browser sends nothing to /api/events", sent.get(bot).length === 0, sent.get(bot).length);
  await settle();
  check("(auto) web_events has no rows for the automated browser", stored(botSession).length === 0);
  await bot.close();

  // The events route itself drops obvious headless browsers and crawlers by User-Agent.
  const agents = {
    headlessChrome: headlessAgent,
    googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    ordinaryChrome: humanAgent,
    cubotPhone: "Mozilla/5.0 (Linux; Android 13; Cubot KingKong 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  };
  for (const [name, agent] of Object.entries(agents)) {
    const session = randomUUID();
    const response = await fetch(base + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": agent },
      body: JSON.stringify({ session_id: session, source: "direct", device: "desktop",
        events: [{ event: "session_start", path: "/", locale: "en" }, { event: "page_view", path: "/", locale: "en" }] }),
    });
    results.server[name] = { session, status: response.status };
  }
  await settle();
  for (const entry of Object.values(results.server)) entry.rows = stored(entry.session).length;
  check("(auto) the events route answers every caller the same way (204)", Object.values(results.server).every(entry => entry.status === 204), results.server);
  check("(auto) HeadlessChrome User-Agent: nothing stored", results.server.headlessChrome.rows === 0);
  check("(auto) Googlebot User-Agent: nothing stored", results.server.googlebot.rows === 0);
  check("(auto) ordinary Chrome User-Agent: stored", results.server.ordinaryChrome.rows === 2);
  check("(auto) a real phone whose name contains 'bot' (Cubot): stored", results.server.cubotPhone.rows === 2);

  /* ---------------- (e) Readable and centred at 390, 1440 and 2560, in English and Swahili */
  const state = await staff.storageState();
  for (const lang of ["en", "sw"]) {
    for (const width of [390, 1440, 2560]) {
      const phone = width === 390;
      const context = await humanContext({
        storageState: state,
        viewport: { width, height: phone ? 844 : width === 2560 ? 1440 : 900 },
        deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone,
      });
      await context.addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
      const page = await context.newPage();
      // Alternate the starting state so both choices are photographed.
      const startCounted = width === 1440;
      await openAdmin(page);
      await page.evaluate(([key, v]) => localStorage.setItem(key, v), [STAFF_KEY, startCounted ? "1" : "0"]);
      const t = COPY[lang];
      const where = `${lang} ${width}px`;
      const device = await openDevice(page);
      check(`(e) ${where}: heading reads ${t.nav}`, (await device.locator("h2").textContent()).trim() === t.nav);
      const target = startCounted ? t.count : t.skip;
      await device.getByRole("radio", { name: target, exact: true }).click();
      await device.getByRole("status").filter({ hasText: t.saved }).waitFor({ timeout: 10000 });
      await page.waitForTimeout(800); // let the thumb finish sliding
      check(`(e) ${where}: ${target} is selected with the hint "${(startCounted ? t.countHint : t.skipHint).slice(0, 32)}..."`,
        (await checkedText(device)) === target && await device.getByText(startCounted ? t.countHint : t.skipHint).isVisible());
      const m = await page.evaluate(measureDevice);
      results.layout.push({ lang, width, selected: target, ...m });
      for (const option of m.options) {
        check(`(e) ${where}: "${option.label}" text is centred in its half (dx ${option.dx}, dy ${option.dy} px)`,
          Math.abs(option.dx) <= 1.5 && Math.abs(option.dy) <= 1.5);
        check(`(e) ${where}: "${option.label}" fits, ${option.fontPx}px, contrast ${option.contrast}:1`,
          option.fits && option.fontPx >= 13 && option.contrast >= 4.5);
      }
      check(`(e) ${where}: both halves are the same width (${m.options.map(o => o.width).join(" / ")} px)`,
        Math.abs(m.options[0].width - m.options[1].width) <= 1);
      check(`(e) ${where}: the switch is at least 40 px tall (${m.options[0].height} px)`, m.options[0].height >= 40);
      for (const [name, text] of Object.entries(m.texts)) {
        check(`(e) ${where}: ${name} fits, ${text.fontPx}px, contrast ${text.contrast}:1`,
          !text.overflow && text.fontPx >= 12 && text.contrast >= 4.5);
      }
      check(`(e) ${where}: the saved tick sits level with its text (dy ${m.statusIconDy} px)`, Math.abs(m.statusIconDy) <= 2);
      check(`(e) ${where}: the card lines up with the Contact card (left ${m.cardVsContact.dLeft}, width ${m.cardVsContact.dWidth} px)`,
        Math.abs(m.cardVsContact.dLeft) <= 1 && Math.abs(m.cardVsContact.dWidth) <= 1);
      check(`(e) ${where}: no sideways scrolling (${m.overflowX} px)`, m.overflowX <= 0);
      await shot(device, `e-${lang}-${width}`);
      if (lang === "en") {
        await device.evaluate(el => el.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(400);
        await shot(page, `e-en-${width}-page`);
      }
      await context.close();
    }
  }
  await staff.close();

  check("no uncaught page errors in any test browser", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  save();
  await automated.close();
  await human.close();
}

/** Runs in the page: geometry, size and contrast of the This Device card. */
function measureDevice() {
  const section = document.getElementById("settings-device");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rgba = css => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, under) => {
    const a = top[3] + under[3] * (1 - top[3]);
    return [0, 1, 2].map(i => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / (a || 1)).concat(a);
  };
  const backdrop = el => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] > 0.99) break; }
    }
    return layers.reverse().reduce((acc, layer) => over(layer, acc), [255, 255, 255, 1]);
  };
  const lum = c => {
    const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = el => {
    const bg = backdrop(el);
    const fg = over(rgba(getComputedStyle(el).color), bg);
    const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  };
  const textEl = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT,
      { acceptNode: n => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    const node = walker.nextNode();
    return node ? node.parentElement : el;
  };
  const textBox = node => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); };
  const centre = b => [b.left + b.width / 2, b.top + b.height / 2];
  const round = v => Math.round(v * 10) / 10;

  const group = section.querySelector('[role="radiogroup"]');
  const radios = [...group.querySelectorAll('[role="radio"]')];
  const copies = [...group.querySelectorAll(".rubber-segment__thumb .rubber-segment__copy")];
  const active = radios.findIndex(r => r.getAttribute("aria-checked") === "true");
  const options = radios.map((radio, i) => {
    const box = radio.getBoundingClientRect();
    const visible = i === active && copies[i] ? copies[i] : radio; // the active label is drawn on the thumb
    const [bx, by] = centre(box);
    const [tx, ty] = centre(textBox(visible));
    const ink = textEl(visible);
    return {
      label: radio.textContent.trim(), active: i === active,
      width: round(box.width), height: round(box.height), dx: round(tx - bx), dy: round(ty - by),
      fits: radio.scrollWidth <= radio.clientWidth + 1 && textBox(radio).width <= box.width + 0.5,
      fontPx: parseFloat(getComputedStyle(ink).fontSize), contrast: contrast(ink),
    };
  });

  const field = section.querySelector(":scope > div");
  const status = field.querySelector('[role="status"]');
  const pick = {
    heading: section.querySelector("h2"),
    intro: section.querySelector(":scope > p"),
    label: field.querySelector(":scope > span"),
    hint: field.querySelector(":scope > p:not([role])"),
    "saved message": status,
    note: section.querySelector(":scope > p:last-of-type"),
  };
  const texts = {};
  for (const [name, el] of Object.entries(pick)) {
    if (!el) { texts[name] = { missing: true, overflow: true, fontPx: 0, contrast: 0 }; continue; }
    const ink = textEl(el);
    texts[name] = {
      overflow: el.scrollWidth > el.clientWidth + 1,
      fontPx: parseFloat(getComputedStyle(ink).fontSize),
      contrast: contrast(ink),
    };
  }
  const icon = status.querySelector("svg");
  const words = [...status.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
  const statusIconDy = icon && words ? round(centre(icon.getBoundingClientRect())[1] - centre(textBox(words))[1]) : 99;

  const card = section.getBoundingClientRect();
  const contact = document.getElementById("settings-contact").getBoundingClientRect();
  const main = (section.closest("main") ?? document.body).getBoundingClientRect();
  return {
    options, texts, statusIconDy,
    switchWidth: round(group.getBoundingClientRect().width),
    cardWidth: round(card.width),
    cardInMain: { left: round(card.left - main.left), right: round(main.right - card.right), mainWidth: round(main.width) },
    cardVsContact: { dLeft: round(card.left - contact.left), dWidth: round(card.width - contact.width) },
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
  };
}
