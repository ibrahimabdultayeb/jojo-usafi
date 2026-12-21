// LOCAL STACK ONLY. Browser check for analytics S16: the Opportunities tab on Website Journey,
// for the Owner and for order staff, in English and Kiswahili, at 390, 1440 and 2560 px.
//
// Drives the built app (`next start`) at PROOF_BASE (default http://127.0.0.1:3187), built and
// started against the THROWAWAY local stack jojo-s15 (API 127.0.0.1:63321), so the shared local
// database and other workers are untouched. Uses the throwaway Owner from
// docs/qa/ADM-WEBSITE/seed-local-staff.mjs and adds a throwaway order-staff login.
//
//   . ./tmp/s15run/Use-S15Supabase.ps1      (git-ignored runner; see REPORT.md)
//   node docs/qa/ANALYTICS-S16/check.mjs
//
// Synthetic visits for today are added and removed again at the end; the stock, clean-counting
// date and price it changes are put back. Every expected number is worked out in this file.
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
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
const PASSWORD = "Local-Proof-2026-x!"; // throwaway, local database only
const LOGINS = { owner: "proof.owner@example.test", staff: "proof.orderstaff@example.test" };
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const COPY = {
  en: { products: "Products", rankings: "Top products", tab: "Opportunities", how: "How this is counted", device: "Device", mobile: "Mobile",
    apply: "Apply", flags: { outOfStock: "Out of stock while viewed", rarelyAdded: "Viewed often, rarely added", removed: "Often removed from cart" },
    price: "Price changed", views: "Viewed 12 times in the last 7 days", figures: ["Viewed", "Added", "Removed", "Bought", "In stock"] },
  sw: { products: "Bidhaa", rankings: "Bidhaa zinazoongoza", tab: "Fursa", how: "Jinsi inavyohesabiwa", device: "Kifaa", mobile: "Simu",
    apply: "Tumia", flags: { outOfStock: "Imeisha lakini inatazamwa", rarelyAdded: "Inatazamwa sana, haiwekwi kikapuni", removed: "Inaondolewa kikapuni mara nyingi" },
    price: "Bei ilibadilishwa", views: "Imetazamwa mara 12 katika siku 7 zilizopita", figures: ["Walitazama", "Waliweka", "Waliondoa", "Walinunua", "Zilizopo"] },
};

const results = { base, checks: [], fixture: {}, layout: [], motion: {}, pageErrors: [] };
const save = () => writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 2) + "\n");
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) { save(); throw new Error("ASSERTION FAILED: " + name); }
}
const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();

/* ----------------------------------------------------------- an order-staff login */
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
if (!(await admin.from("admin_profiles").select("id").eq("email", LOGINS.staff).maybeSingle()).data) {
  const made = await admin.auth.admin.createUser({ email: LOGINS.staff, password: PASSWORD, email_confirm: true });
  if (made.error) throw made.error;
  const row = await admin.from("admin_profiles").insert({ auth_user_id: made.data.user.id, full_name: "Proof Order Staff", email: LOGINS.staff, role: "order_staff", active: true });
  if (row.error) throw row.error;
}

/* ------------------------------------------------------------------ today's data */
if (Number(sql(`select extract(hour from now() at time zone 'Africa/Dar_es_Salaam');`)) < 2) throw new Error("BLOCKED: run after 02:00 in Tanzania");
const pick = where => sql(`select p.id||'|'||p.sku||'|'||coalesce(p.category_slug,'')||'|'||concat_ws(' ',x.display_name,x.variant_label,x.pack_size_label)
  ||'|'||i.on_hand||'|'||i.reserved||'|'||x.price_tzs
  from public.product_shelf p join public.products x on x.id=p.id join public.inventory i on i.product_id=p.id and i.location_code='main'
  where i.available>5 ${where} order by length(concat_ws(' ',x.display_name,x.variant_label,x.pack_size_label)) desc, p.sku limit 1;`).split("|");
