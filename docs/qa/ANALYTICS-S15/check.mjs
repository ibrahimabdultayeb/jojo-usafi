// LOCAL STACK ONLY. Browser check for analytics S15 on Website Journey: "Split by", the
// split buying steps, "Where visitors leave" and the abandoned-checkout detail.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187), built and
// started against the THROWAWAY local stack jojo-s15 (API 127.0.0.1:63321), so the shared local
// database and other workers are untouched. Uses the throwaway local Owner from
// docs/qa/ADM-WEBSITE/seed-local-staff.mjs. Reads and writes the database container as postgres.
//
//   . ./tmp/s15run/Use-S15Supabase.ps1      (git-ignored runner; see REPORT.md)
//   node docs/qa/ANALYTICS-S15/check.mjs
//
// Synthetic visits and orders are added for today and deleted again at the end. Every expected
// number below is worked out in this file from the visit list, independently of the SQL.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
if (!/^http:\/\/127\.0\.0\.1:63321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
  throw new Error("BLOCKED: run . ./tmp/s15run/Use-S15Supabase.ps1 first (throwaway jojo-s15 stack)");
}
const DB = "supabase_db_jojo-s15";
const OWNER = "proof.owner@example.test";
const PASSWORD = "Local-Proof-2026-x!"; // throwaway, local database only
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const STEPS = ["product_view", "cart_add", "checkout_start", "order_placed"];
const COPY = {
  en: {
    funnel: "Purchase funnel", splitBy: "Split by", exits: "Where visitors leave", abandoned: "Started checkout but did not send",
    titles: { locale: "Buying steps by language", device: "Buying steps by device" },
    tooEarly: "Too early to tell", weakest: "Weakest step", all: "All sessions", other: "Other", includes: "Includes ",
    device: "Device", mobile: "Mobile", desktop: "Desktop", tablet: "Tablet", apply: "Apply", reset: "Clear filters",
    reached: "Opened checkout with a cart", notSent: "Did not send", labelLanguage: "Language",
    pages: { "/": "Home", "/shop": "Shop", "/product": "Product pages", "/cart": "Cart", "/checkout": "Checkout", "/contact": "Contact", "/track-order": "Track order" },
  },
  sw: {
    funnel: "Hatua za ununuzi", splitBy: "Gawanya kwa", exits: "Mahali wageni wanapoondoka", abandoned: "Walianza malipo lakini hawakutuma agizo",
    titles: { locale: "Hatua za ununuzi kwa lugha", device: "Hatua za ununuzi kwa kifaa" },
    tooEarly: "Bado ni mapema kusema", weakest: "Hatua dhaifu zaidi", all: "Vipindi vyote", other: "Mengineyo", includes: "Yanajumuisha ",
    device: "Kifaa", mobile: "Simu", desktop: "Kompyuta", tablet: "Kishikwambi", apply: "Tumia", reset: "Ondoa vichujio",
    reached: "Walianza malipo wakiwa na bidhaa kikapuni", notSent: "Hawakutuma agizo", labelLanguage: "Lugha",
    pages: { "/": "Mwanzo", "/shop": "Duka", "/product": "Kurasa za bidhaa", "/cart": "Kikapu", "/checkout": "Malipo", "/contact": "Wasiliana", "/track-order": "Fuatilia agizo" },
  },
};

const results = { base, checks: [], expected: {}, layout: [], dropdowns: [], pageErrors: [] };
const save = () => writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 2) + "\n");
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) { save(); throw new Error("ASSERTION FAILED: " + name); }
}
const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();

