// LOCAL STACK ONLY. Browser check for analytics S14: tagged-link rows, the visible
// tagged-link filter and the Share-link helper on Website Journey.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187), built
// and started after `. ./scripts/dev/Use-LocalSupabase.ps1`. Reads raw events from the
// local database container as postgres (web_events grants nothing to API roles). Uses the
// throwaway local Owner from docs/qa/ADM-WEBSITE/seed-local-staff.mjs.
//
//   . ./scripts/dev/Use-LocalSupabase.ps1
//   node docs/qa/ANALYTICS-S14/check.mjs
//
// Synthetic tagged sessions are added for today so the rows show both a rate and "too
// early"; they are deleted again at the end. Every claim is asserted; results.json keeps
// the numbers.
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
const DB = "supabase_db_jojo-usafi"; // the stack behind 127.0.0.1:54321
const OWNER = "proof.owner@example.test";
const PASSWORD = "Local-Proof-2026-x!"; // throwaway, local database only
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const COPY = {
  en: {
    tagged: "Sessions by tagged link", share: "Share a tracked link", place: "Where will you post it?",
    page: "Page", product: "Product", pageProduct: "A product", language: "Language", copy: "Copy link",
    copied: "Copied", tooEarly: "Too early to tell", withOrder: "With an order", taggedLink: "Tagged link",
    untagged: "Untagged sessions", apply: "Apply", reset: "Clear filters",
    labels: { "wa-status": "WhatsApp Status", "flyer-qr": "Flyer (QR)", "instagram-bio": "Instagram bio", tiktok: "TikTok", "wa-broadcast": "WhatsApp broadcast" },
    reasons: { flyer: "Only 2 sessions placed an order. A rate needs at least 5.", instagram: "Only 12 sessions. A rate needs at least 30.", tiktok: "Only 1 session. A rate needs at least 30." },
  },
  sw: {
    tagged: "Vipindi kwa kiungo maalum", share: "Shiriki kiungo maalum", place: "Utakiweka wapi?",
    page: "Ukurasa", product: "Bidhaa", pageProduct: "Bidhaa moja", language: "Lugha", copy: "Nakili kiungo",
    copied: "Kiungo kimenakiliwa", tooEarly: "Bado ni mapema kusema", withOrder: "Vyenye agizo", taggedLink: "Kiungo maalum",
    untagged: "Vipindi visivyo na kiungo maalum",
    labels: { "wa-status": "WhatsApp Status", "flyer-qr": "Kipeperushi (QR)", "instagram-bio": "Wasifu wa Instagram", tiktok: "TikTok", "wa-broadcast": "Ujumbe wa WhatsApp kwa wengi" },
    reasons: { flyer: "Vipindi 2 tu vyenye agizo. Asilimia inahitaji angalau 5.", instagram: "Vipindi 12 tu. Asilimia inahitaji angalau 30.", tiktok: "Kipindi 1 tu. Asilimia inahitaji angalau 30." },
  },
};

const results = { base, checks: [], fixtures: {}, visit: {}, layout: [], pageErrors: [] };
const save = () => writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 2) + "\n");
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) { save(); throw new Error("ASSERTION FAILED: " + name); }
}
/** Rows fade in as they scroll into view (AnimatedList): bring the panel in, let that finish, then capture. */
async function shot(target, name) {
  const page = target.page();
  await page.mouse.move(0, 0); // no stray hover underline in the picture
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  // A panel taller than a phone screen is stitched together; keep the fixed bars out of it.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("body *")) {
      if (["fixed", "sticky"].includes(getComputedStyle(el).position)) { el.dataset.shotVisibility = el.style.visibility; el.style.visibility = "hidden"; }
    }
  });
  await target.screenshot({ path: join(here, name + ".jpg"), type: "jpeg", quality: 72 });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("[data-shot-visibility]")) { el.style.visibility = el.dataset.shotVisibility; delete el.dataset.shotVisibility; }
  });
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();
function stored(session) {
  if (!UUID.test(session)) throw new Error("not a session id: " + session);
  const out = sql(`select source||' '||coalesce(campaign,'-')||' '||locale||' '||event||' '||path from public.web_events where session_id='${session}' order by occurred_at,id;`);
  return out ? out.split(/\r?\n/) : [];
}