const P = {};
for (const key of ["rarely", "healthy", "empty", "removed", "small"]) {
  const taken = Object.values(P).map(p => `'${p.id}'`);
  const [id, sku, category, name, onHand, reserved, price] = pick(taken.length ? `and p.id not in (${taken.join(",")})` : "");
  P[key] = { id, sku, category, name, onHand: Number(onHand), reserved: Number(reserved), price: Number(price) };
}
// [viewing sessions, of them added, add-only sessions, removals]
const PLAN = { rarely: [40, 1, 0, 0], healthy: [80, 36, 0, 0], empty: [12, 0, 0, 0], removed: [0, 0, 12, 6], small: [10, 0, 0, 0] };
const sessions = [];
const savedSettings = sql(`select coalesce(web_counts_from::text,'') from public.progress_settings;`);
const markedTracking = sql(`insert into jojo_private.web_coverage(started) values (now()-interval '3 days') on conflict (singleton) do nothing returning 1;`) === "1";
const SALE = randomUUID();
{
  const rows = [];
  let n = 0;
  const add = (key, session, event) => rows.push(`('${session}','${event}','/product','en','direct','mobile',now()-interval '50 minutes'+make_interval(secs=>${n++}),` +
    `'${P[key].id}','${P[key].sku}',${P[key].category ? `'${P[key].category}'` : "null"},${event === "product_view" ? "null" : 1})`);
  for (const [key, [viewed, added, addOnly, removals]] of Object.entries(PLAN)) {
    for (let i = 0; i < viewed; i++) { const s = randomUUID(); sessions.push(s); add(key, s, "product_view"); if (i < added) add(key, s, "cart_add"); }
    for (let i = 0; i < Math.max(addOnly, removals); i++) {
      const s = randomUUID(); sessions.push(s);
      if (i < addOnly) add(key, s, "cart_add");
      if (i < removals) add(key, s, "cart_remove");
    }
  }
  sql(`begin;
    insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,product_id,sku,category,quantity) values ${rows.join(",\n")};
    update public.inventory set on_hand=0,reserved=0 where product_id='${P.empty.id}' and location_code='main';
    update public.progress_settings set web_counts_from=((now() at time zone 'Africa/Dar_es_Salaam')::date-1);
    insert into public.orders(id,customer_name,customer_phone_e164,delivery_zone_name,delivery_address,delivery_fee_tzs,subtotal_tzs,discount_tzs,
      total_tzs,payment_preference,payment_method,payment_status,state,placed_at,confirmed_at,dispatched_at,completed_at,paid_at)
      values ('${SALE}','LOCAL S16 check','+255700980316','LOCAL','LOCAL',0,3000,0,3000,'cash_on_delivery','cash','paid','completed',
        now()-interval '40 minutes',now()-interval '35 minutes',now()-interval '30 minutes',now()-interval '20 minutes',now()-interval '20 minutes');
    insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position)
      values ('${SALE}','${P.healthy.id}','${P.healthy.sku}','LOCAL',3,1000,3000,1);
    update public.products set price_tzs=price_tzs+100 where id='${P.rarely.id}';
    commit;`);
  results.fixture = { products: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, { sku: p.sku, name: p.name }])), plan: PLAN, events: rows.length };
}
function cleanup() {
  sql(`begin;
    delete from public.web_events where session_id = any(array[${sessions.map(s => `'${s}'`).join(",")}]::text[]);
    delete from public.orders where id='${SALE}';
    update public.inventory set on_hand=${P.empty.onHand},reserved=${P.empty.reserved} where product_id='${P.empty.id}' and location_code='main';
    update public.products set price_tzs=${P.rarely.price} where id='${P.rarely.id}';
    update public.progress_settings set web_counts_from=${savedSettings ? `'${savedSettings}'` : "null"};
    ${markedTracking ? "delete from jojo_private.web_coverage;" : ""}
    commit;`);
}
// The shop's add rate: (1 + 36) of (40 + 80 + 12 + 10) viewing sessions = 37 of 142.
const EXPECT = [
  { key: "empty", flags: ["outOfStock"], figures: [12, 0, 0, 0, 0] },
  { key: "rarely", flags: ["rarelyAdded"], figures: [40, 1, 0, 0, P.rarely.onHand - P.rarely.reserved] },
  { key: "removed", flags: ["removed"], figures: [0, 12, 6, 0, P.removed.onHand - P.removed.reserved] },
];