/* ---------------------------------------------------------------- the visit list */
// [sessions, locale, device, source, campaign, landing, views, adds, checkouts, orders]
const COHORTS = [
  [220, "en", "mobile", "direct", null, "/", 150, 50, 40, 30],
  [80, "en", "desktop", "direct", null, "/shop", 60, 22, 18, 13],
  [60, "en", "mobile", "social", null, "/", 40, 12, 9, 6],
  [12, "en", "tablet", "search", null, "/shop", 8, 2, 1, 0],
  [120, "sw", "mobile", "social", null, "/", 85, 27, 12, 8],
  [70, "sw", "mobile", "campaign", "wa-status", "/shop", 50, 16, 9, 6],
  [6, "sw", "desktop", "referral", null, "/contact", 3, 1, 1, 0],
  [4, "sw", "tablet", "campaign", "tiktok", "/shop", 2, 0, 0, 0],
];
const visits = [];
for (const [n, locale, device, source, campaign, landing, views, adds, checkouts, orders] of COHORTS) {
  for (let i = 0; i < n; i++) {
    const steps = [["page_view", landing]];
    if (i < views) steps.push(["product_view", "/product"]);
    if (i < adds) steps.push(["cart_add", "/product"]);
    if (i < checkouts) steps.push(["checkout_start", "/checkout"]);
    if (i < orders) steps.push(["order_placed", "/checkout"]);
    visits.push({ locale, device, source, campaign, steps });
  }
}
const plain = { locale: "en", device: "mobile", source: "direct", campaign: null };
// 9 adds from the shop grid, no product page (4 send the order); 7 that left from the cart;
// 3 that only checked an order's progress.
for (let i = 0; i < 9; i++) visits.push({ ...plain, steps: [["page_view", "/shop"], ["cart_add", "/shop"], ["checkout_start", "/checkout"],
  ...(i < 4 ? [["order_placed", "/checkout"]] : [])] });
for (let i = 0; i < 7; i++) visits.push({ ...plain, steps: [["page_view", "/"], ["product_view", "/product"], ["cart_add", "/product"], ["page_view", "/cart"]] });
for (let i = 0; i < 3; i++) visits.push({ ...plain, steps: [["page_view", "/"], ["page_view", "/track-order"]] });

/** The plan's strict order for the funnel, F15 for checkouts, and the last page: in plain JS. */
function facts(steps) {
  const at = (event, after) => steps.findIndex(([e], i) => i > after && e === event);
  const v = at("product_view", -1), a = v < 0 ? -1 : at("cart_add", v), c = a < 0 ? -1 : at("checkout_start", a), p = c < 0 ? -1 : at("order_placed", c);
  const ordered = steps.some(([e]) => e === "order_placed");
  const reached = steps.some(([e], i) => e === "checkout_start" && steps.slice(0, i).some(([x]) => x === "cart_add"));
  const last = steps.at(-1)[1];
  return { flags: [v >= 0, a >= 0, c >= 0, p >= 0], ordered, reached, exit: ordered ? null : last.startsWith("/product") ? "/product" : last };
}
function expected(key) {
  const groups = new Map();
  const exits = new Map();
  let reached = 0, abandoned = 0;
  for (const visit of visits) {
    const f = facts(visit.steps);
    const g = key === "campaign" ? visit.campaign ?? "untagged" : visit[key];
    const row = groups.get(g) ?? { sessions: 0, steps: [0, 0, 0, 0], reached: 0, abandoned: 0 };
    row.sessions++;
    f.flags.forEach((hit, i) => { if (hit) row.steps[i]++; });
    if (f.reached) { row.reached++; reached++; if (!f.ordered) { row.abandoned++; abandoned++; } }
    groups.set(g, row);
    if (f.exit) exits.set(f.exit, (exits.get(f.exit) ?? 0) + 1);
  }
  const named = [...groups].filter(([, r]) => r.sessions >= 30).sort((x, y) => y[1].sessions - x[1].sessions || x[0].localeCompare(y[0]));
  const small = [...groups].filter(([, r]) => r.sessions < 30).sort((x, y) => y[1].sessions - x[1].sessions || x[0].localeCompare(y[0]));
  const other = small.length ? small.reduce((sum, [, r]) => ({ sessions: sum.sessions + r.sessions, steps: sum.steps.map((s, i) => s + r.steps[i]),
    reached: sum.reached + r.reached, abandoned: sum.abandoned + r.abandoned }), { sessions: 0, steps: [0, 0, 0, 0], reached: 0, abandoned: 0 }) : null;
  return { named, members: small.map(([g]) => g), other, reached, abandoned,
    exits: [...exits].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])) };
}
const LANG = expected("locale"), DEVICE = expected("device");
results.expected = { sessions: visits.length, language: LANG, device: DEVICE };
const ORDERS = visits.filter(v => v.steps.some(([e]) => e === "order_placed")).length;