/* ------------------------------------------------- synthetic tagged sessions, today */
// [sessions, sessions with an order]: one link with enough data for a rate, the plan's
// own "35 flyer visits" too-early example, and a link with too few sessions.
const FIXTURES = { "wa-status": [42, 6], "flyer-qr": [35, 2], "instagram-bio": [12, 0] };
const orders = sql(`select id from public.orders o where not exists (select from public.web_events e where e.order_id=o.id) order by placed_at desc limit 8;`).split(/\r?\n/).filter(Boolean);
if (orders.length < 8) throw new Error("need 8 local orders without a web event");
const fixtureSessions = [];
{
  const values = [];
  let next = 0;
  for (const [campaign, [sessions, withOrder]] of Object.entries(FIXTURES)) {
    results.fixtures[campaign] = { sessions, withOrder };
    for (let i = 0; i < sessions; i++) {
      const id = randomUUID();
      fixtureSessions.push(id);
      values.push(`('${id}','page_view','/shop','en','campaign','mobile','${campaign}',now()-interval '40 minutes',null)`);
      if (i < withOrder) values.push(`('${id}','order_placed','/checkout','en','campaign','mobile','${campaign}',now()-interval '35 minutes','${orders[next++]}')`);
    }
  }
  sql(`insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,order_id) values ${values.join(",")};`);
}
// Removes the synthetic sessions and, once its rows are saved in results.json, the real
// visit too, so the next run starts from the same counts.
const cleanup = () => sql(`delete from public.web_events where session_id = any(array[${
  [...fixtureSessions, ...(UUID.test(results.visit.session ?? "") ? [results.visit.session] : [])].map(id => `'${id}'`).join(",")}]);`);

/* ------------------------------------------------------------------- browsers */
const probe = await chromium.launch();
const agent = (await (await probe.newPage()).evaluate(() => navigator.userAgent)).replace("HeadlessChrome", "Chrome");
await probe.close();
// Looks like a shopper's browser, browser-wide, so even sends made as a tab closes count
// (see docs/qa/ANALYTICS-S0a/REPORT.md, "the goodbye send").
const browser = await chromium.launch({ args: ["--disable-blink-features=AutomationControlled", "--user-agent=" + agent] });
const watch = context => context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
async function open(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#campaigns").waitFor({ timeout: 30000 });
  await page.waitForTimeout(2800); // counters finish counting up
}
/** Each row as a screen reader hears it: counters draw an aria-hidden copy beside the final value. */
const rowsOf = page => page.locator("#campaigns li").evaluateAll(items => items.map(item => {
  const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
  const words = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.closest('[aria-hidden="true"]')) words.push(node.textContent);
  }
  return words.join(" ").replace(/\s+/g, " ").trim();
}));
async function pick(scope, label, option) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await scope.page().getByRole("option", { name: option, exact: true }).click();
  await scope.page().waitForTimeout(300);
}