/* --------------------------------------------------------------------- browsers */
const browser = await chromium.launch();
const watch = context => context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
const spoken = locator => locator.evaluate(root => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const words = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (!node.parentElement.closest('[aria-hidden="true"], [inert]')) words.push(node.textContent);
  return words.join(" ").replace(/\s+/g, " ").trim();
});
async function signIn(who, lang, viewport, reduced = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: viewport.width === 390 ? 2 : 1,
    isMobile: viewport.width === 390, hasTouch: viewport.width === 390, reducedMotion: reduced ? "reduce" : "no-preference" });
  watch(context);
  await context.addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "load" });
  await page.locator("#email").fill(LOGINS[who]);
  await page.locator("#password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  return { context, page };
}
async function open(page, url = JOURNEY) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#products").waitFor({ timeout: 30000 });
  await page.waitForTimeout(2500);
}
const tabRadio = (page, c, which) => page.locator("#products").getByRole("radio", { name: which === "tab" ? new RegExp("^" + c.tab) : c.rankings, exact: which !== "tab" });
async function showOpportunities(page, c) {
  await tabRadio(page, c, "tab").click();
  await page.waitForTimeout(450);
}
async function rowsOf(page) {
  const out = [];
  for (const li of await page.locator('#products [data-pane="opportunities"] li[data-sku]').all()) {
    const anchor = li.locator(":scope > div > a");
    out.push({ sku: await li.getAttribute("data-sku"), text: await spoken(li),
      link: (await anchor.count()) ? await anchor.first().getAttribute("href") : null,
      // A counter draws an animated copy beside a screen-reader copy of its final value.
      figures: await li.locator("[data-figure] b").evaluateAll(bs => bs.map(b =>
        (b.querySelector(".sr-only")?.textContent ?? b.textContent).replace(/[^\d—]/g, ""))) });
  }
  return out;
}
async function shot(target, name) {
  const page = target.page();
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.evaluate(() => { for (const el of document.querySelectorAll("body *")) if (["fixed", "sticky"].includes(getComputedStyle(el).position)) { el.dataset.v = el.style.visibility; el.style.visibility = "hidden"; } });
  await target.screenshot({ path: join(here, name + ".jpg"), type: "jpeg", quality: 72 });
  await page.evaluate(() => { for (const el of document.querySelectorAll("[data-v]")) { el.style.visibility = el.dataset.v; delete el.dataset.v; } });
}