/* --------------------------------------------------- synthetic data for today, EAT */
const eatHour = Number(sql(`select extract(hour from now() at time zone 'Africa/Dar_es_Salaam');`));
if (eatHour < 2) throw new Error("BLOCKED: run after 02:00 in Tanzania so today's visits stay on today");
const sessions = visits.map(() => randomUUID());
const product = sql(`select id||'|'||sku||'|'||slug||'|'||coalesce(category_slug,'') from public.product_shelf order by sku limit 1;`).split("|");
const zone = "local-s15-check";
// A freshly reset database has never tracked a visit, so the page rightly says "Not tracked
// yet". Mark tracking as started three days ago, and remove that mark again only if it is ours.
const markedTracking = sql(`insert into jojo_private.web_coverage(started) values (now()-interval '3 days')
  on conflict (singleton) do nothing returning 1;`) === "1";
const orderIds = sql(`
  insert into public.delivery_zones(slug,name,fee_tzs,active) values ('${zone}','LOCAL S15 check zone',3000,true);
  insert into public.orders(customer_name,customer_phone_e164,delivery_zone_id,delivery_zone_name,delivery_address,
    subtotal_tzs,discount_tzs,delivery_fee_tzs,total_tzs,payment_preference,state,placed_at)
  select 'LOCAL S15 check','+2557009803'||lpad(g::text,2,'0'),z.id,z.name,'LOCAL fixture',2000,0,3000,5000,'cash_on_delivery','new',now()-interval '30 minutes'
  from generate_series(0,${ORDERS - 1}) g cross join (select id,name from public.delivery_zones where slug='${zone}') z returning id;`)
  .split(/\r?\n/).filter(line => UUID.test(line));
if (orderIds.length !== ORDERS) throw new Error("could not create the synthetic orders");
{
  const rows = [];
  visits.forEach((visit, n) => visit.steps.forEach(([event, path], i) => {
    const productEvent = event === "product_view" || event === "cart_add";
    const where = path === "/product" ? "/product/" + product[2] : path;
    rows.push(`('${sessions[n]}','${event}','${where}','${visit.locale}','${visit.source}','${visit.device}',` +
      `${visit.campaign ? `'${visit.campaign}'` : "null"},now()-interval '50 minutes'+make_interval(secs=>${n * 4 + i}),` +
      `${productEvent ? `'${product[0]}','${product[1]}',${product[3] ? `'${product[3]}'` : "null"}` : "null,null,null"},` +
      `${event === "cart_add" ? 1 : "null"},${event === "order_placed" ? `'${orderIds.pop()}'` : "null"})`);
  }));
  sql(`insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,product_id,sku,category,quantity,order_id)
    values ${rows.join(",\n")};`);
  results.fixture = { visits: visits.length, events: rows.length, orders: ORDERS, product: product[1] };
}
const ids = () => sessions.map(id => `'${id}'`).join(",");
function cleanup() {
  sql(`begin;
    delete from public.web_events where session_id = any(array[${ids()}]);
    delete from public.orders where customer_name='LOCAL S15 check' and customer_phone_e164 like '+2557009803%';
    delete from public.delivery_zones where slug='${zone}';
    ${markedTracking ? "delete from jojo_private.web_coverage;" : ""}
    commit;`);
}

/* ------------------------------------------------------------------- browsers */
const browser = await chromium.launch();
const watch = context => context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
async function open(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#split").waitFor({ timeout: 30000 });
  await page.waitForTimeout(2800); // counters finish counting up
}
/** Text as a screen reader hears it: counters draw an aria-hidden copy beside the final value. */
const spoken = locator => locator.evaluate(root => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const words = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (!node.parentElement.closest('[aria-hidden="true"]')) words.push(node.textContent);
  return words.join(" ").replace(/\s+/g, " ").trim();
});
const number = text => Number(String(text).replace(/[^\d]/g, ""));
async function splitRow(page, group) {
  const row = page.locator(`#funnel li[data-group="${group}"]`);
  const cells = [];
  for (const step of STEPS) {
    const cell = row.locator(`[data-step="${step}"]`);
    cells.push({ count: number(await spoken(cell.locator("b"))), text: await spoken(cell),
      early: await cell.locator('[role="img"]').count() > 0, weakest: await cell.getAttribute("data-weakest") !== null });
  }
  return { text: await spoken(row), cells };
}
async function pick(scope, label, option) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await scope.page().getByRole("option", { name: option, exact: true }).click();
  await scope.page().waitForTimeout(300);
}
async function shot(target, name) {
  const page = target.page();
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur()); // no focus ring left from the last test step
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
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