try {
  /* ---------------------------------------------- the Owner's Website Journey (EN) */
  const login = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  watch(login);
  await login.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  await login.addCookies([{ name: "jojo_admin_lang", value: "en", url: base }]);
  const admin = await login.newPage();
  await admin.goto(base + "/admin/sign-in", { waitUntil: "load" });
  await admin.locator("#email").fill(OWNER);
  await admin.locator("#password").fill(PASSWORD);
  await admin.locator('button[type="submit"]').click();
  await admin.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  await open(admin, JOURNEY);
  const t = COPY.en;

  let rows = await rowsOf(admin);
  results.rowsBefore = rows;
  const row = label => rows.find(text => text.startsWith(label + " ")) ?? "";
  check("rows follow the database ranking, untagged last", rows[0].startsWith(t.labels["wa-status"]) && rows.at(-1).startsWith(t.untagged), rows);
  check("WhatsApp Status: 42 sessions, 6 with an order and a rate (enough data)",
    /^WhatsApp Status 42 With an order · 6 14\.3%$/.test(row(t.labels["wa-status"])), row(t.labels["wa-status"]));
  check("Flyer (QR): 35 sessions but only 2 orders, so too early with the reason, no percentage",
    row(t.labels["flyer-qr"]) === `Flyer (QR) 35 ${t.withOrder} · 2 ${t.tooEarly} ${t.reasons.flyer}`, row(t.labels["flyer-qr"]));
  check("Instagram bio: 12 sessions, too early with the reason",
    row(t.labels["instagram-bio"]) === `Instagram bio 12 ${t.withOrder} · 0 ${t.tooEarly} ${t.reasons.instagram}`, row(t.labels["instagram-bio"]));
  check("no percentage appears on a too-early row", rows.filter(text => text.includes(t.tooEarly)).every(text => !text.includes("%")));
  await shot(admin.locator("#campaigns"), "rows-en-1440");

  /* ------------------------------------------------- Share a tracked link → copy */
  const share = admin.locator("#share");
  await share.scrollIntoViewIfNeeded();
  await pick(share, t.place, t.labels.tiktok);
  await pick(share, t.page, t.pageProduct);
  const slug = await share.locator('select[name="share-product"]').inputValue();
  check("a product is chosen", /^[a-z0-9-]+$/.test(slug), slug);
  await share.getByRole("radio", { name: "Kiswahili", exact: true }).click();
  await admin.waitForTimeout(400);
  const link = (await share.locator("code").innerText()).trim();
  const expected = `${base}/sw/product/${slug}?src=tiktok`;
  check("the link has the Kiswahili prefix, the product and src=tiktok", link === expected, link);
  await share.getByRole("button", { name: t.copy }).click();
  await share.getByRole("button", { name: t.copied }).waitFor({ timeout: 5000 });
  check(`the button confirms "${t.copied}"`, true);
  const clipboard = await admin.evaluate(() => navigator.clipboard.readText());
  check("the clipboard holds exactly that link", clipboard === link, clipboard);
  await shot(share, "share-copied-en-1440");
  await admin.waitForTimeout(3000);
  check("the confirmation returns to Copy link after a moment", await share.getByRole("button", { name: t.copy }).isVisible());
  await share.getByRole("radio", { name: "English", exact: true }).click();
  await admin.waitForTimeout(300);
  check("English drops the prefix", (await share.locator("code").innerText()).trim() === `${base}/product/${slug}?src=tiktok`);
  results.visit.link = link;

  /* ---------------------------------------- the copied link in a fresh browser */
  const fresh = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  watch(fresh);
  const shopper = await fresh.newPage();
  await shopper.goto(clipboard, { waitUntil: "load" });
  await shopper.waitForTimeout(3000);
  check("the shopper's browser is not automated and not staff", await shopper.evaluate(() =>
    navigator.webdriver === false && localStorage.getItem("jojo.staff-device") === null));
  check("the link opened the Kiswahili product page", new URL(shopper.url()).pathname === `/sw/product/${slug}`, shopper.url());
  const session = JSON.parse((await shopper.evaluate(() => sessionStorage.getItem("jojo.tab.v1"))) ?? "null")?.session_id;
  results.visit.session = session;
  check("the visit started a session", UUID.test(session ?? ""), session);
  await shopper.goto("about:blank");
  await wait(2500);
  const visit = stored(session);
  results.visit.rows = visit;
  check("the local database recorded source=campaign, campaign=tiktok, in Kiswahili, on that product",
    visit.length >= 3 && visit.every(line => line.startsWith("campaign tiktok sw ")) &&
    visit.includes(`campaign tiktok sw page_view /product/${slug}`) && visit.includes(`campaign tiktok sw product_view /product/${slug}`), visit);
  await fresh.close();

  await open(admin, JOURNEY);
  rows = await rowsOf(admin);
  check("Website Journey now lists TikTok with 1 session, too early",
    row(t.labels.tiktok) === `TikTok 1 ${t.withOrder} · 0 ${t.tooEarly} ${t.reasons.tiktok}`, row(t.labels.tiktok));

  /* -------------------------------------------------- the visible campaign filter */
  const filters = admin.locator("form").filter({ has: admin.locator('select[name="campaign"]') });
  await pick(filters, t.taggedLink, t.labels.tiktok);
  await filters.getByRole("button", { name: t.apply, exact: true }).click();
  await admin.waitForURL(url => url.searchParams.get("campaign") === "tiktok", { timeout: 20000 });
  await admin.waitForTimeout(2800);
  check("applying the control writes ?campaign=tiktok", new URL(admin.url()).searchParams.get("campaign") === "tiktok");
  check("the control shows TikTok", await filters.locator('select[name="campaign"]').inputValue() === "tiktok");
  rows = await rowsOf(admin);
  check("the rows narrow to TikTok alone", rows.length === 1 && rows[0].startsWith("TikTok 1 "), rows);
  await shot(admin.locator("form").filter({ has: admin.locator('select[name="campaign"]') }).locator("xpath=.."), "filter-applied-en-1440");

  await open(admin, JOURNEY + "&campaign=wa-status");
  check("an address with ?campaign=wa-status selects it in the control",
    await filters.locator('select[name="campaign"]').inputValue() === "wa-status");
  rows = await rowsOf(admin);
  check("…and narrows the rows to WhatsApp Status", rows.length === 1 && rows[0].startsWith("WhatsApp Status 42 "), rows);
  await open(admin, JOURNEY + "&campaign=Asha%200712");
  check("an address with text off the list is ignored", await filters.locator('select[name="campaign"]').inputValue() === "");
  await filters.getByRole("link", { name: t.reset }).click();
  await admin.waitForURL(url => !url.searchParams.has("campaign"), { timeout: 20000 });
  check("Clear filters removes the campaign from the address", !new URL(admin.url()).searchParams.has("campaign"));
  const state = await login.storageState();
  await login.close();

  /* -------------------------- layout: 390, 1440 and 2560, English and Kiswahili */
  for (const lang of ["en", "sw"]) for (const width of [390, 1440, 2560]) {
    const phone = width === 390;
    const context = await browser.newContext({ storageState: state, viewport: { width, height: phone ? 844 : width === 2560 ? 1440 : 1000 },
      deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
    watch(context);
    await context.addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
    const page = await context.newPage();
    await open(page, JOURNEY);
    const c = COPY[lang], where = `${lang} ${width}px`;
    check(`(${where}) panels read "${c.tagged}" and "${c.share}"`,
      (await page.locator("#campaigns h2").innerText()) === c.tagged && (await page.locator("#share h2").innerText()) === c.share);
    const listed = await rowsOf(page);
    check(`(${where}) WhatsApp Status shows a rate; Flyer shows "${c.tooEarly}"`,
      listed.some(text => text.startsWith(c.labels["wa-status"] + " 42 ") && text.endsWith("14.3%")) &&
      listed.some(text => text.startsWith(c.labels["flyer-qr"] + " 35 ") && text.includes(c.tooEarly) && text.endsWith(c.reasons.flyer)));
    // The longest place label, to prove it fits.
    const box = page.locator("#share");
    await pick(box, c.place, c.labels["wa-broadcast"]);
    const m = await page.evaluate(measure);
    results.layout.push({ lang, width, ...m });
    check(`(${where}) no sideways scrolling (${m.overflowX}px)`, m.overflowX <= 0);
    check(`(${where}) every dropdown option fits when chosen (${m.selects.length} dropdowns)`, m.selects.every(s => s.fits), m.selects.filter(s => !s.fits));
    check(`(${where}) row names and numbers sit on one line, centred (max ${m.rowDy}px)`, m.rowDy <= 1.5);
    check(`(${where}) the too-early mark is level with its words (max ${m.earlyDy}px)`, m.earlyDy <= 1.5);
    check(`(${where}) no row text is cut off`, m.cut.length === 0, m.cut);
    check(`(${where}) every row is shown, none behind an inner scroll (${m.hiddenRows}px hidden)`, m.hiddenRows <= 1);
    check(`(${where}) the copy icon is level with its words (${m.copyDy}px)`, Math.abs(m.copyDy) <= 1.5);
    check(`(${where}) the language halves are equal and centred (dx ${m.segment.dx}, dy ${m.segment.dy})`,
      Math.abs(m.segment.dx) <= 1.5 && Math.abs(m.segment.dy) <= 1.5 && m.segment.equal);
    check(`(${where}) the whole link is visible (wraps, no overflow)`, m.linkFits);
    check(`(${where}) text is at least 12px with contrast 4.5:1 or more (min ${m.minFont}px, ${m.minContrast}:1)`,
      m.minFont >= 12 && m.minContrast >= 4.5);
    await shot(page.locator("form").filter({ has: page.locator('select[name="campaign"]') }).locator("xpath=.."), `${lang}-${width}-filters`);
    await shot(page.locator("#campaigns"), `${lang}-${width}-rows`);
    await shot(box, `${lang}-${width}-share`);
    await context.close();
  }

  check("no uncaught page errors in any browser", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  cleanup();
  results.cleanedUp = sql(`select count(*) from public.web_events where session_id = any(array[${
    [...fixtureSessions, ...(UUID.test(results.visit.session ?? "") ? [results.visit.session] : [])].map(id => `'${id}'`).join(",")}]);`) === "0";
  save();
  await browser.close();
}

/** Runs in the page: geometry, fit, size and contrast of the S14 parts. */
function measure() {
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const round = v => Math.round(v * 10) / 10;
  const centreY = r => r.top + r.height / 2;
  const textBox = node => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); };
  const rgba = css => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = "rgba(0,0,0,0)"; canvas.fillStyle = css; canvas.fillRect(0, 0, 1, 1); const d = canvas.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, under) => { const a = top[3] + under[3] * (1 - top[3]); return [0, 1, 2].map(i => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / (a || 1)).concat(a); };
  const backdrop = el => { const layers = []; for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] > 0.99) break; } } return layers.reverse().reduce((acc, l) => over(l, acc), [255, 255, 255, 1]); };
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = el => { const bg = backdrop(el); const fg = over(rgba(getComputedStyle(el).color), bg); const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

  const selects = [...document.querySelectorAll("select.glide-select__native")].map(select => {
    const cs = getComputedStyle(select);
    canvas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const room = select.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 22;
    const widest = Math.max(...[...select.options].map(o => canvas.measureText(o.text).width));
    return { name: select.name, room: round(room), widest: round(widest), fits: widest <= room };
  });

  const rows = [...document.querySelectorAll("#campaigns li > *")];
  let rowDy = 0, earlyDy = 0;
  const cut = [];
  const texts = [];
  for (const row of rows) {
    const [label, number] = [row.querySelector(":scope > span"), row.querySelector(":scope > b")];
    rowDy = Math.max(rowDy, Math.abs(centreY(textBox(label)) - centreY(textBox(number))));
    for (const el of [label, number, ...row.querySelectorAll("small, small span")]) {
      if (el.closest('[aria-hidden="true"], .sr-only') || getComputedStyle(el).display === "inline") continue;
      if (el.scrollWidth > el.clientWidth + 1) cut.push(`${el.tagName} ${el.scrollWidth}>${el.clientWidth} "${el.textContent.trim().slice(0, 40)}"`);
      if (el.firstChild?.nodeType === 3) texts.push(el);
    }
    texts.push(label, number);
    // Production class names are hashed: find the too-early group by shape. A rate group
    // holds one child (the number); a too-early group holds two (the mark, the reason).
    const second = row.querySelector("small > span:nth-child(2)");
    const mark = second?.children.length === 2 ? second.firstElementChild : null;
    if (mark) {
      const words = [...mark.childNodes].find(n => n.nodeType === 3);
      const before = getComputedStyle(mark, "::before");
      // The ::before circle is a flex item centred in the mark; compare the words with the mark's own centre.
      earlyDy = Math.max(earlyDy, Math.abs(centreY(textBox(words)) - centreY(mark.getBoundingClientRect())));
      if (parseFloat(before.height) < 8) earlyDy = 99;
      texts.push(mark);
    }
  }

  const share = document.getElementById("share");
  const button = [...share.querySelectorAll("button")].find(b => b.querySelector(".admin-button-content"));
  const content = button.querySelector(".admin-button-content");
  const icon = content.querySelector("svg");
  const words = [...content.childNodes].find(n => n.nodeType === 3);
  const copyDy = round(centreY(icon.getBoundingClientRect()) - centreY(textBox(words)));
  const radios = [...share.querySelectorAll('[role="radio"]')];
  const widths = radios.map(r => r.getBoundingClientRect().width);
  const offsets = radios.map(radio => {
    const b = radio.getBoundingClientRect(), t = textBox(radio);
    return [t.left + t.width / 2 - (b.left + b.width / 2), centreY(t) - centreY(b)];
  });
  const segment = { equal: Math.abs(widths[0] - widths[1]) <= 1,
    dx: round(Math.max(...offsets.map(o => Math.abs(o[0])))), dy: round(Math.max(...offsets.map(o => Math.abs(o[1])))) };
  const link = share.querySelector("code");
  texts.push(link, content, ...share.querySelectorAll("label > span, div > span, p"));

  const readable = texts.filter(el => el && el.textContent.trim() && el.getClientRects().length);
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    selects, rowDy: round(rowDy), earlyDy: round(earlyDy), cut, copyDy, segment,
    hiddenRows: (() => { const list = document.querySelector("#campaigns ol"); return list ? list.scrollHeight - list.clientHeight : 0; })(),
    linkFits: link.scrollWidth <= link.clientWidth + 1 && link.textContent.length > 20,
    minFont: Math.min(...readable.map(el => parseFloat(getComputedStyle(el).fontSize))),
    minContrast: round(Math.min(...readable.map(contrast))),
  };
}