try {
  /* ----------------------------------------------------------- the Owner, English */
  const t = COPY.en;
  const { context: ownerContext, page } = await signIn("owner", "en", { width: 1440, height: 1000 });
  await open(page);
  check("the Products panel opens on Top products, as before", await tabRadio(page, t, "rankings").getAttribute("aria-checked") === "true");
  await shot(page.locator("#products"), "owner-en-1440-rankings");
  const tabName = await tabRadio(page, t, "tab").innerText();
  check("the Opportunities choice shows how many products are flagged (3)", /3\s*$/.test(tabName.trim()), tabName);

  // Switching: a crossfade in place; the panel's height and everything below stay put.
  const before = await page.evaluate(() => ({ panel: document.getElementById("products").getBoundingClientRect().height,
    next: document.getElementById("products").nextElementSibling.getBoundingClientRect().top + scrollY }));
  const fades = () => page.evaluate(() => [...document.querySelectorAll("#products [data-pane]")]
    .map(pane => pane.getAnimations().filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation))
      .map(a => a.effect.getTiming().duration)).flat());
  await tabRadio(page, t, "tab").click();
  const durations = await fades();
  await page.waitForTimeout(60);
  const mid = await page.evaluate(() => Number(getComputedStyle(document.querySelector('#products [data-pane="opportunities"]')).opacity));
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ panel: document.getElementById("products").getBoundingClientRect().height,
    next: document.getElementById("products").nextElementSibling.getBoundingClientRect().top + scrollY }));
  results.motion.standard = { before, durations, mid, after };
  check("switching crossfades both views (opacity part-way after 60 ms) over the admin's base 200 ms",
    mid > 0 && mid < 1 && durations.length === 2 && durations.every(d => d === 200), { mid, durations });
  check("switching changes neither the panel's height nor the position of what follows",
    Math.abs(before.panel - after.panel) < 0.5 && Math.abs(before.next - after.next) < 0.5, { before, after });
  check("the address does not change when switching", new URL(page.url()).search === "?range=today");

  const rows = await rowsOf(page);
  results.ownerRows = rows;
  check("three flagged products, out of stock first, then rarely added, then often removed",
    JSON.stringify(rows.map(r => r.sku)) === JSON.stringify(EXPECT.map(e => P[e.key].sku)), rows.map(r => r.sku));
  for (const [i, e] of EXPECT.entries()) {
    const row = rows[i];
    check(`${e.key}: its flag and figures ${e.figures.join(" · ")}`, e.flags.every(f => row.text.includes(t.flags[f])) &&
      JSON.stringify(row.figures.map(Number)) === JSON.stringify(e.figures) && row.text.startsWith(P[e.key].name), row);
  }
  check("the small product (10 viewing sessions, none added) says nothing", !rows.some(r => r.sku === P.small.sku));
  check("the healthy product (45% added) is not flagged", !rows.some(r => r.sku === P.healthy.sku));
  check("each name links to its product admin page; the empty one straight to Receive stock",
    rows[0].link === `/admin/products/${encodeURIComponent(P.empty.sku)}?receive=1#receive-stock` &&
    rows[1].link === `/admin/products/${encodeURIComponent(P.rarely.sku)}` && rows[2].link === `/admin/products/${encodeURIComponent(P.removed.sku)}`,
    rows.map(r => r.link));
  check("the out-of-stock row says how often it was viewed", rows[0].text.includes(t.views), rows[0].text);
  check("the Owner sees today's price change on the rarely added product", rows[1].text.includes(t.price), rows[1].text);
  await page.locator('#products [data-pane="opportunities"] summary').click();
  const how = await spoken(page.locator('#products [data-pane="opportunities"] details'));
  check("How this is counted states the thresholds and the shop's add rate (37 of 142 = 26.1%)",
    ["30 sessions", "at least 5 times", "30% as often", "10 times in the last 7 days", "3 times today", "26.1%"].every(s => how.includes(s)), how);
  await shot(page.locator("#products"), "owner-en-1440-how");
  await page.locator('#products [data-pane="opportunities"] summary').click();

  // The tab survives a filter change; the new rows fade in place.
  const form = page.locator("form").filter({ has: page.locator('select[name="device"]') });
  await form.getByRole("combobox", { name: t.device, exact: true }).click();
  await page.getByRole("option", { name: t.mobile, exact: true }).click();
  await form.getByRole("button", { name: t.apply, exact: true }).click();
  await page.waitForURL(url => url.searchParams.get("device") === "mobile", { timeout: 20000 });
  await page.waitForTimeout(2500);
  check("after a filter change Opportunities is still the open tab", await tabRadio(page, t, "tab").getAttribute("aria-checked") === "true");
  check("…and still lists the same three products (all mobile)", (await rowsOf(page)).length === 3);

  // The link opens the product admin page.
  await open(page);
  await showOpportunities(page, t);
  await page.locator(`#products li[data-sku="${P.rarely.sku}"] a`).first().click();
  await page.waitForURL(url => url.pathname === `/admin/products/${P.rarely.sku}`, { timeout: 30000 });
  check("following a product's link opens its admin page", (await page.locator("h1").first().innerText()).length > 0, page.url());
  await ownerContext.close();

  // Reduced motion: a quicker crossfade, still in place.
  const { context: calm, page: still } = await signIn("owner", "en", { width: 1440, height: 1000 }, true);
  await open(still);
  await tabRadio(still, t, "tab").click();
  // Only the script crossfade: the site-wide reduced-motion rule also gives every property change
  // an instant (0.01 ms) CSS transition, which finishes at once and is listed separately.
  const reduced = await still.evaluate(() => [...document.querySelectorAll("#products [data-pane]")]
    .map(pane => pane.getAnimations().filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation))
      .map(a => a.effect.getTiming().duration)).flat());
  results.motion.reduced = reduced;
  check("with reduced motion it is still a crossfade, just quick (120 ms)", reduced.length === 2 && reduced.every(d => d === 120), reduced);
  await calm.close();

  /* --------------------------------------------------------------- order staff */
  const { context: staffContext, page: staffPage } = await signIn("staff", "en", { width: 1440, height: 1000 });
  await open(staffPage);
  await showOpportunities(staffPage, t);
  const staffRows = await rowsOf(staffPage);
  results.staffRows = staffRows;
  check("order staff see the same three products and figures", JSON.stringify(staffRows.map(r => [r.sku, r.figures])) === JSON.stringify(rows.map(r => [r.sku, r.figures])));
  check("…without product links (they cannot open the product admin)", staffRows.every(r => r.link === null));
  check("…and without the price change (Activity Log is Owner and Manager only)", staffRows.every(r => !r.text.includes(t.price)));
  await staffContext.close();

  /* ------------------------------ layout: both roles, EN and SW, 390, 1440, 2560 */
  for (const who of ["owner", "staff"]) for (const lang of ["en", "sw"]) for (const width of [390, 1440, 2560]) {
    const c = COPY[lang], where = `${who} ${lang} ${width}px`;
    const { context, page: p } = await signIn(who, lang, { width, height: width === 390 ? 844 : width === 2560 ? 1440 : 1000 });
    await open(p);
    await showOpportunities(p, c);
    check(`(${where}) the tabs read "${c.rankings}" and "${c.tab}"`, (await tabRadio(p, c, "rankings").count()) === 1 && (await tabRadio(p, c, "tab").count()) === 1);
    const listed = await rowsOf(p);
    check(`(${where}) the three flags read in ${lang}`, EXPECT.every((e, i) => e.flags.every(f => listed[i]?.text.includes(c.flags[f]))));
    const m = await p.evaluate(measure);
    results.layout.push({ who, lang, width, ...m });
    check(`(${where}) no sideways scrolling (${m.overflowX}px)`, m.overflowX <= 0);
    check(`(${where}) both tab choices fit, words centred (dx ${m.segment.dx}, dy ${m.segment.dy})`, m.segment.fit && m.segment.dx <= 1.5 && m.segment.dy <= 1.5, m.segment);
    check(`(${where}) header columns sit over the figures (max ${m.columnDx}px)`, m.columnDx === null || m.columnDx <= 1);
    check(`(${where}) product names and figures share a centre line (max ${m.lineDy}px)`, m.lineDy === null || m.lineDy <= 1.5);
    check(`(${where}) every flag's dot is level with its words (max ${m.dotDy}px)`, m.dotDy <= 1.5);
    check(`(${where}) figures use tabular numbers`, m.tabular);
    check(`(${where}) nothing overlaps and nothing is cut off`, m.cut.length === 0 && m.overlaps.length === 0, { cut: m.cut, overlaps: m.overlaps });
    check(`(${where}) every row is shown, none behind an inner scroll (${m.hiddenRows}px)`, m.hiddenRows <= 1);
    check(`(${where}) new text uses the admin's own font and no weight above 600`, m.fonts.ok, m.fonts);
    check(`(${where}) text is at least 12px with contrast 4.5:1 or more (min ${m.minFont}px, ${m.minContrast}:1)`, m.minFont >= 12 && m.minContrast >= 4.5);
    await shot(p.locator("#products"), `${who}-${lang}-${width}`);
    await context.close();
  }
  check("no uncaught page errors in any browser", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  cleanup();
  results.cleanedUp = sql(`select (select count(*) from public.web_events where session_id = any(array[${sessions.map(s => `'${s}'`).join(",")}]::text[]))
    + (select count(*) from public.orders where id='${SALE}');`) === "0";
  console.log(results.cleanedUp ? "cleaned up: 0 test visits or orders remain; stock, price and settings restored" : "CLEANUP INCOMPLETE");
  save();
  await browser.close();
}