try {
  /* ------------------------------------------------ the Owner's Website Journey (EN) */
  const login = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  watch(login);
  await login.addCookies([{ name: "jojo_admin_lang", value: "en", url: base }]);
  const admin = await login.newPage();
  await admin.goto(base + "/admin/sign-in", { waitUntil: "load" });
  await admin.locator("#email").fill(OWNER);
  await admin.locator("#password").fill(PASSWORD);
  await admin.locator('button[type="submit"]').click();
  await admin.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  await open(admin, JOURNEY);
  const t = COPY.en;

  // Default: split by language.
  check("the split heading defaults to language", (await admin.locator("#split h3").innerText()) === t.titles.locale);
  check("the Split by control shows Language", await admin.locator('#split select[name="split-by"]').inputValue() === "locale");
  const groups = await admin.locator("#funnel li[data-group]").evaluateAll(items => items.map(item => item.dataset.group));
  check("rows are English then Kiswahili (most sessions first), with no Other", JSON.stringify(groups) === JSON.stringify(LANG.named.map(([g]) => g)), groups);
  const cards = [];
  for (const step of STEPS) cards.push(number(await spoken(admin.locator(`#funnel div[data-step="${step}"] > b`).first())));
  results.cards = cards;
  const rows = {};
  for (const [group, expect] of LANG.named) {
    const row = await splitRow(admin, group);
    rows[group] = row;
    check(`${group}: steps ${expect.steps.join(" → ")} from ${expect.sessions} sessions`,
      JSON.stringify(row.cells.map(c => c.count)) === JSON.stringify(expect.steps) && row.text.includes(`${expect.sessions.toLocaleString("en-TZ")} sessions`), row.text);
  }
  check("the rows add up exactly to the funnel cards above", STEPS.every((_, i) => Object.values(rows).reduce((s, r) => s + r.cells[i].count, 0) === cards[i]),
    { cards, rows: Object.fromEntries(Object.entries(rows).map(([g, r]) => [g, r.cells.map(c => c.count)])) });
  check("Kiswahili's checkout step is marked as the weakest step, and nothing else is",
    rows.sw.cells[2].weakest && rows.sw.cells[2].text.includes(t.weakest) &&
    Object.values(rows).flatMap(r => r.cells).filter(c => c.weakest).length === 1, rows.sw.cells[2].text);
  check("Kiswahili's order step (22 checkouts, under 30) shows the too-early circle and no percentage",
    rows.sw.cells[3].early && !rows.sw.cells[3].text.includes("%"), rows.sw.cells[3].text);
  check("English's order step (68 checkouts) shows its percentage", /\d%$/.test(rows.en.cells[3].text) && !rows.en.cells[3].early, rows.en.cells[3].text);
  const legend = await spoken(admin.locator("#funnel p").last());
  check("the legend explains the circle and the weakest-step mark", legend.includes(t.tooEarly) && legend.includes(t.weakest), legend);

  // Where visitors leave.
  const exits = await admin.locator("#exits li[data-path]").evaluateAll(items => items.map(item => item.dataset.path));
  check("exit pages follow the expected ranking", JSON.stringify(exits) === JSON.stringify(LANG.exits.map(([p]) => p)), exits);
  for (const [path, n] of LANG.exits) {
    const text = await spoken(admin.locator(`#exits li[data-path="${path}"]`));
    const total = LANG.exits.reduce((s, [, k]) => s + k, 0);
    const shareOk = total >= 30 && n >= 5 && total - n >= 5;
    check(`exit ${path}: ${n}, ${shareOk ? "with a share" : "too early"}`, text.startsWith(`${t.pages[path]} ${n.toLocaleString("en-TZ")}`) &&
      (shareOk ? text.endsWith(`${(Math.round(1000 * n / total) / 10).toLocaleString("en-TZ")}%`) : text.endsWith(t.tooEarly)), text);
  }

  // Abandoned checkouts.
  const all = await spoken(admin.locator('#abandoned li[data-group="all"]'));
  check(`all sessions: ${LANG.abandoned} of ${LANG.reached} did not send, with a rate`,
    all.startsWith(`${t.all} ${LANG.abandoned}`) && all.includes(`${t.reached} · ${LANG.reached}`) && all.endsWith(`${(Math.round(1000 * LANG.abandoned / LANG.reached) / 10).toLocaleString("en-TZ")}%`), all);
  const swAbandoned = await spoken(admin.locator('#abandoned li[data-group="sw"]'));
  const sw = LANG.named.find(([g]) => g === "sw")[1];
  check("Kiswahili's checkouts (under 30) are too early for a rate", swAbandoned === `Kiswahili ${sw.abandoned} ${t.reached} · ${sw.reached} ${t.tooEarly}`, swAbandoned);
  const by = (await admin.locator("#abandoned p").nth(1).innerText()).trim();
  check("the checkout detail names the split", by === `${t.splitBy}: ${t.labelLanguage}`, by);
  await shot(admin.locator("#funnel"), "split-language-en-1440");

  // Split by device.
  await pick(admin.locator("#split"), t.splitBy, t.device);
  await admin.waitForURL(url => url.searchParams.get("split") === "device", { timeout: 20000 });
  await admin.waitForTimeout(2800);
  check("choosing Device writes ?split=device and keeps the page", new URL(admin.url()).searchParams.get("split") === "device");
  check("the heading reads by device", (await admin.locator("#split h3").innerText()) === t.titles.device);
  const deviceGroups = await admin.locator("#funnel li[data-group]").evaluateAll(items => items.map(item => item.dataset.group));
  check("mobile and desktop are their own rows; tablet (16 sessions) is under Other",
    JSON.stringify(deviceGroups) === JSON.stringify([...DEVICE.named.map(([g]) => g), "other"]), deviceGroups);
  const other = await splitRow(admin, "other");
  check("Other says what it includes and shows only too-early circles", other.text.startsWith(`${t.other} ${DEVICE.other.sessions} sessions ${t.includes}${t.tablet}`) &&
    other.cells.every(c => c.early) && JSON.stringify(other.cells.map(c => c.count)) === JSON.stringify(DEVICE.other.steps), other.text);
  const deviceCards = [];
  for (const group of [...DEVICE.named.map(([g]) => g), "other"]) deviceCards.push((await splitRow(admin, group)).cells.map(c => c.count));
  check("device rows add up exactly to the funnel cards", STEPS.every((_, i) => deviceCards.reduce((s, r) => s + r[i], 0) === cards[i]), deviceCards);
  const abandonedGroups = await admin.locator("#abandoned li[data-group]").evaluateAll(items => items.map(item => item.dataset.group));
  check("the checkout detail follows the split", JSON.stringify(abandonedGroups) === JSON.stringify(["all", ...DEVICE.named.map(([g]) => g), "other"]), abandonedGroups);
  await shot(admin.locator("#funnel"), "split-device-en-1440");

  // Filters keep the split; Clear filters keeps it too; an unknown split falls back.
  const filters = admin.locator("form").filter({ has: admin.locator('select[name="device"]') });
  await pick(filters, t.device, t.mobile);
  await filters.getByRole("button", { name: t.apply, exact: true }).click();
  await admin.waitForURL(url => url.searchParams.get("device") === "mobile", { timeout: 20000 });
  await admin.waitForTimeout(2800);
  check("applying a filter keeps ?split=device", new URL(admin.url()).searchParams.get("split") === "device");
  const filtered = await admin.locator("#funnel li[data-group]").evaluateAll(items => items.map(item => item.dataset.group));
  check("with Device = Mobile only the mobile row remains", JSON.stringify(filtered) === JSON.stringify(["mobile"]), filtered);
  await filters.getByRole("link", { name: t.reset }).click();
  await admin.waitForURL(url => !url.searchParams.has("device"), { timeout: 20000 });
  check("Clear filters removes the filter but keeps the split", new URL(admin.url()).searchParams.get("split") === "device");
  await open(admin, JOURNEY + "&split=Asha%200712");
  check("an address with a split off the list falls back to language", (await admin.locator("#split h3").innerText()) === t.titles.locale);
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
    check(`(${where}) panels read "${c.funnel}", "${c.exits}" and "${c.abandoned}"`,
      (await page.locator("#funnel h2").innerText()) === c.funnel && (await page.locator("#exits h2").innerText()) === c.exits &&
      (await page.locator("#abandoned h2").innerText()) === c.abandoned);
    check(`(${where}) the split heading reads "${c.titles.locale}"`, (await page.locator("#split h3").innerText()) === c.titles.locale);
    const sw = await splitRow(page, "sw");
    check(`(${where}) "${c.weakest}" marks Kiswahili's checkout step`, sw.cells[2].text.includes(c.weakest));
    const m = await page.evaluate(measure);
    results.layout.push({ lang, width, ...m });
    check(`(${where}) no sideways scrolling (${m.overflowX}px)`, m.overflowX <= 0);
    check(`(${where}) every dropdown's longest option fits when chosen (${m.selects.length} dropdowns)`, m.selects.every(s => s.fits), m.selects.filter(s => !s.fits));
    check(`(${where}) the split heading sits level with the Split by box (${m.headDy}px)`, m.headDy === null || Math.abs(m.headDy) <= 1.5);
    check(`(${where}) each count and its percentage or circle share a centre line (max ${m.cellDy}px)`, m.cellDy <= 1.5);
    check(`(${where}) header columns line up with the step columns (max ${m.columnDx}px)`, m.columnDx === null || m.columnDx <= 1);
    check(`(${where}) row names and numbers sit on one centre line (max ${m.rowDy}px)`, m.rowDy <= 1.5);
    check(`(${where}) every too-early circle is level with its words (max ${m.earlyDy}px)`, m.earlyDy <= 1.5);
    check(`(${where}) the legend's marks sit level with the first line of their words (max ${m.legendDy}px)`, m.legendDy <= 1.5);
    check(`(${where}) nothing is cut off`, m.cut.length === 0, m.cut);
    check(`(${where}) every row is shown, none behind an inner scroll (${m.hiddenRows}px hidden)`, m.hiddenRows <= 1);
    check(`(${where}) text is at least 12px with contrast 4.5:1 or more (min ${m.minFont}px, ${m.minContrast}:1)`, m.minFont >= 12 && m.minContrast >= 4.5);
    // The open Split by list: every option inside the screen and on top, nothing clipped.
    await page.locator("#split").scrollIntoViewIfNeeded();
    await page.locator("#split").getByRole("combobox", { name: c.splitBy, exact: true }).click();
    await page.waitForTimeout(450);
    const choices = await page.evaluate(() => [...document.querySelectorAll('[role="option"]')].map(option => {
      const r = option.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const text = option.textContent.trim();
      const span = document.createRange(); span.selectNodeContents(option);
      const words = span.getBoundingClientRect();
      return { text, inside: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth,
        onTop: !!top && (option === top || option.contains(top)), wordsFit: words.right <= r.right + 0.5 && words.left >= r.left - 0.5 };
    }));
    results.dropdowns.push({ lang, width, choices });
    check(`(${where}) the open Split by list shows all 4 choices, on top and unclipped`,
      choices.length === 4 && choices.every(o => o.inside && o.onTop && o.wordsFit), choices);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await shot(page.locator("#funnel"), `${lang}-${width}-split`);
    await shot(page.locator("#exits").locator("xpath=.."), `${lang}-${width}-leave`);
    await context.close();
  }

  check("no uncaught page errors in any browser", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  cleanup();
  results.cleanedUp = sql(`select (select count(*) from public.web_events where session_id = any(array[${ids()}]))
    + (select count(*) from public.orders where customer_name='LOCAL S15 check')
    + (select count(*) from public.delivery_zones where slug='${zone}');`) === "0";
  console.log(results.cleanedUp ? "cleaned up: 0 test visits, orders or zones remain" : "CLEANUP INCOMPLETE");
  save();
  await browser.close();
}

/** Runs in the page: geometry, fit, size and contrast of the S15 parts. */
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
  // Screen-reader-only text (1px, clipped) is meant to be invisible, so it is not "cut off".
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 &&
    getComputedStyle(el).visibility !== "hidden" && !el.closest(".sr-only"); };

  const selects = [...document.querySelectorAll("select.glide-select__native")].map(select => {
    const cs = getComputedStyle(select);
    canvas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const room = select.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 22;
    const widest = Math.max(...[...select.options].map(o => canvas.measureText(o.text).width));
    return { name: select.name, room: round(room), widest: round(widest), fits: widest <= room };
  });

  // The heading and the Split by box, when they share a line.
  const bar = document.getElementById("split");
  const h3 = bar.querySelector("h3"), box = bar.querySelector("select");
  const hb = h3.getBoundingClientRect(), bb = box.getBoundingClientRect();
  const sameLine = hb.bottom > bb.top && hb.top < bb.bottom;
  const headDy = sameLine ? round(centreY(textBox(h3)) - centreY(bb)) : null;

  // Each step: the count and its percentage, circle or nothing, on one centre line.
  let cellDy = 0;
  const funnel = document.getElementById("funnel");
  for (const cell of funnel.querySelectorAll("li[data-group] [data-step]")) {
    const value = cell.children[1];
    const count = value.querySelector("b");
    const second = [...value.children].find(el => el !== count);
    if (second && count) cellDy = Math.max(cellDy, Math.abs(centreY(textBox(count)) - centreY(second.getBoundingClientRect())));
  }
  // Header columns over step columns (wide screens only; phones have no header row).
  const head = funnel.querySelector("[data-split-head]");
  let columnDx = null;
  if (head && visible(head)) {
    const first = funnel.querySelector("li[data-group]");
    const cells = [first.firstElementChild, ...first.querySelectorAll("[data-step]")];
    columnDx = round(Math.max(...[...head.children].map((span, i) => Math.abs(span.getBoundingClientRect().left - cells[i].getBoundingClientRect().left))));
  }

  // Exit and checkout rows: name and number level; too-early circles level with their words.
  let rowDy = 0, earlyDy = 0;
  const lists = ["exits", "abandoned"].map(id => document.getElementById(id));
  for (const row of lists.flatMap(list => [...list.querySelectorAll("li > div")])) {
    const [label, value] = [row.querySelector(":scope > span"), row.querySelector(":scope > b")];
    rowDy = Math.max(rowDy, Math.abs(centreY(textBox(label)) - centreY(textBox(value))));
    for (const group of row.querySelectorAll("small > span")) {
      const mark = group.children.length === 1 && group.firstElementChild.tagName === "SPAN" && !group.firstElementChild.className.includes("rate")
        && getComputedStyle(group.firstElementChild, "::before").content !== "none" ? group.firstElementChild : null;
      if (!mark) continue;
      const words = [...mark.childNodes].find(n => n.nodeType === 3);
      if (words) earlyDy = Math.max(earlyDy, Math.abs(centreY(textBox(words)) - centreY(mark.getBoundingClientRect())));
    }
  }
  // The legend's marks and their words: level with the FIRST line, also when the words wrap.
  const legend = [...funnel.querySelectorAll("p")].at(-1);
  let legendDy = 0;
  for (const item of legend.children) {
    const mark = item.firstElementChild, words = [...item.childNodes].find(n => n.nodeType === 3);
    if (!mark || !words) continue;
    const range = document.createRange(); range.selectNodeContents(words);
    legendDy = Math.max(legendDy, Math.abs(centreY(mark.getBoundingClientRect()) - centreY(range.getClientRects()[0])));
  }

  const scope = [funnel, ...lists];
  const texts = scope.flatMap(root => [...root.querySelectorAll("h2, h3, p, b, small, span, label")])
    .filter(el => visible(el) && !el.closest('[aria-hidden="true"]') && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const cut = texts.filter(el => getComputedStyle(el).display !== "inline" && el.scrollWidth > el.clientWidth + 1)
    .map(el => `${el.tagName} ${el.scrollWidth}>${el.clientWidth} "${el.textContent.trim().slice(0, 40)}"`);
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    selects, headDy, cellDy: round(cellDy), columnDx, rowDy: round(rowDy), earlyDy: round(earlyDy), legendDy: round(legendDy), cut,
    hiddenRows: Math.max(0, ...scope.flatMap(root => [...root.querySelectorAll("ol")]).map(list => list.scrollHeight - list.clientHeight)),
    minFont: Math.min(...texts.map(el => parseFloat(getComputedStyle(el).fontSize))),
    minContrast: round(Math.min(...texts.map(contrast))),
  };
}