/** Runs in the page: geometry, fit, fonts, size and contrast of the Opportunities view. */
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
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden" && !el.closest(".sr-only, [inert]"); };

  const panel = document.getElementById("products");
  const pane = panel.querySelector('[data-pane="opportunities"]');
  // The segment: both choices fully inside the strip, words centred in each.
  const radios = [...panel.querySelectorAll('[role="radio"]')];
  const box = panel.getBoundingClientRect();
  const offsets = radios.map(radio => { const b = radio.getBoundingClientRect(), t = textBox(radio); return [t.left + t.width / 2 - (b.left + b.width / 2), centreY(t) - centreY(b), b, radio]; });
  const segment = {
    fit: offsets.every(([, , b, radio]) => b.left >= box.left - 0.5 && b.right <= box.right + 0.5 && radio.scrollWidth <= radio.clientWidth + 1),
    dx: round(Math.max(...offsets.map(o => Math.abs(o[0])))), dy: round(Math.max(...offsets.map(o => Math.abs(o[1])))) };

  // Header columns over figure columns (right edges), wide screens only.
  const head = pane.querySelector("[data-opp-head]");
  const rows = [...pane.querySelectorAll("li[data-sku]")];
  let columnDx = null, lineDy = null;
  if (head && visible(head) && rows.length) {
    const figs = [...rows[0].querySelectorAll("[data-figure]")];
    columnDx = round(Math.max(...[...head.children].slice(1).map((span, i) => Math.abs(textBox(span).right - figs[i].querySelector("b").getBoundingClientRect().right))));
    lineDy = round(Math.max(...rows.map(row => {
      // The name's FIRST line of text (a long name may wrap) against each figure.
      const name = row.querySelector(":scope > div > a, :scope > div > span");
      const words = document.createRange(); words.selectNodeContents(name);
      const first = words.getClientRects()[0];
      return Math.max(...[...row.querySelectorAll("[data-figure] b")].map(b => Math.abs(centreY(first) - centreY(b.getBoundingClientRect()))));
    })));
  }
  // Each badge's dot (its ::before) level with its words.
  let dotDy = 0;
  for (const badge of pane.querySelectorAll(".admin-badge")) {
    const before = getComputedStyle(badge, "::before");
    const b = badge.getBoundingClientRect(), t = textBox(badge);
    const pad = parseFloat(getComputedStyle(badge).paddingTop), h = parseFloat(before.height);
    // The dot is a flex item centred in the badge's content box; compare that centre with the words'.
    const dotCentre = b.top + parseFloat(getComputedStyle(badge).borderTopWidth) + pad + (b.height - 2 * pad - 2 * parseFloat(getComputedStyle(badge).borderTopWidth)) / 2;
    dotDy = Math.max(dotDy, Math.abs(dotCentre - centreY(t)), h < 5 ? 99 : 0);
  }
  const tabular = [...pane.querySelectorAll("[data-figure] b")].every(b => getComputedStyle(b).fontVariantNumeric.includes("tabular-nums"));

  const texts = [...pane.querySelectorAll("p, a, span, small, b, summary, li")]
    .filter(el => visible(el) && !el.closest('[aria-hidden="true"]') && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const cut = texts.filter(el => getComputedStyle(el).display !== "inline" && el.scrollWidth > el.clientWidth + 1)
    .map(el => `${el.tagName} ${el.scrollWidth}>${el.clientWidth} "${el.textContent.trim().slice(0, 40)}"`);
  // Within each row, no two parts may overlap.
  const overlaps = [];
  for (const row of rows) {
    const parts = [row.querySelector(":scope > div"), ...row.querySelectorAll("[data-figure]")].map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const [, a] = parts[i], [, b] = parts[j];
      if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlaps.push(`${row.dataset.sku} part ${i}×${j}`);
    }
  }
  // Fonts: every new element inherits the panel's family; no weight above 600.
  const family = getComputedStyle(panel.querySelector("h2")).fontFamily;
  const body = getComputedStyle(panel).fontFamily;
  const news = [...pane.querySelectorAll("[data-opp-head] span, li[data-sku] a, li[data-sku] span, li[data-sku] small, li[data-sku] b, summary, details li, p")].filter(visible);
  const heavy = news.filter(el => Number(getComputedStyle(el).fontWeight) > 600).map(el => el.textContent.trim().slice(0, 30) + " " + getComputedStyle(el).fontWeight);
  const foreign = news.filter(el => ![family, body].includes(getComputedStyle(el).fontFamily)).map(el => el.textContent.trim().slice(0, 30));
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth, segment, columnDx, lineDy, dotDy: round(dotDy), tabular, cut, overlaps,
    hiddenRows: Math.max(0, ...[...pane.querySelectorAll("ol")].map(list => list.scrollHeight - list.clientHeight)),
    fonts: { ok: heavy.length === 0 && foreign.length === 0, heavy, foreign },
    minFont: Math.min(...texts.map(el => parseFloat(getComputedStyle(el).fontSize))),
    minContrast: round(Math.min(...texts.map(contrast))),
  };
}
