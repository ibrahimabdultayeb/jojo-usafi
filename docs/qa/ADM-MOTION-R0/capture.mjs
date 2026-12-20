// ADM-MOTION-R0 capture. LOCAL ONLY: drives `next start -p 3006` against the
// local Supabase stack as the disposable Owner from seed-local-staff.mjs.
//   node docs/qa/ADM-MOTION-R0/capture.mjs [group ...]
// Groups: auth shell overview orders detail issues products costs lists more
//         tablet phone wide reduced sw
// Writes strips/<id>.jpg and results/<group>.json next to this file.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strip, prepareContext, sleep } from "./strip.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const stripsDir = join(here, "strips"), resultsDir = join(here, "results"), work = join(here, "_work");
for (const d of [stripsDir, resultsDir, work]) mkdirSync(d, { recursive: true });
const base = "http://127.0.0.1:3006";
const EMAIL = "proof.owner@example.test", PASSWORD = "Local-Proof-2026-x!";
const stateFile = join(work, "owner-state.json");
const browser = await chromium.launch();

async function ctx({ width = 1440, height = 900, reduce = false, signedIn = true, mobile = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduce ? "reduce" : "no-preference", storageState: signedIn && existsSync(stateFile) ? stateFile : undefined, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  context.setDefaultTimeout(8000);
  await prepareContext(context);
  const page = await context.newPage();
  return { context, page };
}
async function ensureState() {
  if (existsSync(stateFile)) return;
  const { context, page } = await ctx({ signedIn: false });
  await page.goto(base + "/admin/sign-in");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin(?!\/sign-in)/, { timeout: 30000 });
  await context.storageState({ path: stateFile });
  await context.close();
}
const go = async (page, path) => { await page.goto(base + path, { waitUntil: "networkidle", timeout: 30000 }); await sleep(500); };
const ROUTE = { slow: 1, times: [0, 100, 200, 400, 800, 1600], settle: 1500 };
const LOAD = { slow: 1, times: [0, 60, 120, 200, 400, 800], settle: 1200 };
const LEFT = { x: 0, y: 0, width: 720, height: 450 };

const results = [];
let current;
async function S(page, id, title, action, opts) {
  process.stdout.write(id + " ");
  try {
    const r = await strip(page, stripsDir, id, title, action, opts);
    r.group = current; results.push(r);
    console.log(`${r.error ? "ERR " + r.error : "ok"} anims=${(r.anims || []).length} ${r.image?.kb}KB`);
  } catch (e) { console.log("\n  FAILED " + e.message.split("\n")[0]); results.push({ id, title, group: current, error: "harness: " + e.message.split("\n")[0] }); }
}
const btn = (page, name, exact = true) => page.getByRole("button", { name, exact }).first();
const nav = (page, href) => page.locator(`.admin-branch-item[href="${href}"], .admin-nav-overview[href="${href}"]`).first();

const groups = {
  async auth() {
    const { context, page } = await ctx({ signedIn: false });
    await S(page, "a01-signin-load", "Sign-in page load", () => page.goto(base + "/admin/sign-in", { waitUntil: "commit" }), LOAD);
    await page.locator('input[type="email"]').fill(EMAIL);
    await page.locator('input[type="password"]').fill("wrong-password-123");
    await S(page, "a02-signin-wrong", "Sign-in: wrong password", () => page.locator('button[type="submit"]').click(), { settle: 2500 });
    await page.locator('input[type="password"]').fill(PASSWORD);
    await S(page, "a03-signin-success", "Sign-in: success -> workspace", () => page.locator('button[type="submit"]').click(), { ...ROUTE, times: [0, 150, 300, 600, 1200, 2400], settle: 2500 });
    await context.storageState({ path: stateFile });
    await context.close();
    const anon = await ctx({ signedIn: false });
    await S(anon.page, "a04-forgot-load", "Forgot password load", () => anon.page.goto(base + "/admin/forgot-password", { waitUntil: "commit" }), LOAD);
    await anon.page.locator('input[type="email"]').fill(EMAIL).catch(() => {});
    await S(anon.page, "a05-forgot-submit", "Forgot password submit", () => anon.page.locator('button[type="submit"]').click(), { settle: 3000 });
    await S(anon.page, "a06-setpassword-load", "Set password (no link) load", () => anon.page.goto(base + "/admin/set-password", { waitUntil: "commit" }), LOAD);
    await S(anon.page, "a07-setup-load", "Setup page load", () => anon.page.goto(base + "/admin/setup", { waitUntil: "commit" }), LOAD);
    await S(anon.page, "a08-signed-out-redirect", "Signed-out visit to /admin/orders", () => anon.page.goto(base + "/admin/orders", { waitUntil: "commit" }), LOAD);
    await anon.context.close();
  },
  async shell() {
    const { context, page } = await ctx();
    await go(page, "/admin");
    await S(page, "s01-sidebar-collapse", "Sidebar collapse", () => page.locator(".admin-sidebar-toggle").click(), { settle: 600, clip: LEFT });
    await S(page, "s02-sidebar-expand", "Sidebar expand", () => page.locator(".admin-sidebar-toggle").click(), { settle: 600, clip: LEFT });
    await S(page, "s03-branch-fold", "Branched menu: fold Operations", () => page.locator(".admin-branch-head").first().click(), { clip: ".admin-sidebar", pad: 0, settle: 600 });
    await S(page, "s04-branch-unfold", "Branched menu: unfold Operations", () => page.locator(".admin-branch-head").first().click(), { clip: ".admin-sidebar", pad: 0, settle: 600 });
    await page.locator(".admin-branch-item").nth(2).hover();
    await S(page, "s05-route-overview-orders", "Route: Overview -> Orders (sidebar)", () => nav(page, "/admin/orders").click(), ROUTE);
    await S(page, "s06-route-orders-products", "Route: Orders -> Products (sidebar)", () => nav(page, "/admin/products").click(), ROUTE);
    await S(page, "s07-route-back", "Browser Back -> Orders", () => page.goBack({ waitUntil: "commit" }), ROUTE);
    await S(page, "s08-collapsed-route", "Collapsed rail: route to Customers", async () => { await page.locator(".admin-sidebar-toggle").click(); await sleep(400); await page.locator('.admin-rail-link[href="/admin/customers"]').click(); }, ROUTE);
    await page.locator(".admin-sidebar-toggle").click(); await sleep(400);
    await S(page, "s09-404", "Unknown admin route (404)", () => page.goto(base + "/admin/does-not-exist", { waitUntil: "commit" }), LOAD);
    await S(page, "s10-missing-order", "Missing order id", () => page.goto(base + "/admin/orders/00000000-0000-0000-0000-000000000000", { waitUntil: "commit" }), LOAD);
    await S(page, "s11-bad-customer", "Malformed customer id", () => page.goto(base + "/admin/customers/not-a-real-id", { waitUntil: "commit" }), LOAD);
    await context.close();
  },
  async overview() {
    const { context, page } = await ctx();
    await go(page, "/admin/orders");
    await S(page, "o01-overview-enter", "Overview enter (KPI tween, ribbon, trend)", () => nav(page, "/admin").click(), { slow: 1, times: [0, 120, 240, 400, 700, 1200], settle: 1500 });
    await S(page, "o02-range-30d", "Range picker: 30 days", () => btn(page, "30 days").click(), { settle: 3000 });
    await S(page, "o02b-range-30d-real", "Range picker: 7 days (real time)", () => btn(page, "7 days").click(), { slow: 1, times: [0, 100, 200, 400, 800, 1600], settle: 2000 });
    await S(page, "o03-compare-toggle", "Compare switch off", () => page.getByRole("switch", { name: /Compare/ }).click(), { settle: 2500 });
    await page.getByRole("switch", { name: /Compare/ }).click().catch(() => {}); await sleep(2500);
    await S(page, "o04-custom-range", "Range picker: Custom", () => btn(page, "Custom").click(), { settle: 1000 });
    await page.keyboard.press("Escape"); await go(page, "/admin");
    const trend = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Daily trend" }) });
    await trend.scrollIntoViewIfNeeded();
    await S(page, "o05-trend-metric", "Trend panel: metric -> Orders", () => trend.getByRole("button", { name: "Orders", exact: true }).click(), { settle: 1500 });
    await S(page, "o06-trend-keyboard", "Trend: arrow-key day explore", async () => { await trend.getByRole("slider").first().focus(); await page.keyboard.press("ArrowLeft"); }, { settle: 800 });
    const sellers = page.getByRole("button", { name: "Show top 10" });
    await sellers.scrollIntoViewIfNeeded().catch(() => {});
    await S(page, "o07-sellers-metric", "Seller list: Units -> Profit", () => btn(page, "Profit").click(), { settle: 1500 });
    await S(page, "o08-sellers-expand", "Seller list: Show top 10", () => sellers.click(), { settle: 1000 });
    const showAll = page.getByRole("button", { name: /^Show all/ }).first();
    await showAll.scrollIntoViewIfNeeded().catch(() => {});
    await S(page, "o09-show-all", "Queue/insights: Show all", () => showAll.click(), { settle: 1000 });
    await S(page, "o10-kpi-hover", "KPI card hover", () => page.locator("article").first().hover(), { settle: 500 });
    await context.close();
  },
  async orders() {
    const { context, page } = await ctx();
    await go(page, "/admin/orders");
    await S(page, "r01-search", "Orders search 'JU-00000'", () => page.getByRole("searchbox").fill("JU-00000"), { settle: 2500 });
    await S(page, "r02-search-clear", "Orders search cleared", () => page.getByRole("searchbox").fill(""), { settle: 2500 });
    await S(page, "r03-filters-open", "Filters and sorting: open", () => btn(page, "Filters and sorting").click(), { settle: 600 });
    await S(page, "r04-filter-choose", "Filter: tick first option", () => page.locator('[data-open=true] input[type=checkbox], [data-open=true] input[type=radio]').first().check(), { settle: 2500 });
    await S(page, "r05-filters-close", "Filters: close with Escape", () => page.keyboard.press("Escape"), { settle: 600 });
    await go(page, "/admin/orders");
    const next = btn(page, "Next"); await next.scrollIntoViewIfNeeded();
    await S(page, "r06-next-page", "Pagination: Next", () => next.click(), { settle: 2000 });
    await go(page, "/admin/orders");
    await S(page, "r07-row-open", "Row: open order (Confirm order)", () => page.getByRole("link", { name: /^Confirm order JU-/ }).first().click(), ROUTE);
    await go(page, "/admin/orders");
    await S(page, "r08-row-hover", "Row hover", () => page.locator(".admin-orders-table tbody tr").nth(1).hover(), { settle: 400 });
    await context.close();
  },
  async detail() {
    const { context, page } = await ctx();
    await go(page, "/admin/orders?stage=new");
    const links = await page.locator('a[href^="/admin/orders/"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute("href")))]);
    const [first, second, third] = links;
    console.log("new orders", links.length);
    await go(page, first);
    await S(page, "d01-await-confirmation", "Order: Await customer confirmation", () => btn(page, "Await customer confirmation").click(), { settle: 3000 });
    await S(page, "d02-primary-confirm", "Order: primary Confirm order", () => page.locator(".admin-primary-action").click(), { settle: 3000 });
    await S(page, "d03-toast-dismiss", "Toast dismiss", () => page.getByRole("button", { name: "Dismiss notification" }).click(), { settle: 500 });
    await S(page, "d04-amend-open", "Amend sheet: open", () => btn(page, "Amend items").click(), { settle: 600 });
    await S(page, "d05-amend-close", "Amend sheet: Escape", () => page.keyboard.press("Escape"), { settle: 600 });
    await S(page, "d06-cancel-open", "Cancel sheet: open", () => btn(page, "Cancel order").click(), { settle: 600 });
    await S(page, "d07-cancel-close", "Cancel sheet: Close button", () => page.getByRole("dialog").getByRole("button", { name: "Close" }).click(), { settle: 600 });
    await S(page, "d08-note-open", "Staff note: Add note", () => page.getByRole("button", { name: /^(Add|Edit) note$/ }).click(), { settle: 600 });
    await page.locator("textarea").last().fill("Motion audit note " + Date.now().toString(36));
    await S(page, "d09-note-save", "Staff note: Save", () => btn(page, "Save note").click(), { settle: 2500 });
    await go(page, second);
    await context.setOffline(true);
    await S(page, "d10-offline-failure", "Failure: action while offline", () => btn(page, "Await customer confirmation").click(), { settle: 3000 });
    await context.setOffline(false);
    await go(page, "/admin/orders?stage=out_for_delivery");
    const ofd = await page.locator('a[href^="/admin/orders/"]').first().getAttribute("href");
    await go(page, ofd);
    await S(page, "d11-payment-open", "Out for delivery: primary opens payment sheet", () => page.locator(".admin-primary-action").click(), { settle: 600 });
    await page.keyboard.press("Escape"); await sleep(500);
    await S(page, "d12-failed-open", "Delivery failed sheet: open", () => btn(page, "Delivery failed").click(), { settle: 600 });
    await page.keyboard.press("Escape"); await sleep(500);
    await go(page, third);
    await S(page, "d13-steps-change", "Status steps after confirm (steps strip)", () => page.locator(".admin-primary-action").click(), { clip: ".admin-order-steps", settle: 3000 });
    await context.close();
  },
  async issues() {
    const { context, page } = await ctx();
    await go(page, "/admin/orders");
    await S(page, "i01-issues-enter", "Route: Order Issues", () => nav(page, "/admin/order-issues").click(), ROUTE);
    await S(page, "i02-resolve", "Resolve one issue", () => btn(page, "Resolve").click(), { settle: 3000 });
    await context.close();
  },
  async products() {
    const { context, page } = await ctx();
    await go(page, "/admin/products");
    await S(page, "p01-search", "Products search 'deter'", () => page.getByRole("searchbox").fill("deter"), { settle: 2500 });
    await page.getByRole("searchbox").fill(""); await sleep(1500);
    await S(page, "p02-open-editor", "Row -> product editor", () => page.locator('a[href^="/admin/products/EP"]').first().click(), ROUTE);
    const offer = page.getByRole("textbox", { name: /Offer price/ });
    await S(page, "p03-edit-dirty", "Editor: type offer price (dirty state)", () => offer.fill("37000"), { settle: 800 });
    const save = page.getByRole("button", { name: /^Save/ }).filter({ hasNot: page.locator("[disabled]") });
    console.log("save buttons:", await page.getByRole("button", { name: /save/i }).allInnerTexts());
    await S(page, "p04-editor-save", "Editor: Save", () => page.getByRole("button", { name: /^Save (changes|product|price)/i }).first().click(), { settle: 3000 });
    await offer.fill(""); await page.getByRole("button", { name: /^Save (changes|product|price)/i }).first().click().catch(() => {}); await sleep(2500);
    await S(page, "p05-toggle-featured", "Editor: Featured switch", () => page.getByRole("switch", { name: /^Featured/ }).click(), { settle: 2500 });
    await page.getByRole("switch", { name: /^Featured/ }).click().catch(() => {}); await sleep(2500);
    await S(page, "p06-receive-open", "Editor: Receive stock", () => btn(page, "Receive stock").click(), { settle: 800 });
    await page.keyboard.press("Escape"); await sleep(500);
    await S(page, "p07-more-details", "Editor: More details fold", () => page.getByText("More details").first().click(), { settle: 600 });
    await page.locator('input[type="number"], input[name*=cost i]').first().scrollIntoViewIfNeeded().catch(() => {});
    await page.getByRole("textbox", { name: "New unit cost (TSh)" }).fill("20000");
    await S(page, "p08-cost-save", "Cost editor: Save cost", () => btn(page, "Save cost").click(), { settle: 3000 });
    // Photo: a product without one, then remove again.
    await go(page, "/admin/inventory");
    const missing = await page.locator(".inventory-card:has(.inventory-photo-missing) a[href^='/admin/products/']").first().getAttribute("href").catch(() => null);
    console.log("no-photo product", missing);
    if (missing) {
      await go(page, missing.split("?")[0]);
      await S(page, "p09-photo-upload", "Photo upload (choose file)", () => page.locator('input[type="file"]').first().setInputFiles(join(here, "..", "ADM-WEBSITE", "fixture-logo.png")), { settle: 4000 });
      await S(page, "p10-photo-remove", "Photo remove", () => btn(page, "Remove photo").click(), { settle: 3000 });
      const confirm = page.getByRole("dialog").getByRole("button", { name: /Remove/ });
      if (await confirm.count()) await S(page, "p11-photo-remove-confirm", "Photo remove confirm", () => confirm.last().click(), { settle: 3000 });
    }
    await context.close();
  },
  async costs() {
    const { context, page } = await ctx();
    await go(page, "/admin/products");
    await S(page, "c01-costs-enter", "Route: Cost Prices", () => page.goto(base + "/admin/products/cost-prices", { waitUntil: "commit" }), LOAD);
    await sleep(800);
    writeFileSync(join(work, "bad.csv"), "nothing,here\n1,2\n");
    writeFileSync(join(work, "good.csv"), "sku,unit_cost_tzs,note\nEP05-A02,20000,motion audit\n");
    const input = page.locator('input[type="file"]').first();
    await S(page, "c02-upload-bad", "Cost CSV: wrong columns", () => input.setInputFiles(join(work, "bad.csv")), { settle: 2500 });
    await S(page, "c03-upload-good", "Cost CSV: valid file -> preview", () => input.setInputFiles(join(work, "good.csv")), { settle: 2500 });
    console.log("cost buttons:", await page.getByRole("button").allInnerTexts());
    await context.close();
  },
  async lists() {
    const { context, page } = await ctx();
    await go(page, "/admin/products");
    await S(page, "v01-inventory-enter", "Route: Inventory", () => nav(page, "/admin/inventory").click(), ROUTE);
    await S(page, "v02-inventory-search", "Inventory search 'floor'", () => page.getByRole("searchbox").fill("floor"), { settle: 2500 });
    await page.getByRole("searchbox").fill(""); await sleep(1500);
    await S(page, "v03-inventory-filters", "Inventory filters open", () => btn(page, "Filters and sorting").click(), { settle: 600 });
    await page.keyboard.press("Escape");
    const n = btn(page, "Next"); await n.scrollIntoViewIfNeeded();
    await S(page, "v04-inventory-next", "Inventory: Next page", () => n.click(), { settle: 2000 });
    await S(page, "u01-customers-enter", "Route: Customers", () => nav(page, "/admin/customers").click(), ROUTE);
    await S(page, "u02-customers-search", "Customers search 'test'", () => page.getByRole("searchbox").fill("test"), { settle: 2500 });
    await page.getByRole("searchbox").fill(""); await sleep(1500);
    await S(page, "u03-customer-open", "Customer row -> detail", () => page.locator('a[href^="/admin/customers/"]').first().click(), ROUTE);
    await S(page, "u04-customer-back", "Customer detail: back link", () => page.locator(".admin-back").click(), ROUTE);
    await context.close();
  },
  async more() {
    const { context, page } = await ctx();
    await go(page, "/admin");
    await S(page, "m01-more-hub", "More hub load", () => page.goto(base + "/admin/more", { waitUntil: "commit" }), LOAD);
    await sleep(500);
    await S(page, "m02-zones-enter", "Route: Delivery Zones", () => nav(page, "/admin/more/delivery-zones").click(), ROUTE);
    await S(page, "m03-zone-add-open", "Zones: Add a zone", () => btn(page, "Add a zone").click(), { settle: 800 });
    await page.keyboard.press("Escape"); await sleep(600);
    await S(page, "m04-zone-edit-open", "Zones: Edit", () => btn(page, "Edit").click(), { settle: 800 });
    await S(page, "m05-zone-edit-close", "Zones: close (Escape)", () => page.keyboard.press("Escape"), { settle: 600 });
    await S(page, "m06-media-enter", "Route: Media Library", () => nav(page, "/admin/more/media").click(), ROUTE);
    const mn = btn(page, "Next"); await mn.scrollIntoViewIfNeeded().catch(() => {});
    await S(page, "m07-media-next", "Media: Next page", () => mn.click(), { settle: 2000 });
    await S(page, "m08-settings-enter", "Route: Settings", () => nav(page, "/admin/more/settings").click(), ROUTE);
    await S(page, "m09-settings-save-social", "Settings: Save social links", () => btn(page, "Save social links").click(), { settle: 2500 });
    await page.locator("#shop-logo-file").scrollIntoViewIfNeeded().catch(() => {});
    await S(page, "m10-logo-choose", "Settings: choose logo (preview)", () => page.locator("#shop-logo-file").setInputFiles(join(here, "..", "ADM-WEBSITE", "fixture-logo.png")), { settle: 1200 });
    await S(page, "m11-staff-enter", "Route: Team & Permissions", () => nav(page, "/admin/more/staff").click(), ROUTE);
    await S(page, "m12-staff-add-open", "Staff: Add someone", () => btn(page, "Add someone").click(), { settle: 800 });
    await page.keyboard.press("Escape"); await sleep(600);
    await S(page, "m13-staff-role-open", "Staff: role dropdown", () => page.getByRole("combobox").first().click(), { settle: 600 });
    await page.keyboard.press("Escape"); await sleep(400);
    await S(page, "m14-sync-enter", "Route: Catalogue Sync", () => nav(page, "/admin/more/catalogue-sync").click(), ROUTE);
    await S(page, "m15-sync-check", "Sync: Check first", () => btn(page, "Check first, change nothing").click(), { settle: 3000 });
    await S(page, "m16-sync-language", "Sync: language segment", () => btn(page, "Kiswahili").click(), { settle: 800 });
    await S(page, "m17-website-enter", "Route: Website", () => nav(page, "/admin/more/website").click(), ROUTE);
    await S(page, "m18-website-toggle", "Website: toggle promotion band (draft)", () => page.getByRole("switch", { name: /promotion band/ }).click(), { settle: 3000 });
    const discard = page.getByRole("button", { name: /Discard draft/ }).first();
    if (await discard.isEnabled().catch(() => false)) {
      await S(page, "m19-website-discard-dialog", "Website: Discard dialog", () => discard.click(), { settle: 800 });
      await S(page, "m20-website-discard-confirm", "Website: Discard confirm", () => page.getByRole("dialog").getByRole("button", { name: "Discard draft" }).click(), { settle: 3000 });
    }
    await S(page, "m21-activity-enter", "Route: Activity Log", () => nav(page, "/admin/more/activity").click(), ROUTE);
    const an = btn(page, "Next"); await an.scrollIntoViewIfNeeded().catch(() => {});
    await S(page, "m22-activity-next", "Activity: Next page", () => an.click(), { settle: 2000 });
    await S(page, "m23-analytics-enter", "Route: Reports (Analytics)", () => nav(page, "/admin/more/analytics").click(), ROUTE);
    await S(page, "m24-journey-enter", "Route: Website Journey", () => page.goto(base + "/admin/more/analytics/website-journey", { waitUntil: "commit" }), LOAD);
    await sleep(1500);
    await S(page, "m25-journey-range", "Journey: 30 days", () => btn(page, "30 days").click(), { settle: 3000 });
    await S(page, "m26-journey-category", "Journey: Category dropdown", () => page.getByRole("combobox", { name: "Category" }).click(), { settle: 600 });
    await context.close();
  },
  async extra() {
    const { default: sharp } = await import("sharp");
    const big = join(work, "photo-800.png");
    await sharp({ create: { width: 800, height: 800, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
      .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect x="250" y="120" width="300" height="560" rx="40" fill="#2463c4"/><text x="400" y="420" font-size="60" text-anchor="middle" fill="#fff" font-family="Arial">AUDIT</text></svg>') }]).png().toFile(big);
    const { context, page } = await ctx();
    await go(page, "/admin/products/EP05-A02");
    console.log("EP05-A02 offer price after earlier test:", JSON.stringify(await page.getByRole("textbox", { name: /Offer price/ }).inputValue()));
    await go(page, "/admin/products/EP14-A01");
    await S(page, "p12-photo-upload-ok", "Photo upload (valid 800px file)", () => page.locator('input[type="file"]').first().setInputFiles(big), { settle: 5000 });
    await S(page, "p13-photo-remove", "Photo remove", () => btn(page, "Remove photo").click(), { settle: 1500 });
    const confirm = page.getByRole("dialog").getByRole("button", { name: /Remove/ });
    if (await confirm.count()) await S(page, "p14-photo-remove-confirm", "Photo remove: confirm", () => confirm.last().click(), { settle: 3500 });
    console.log("EP14-A01 photo buttons now:", await page.getByRole("button", { name: /photo/i }).allInnerTexts());
    await S(page, "p15-receive-stock", "Editor: Receive stock (inline form)", () => btn(page, "Receive stock").click(), { clip: "main", settle: 800 });
    await context.close();
  },
  async tablet() { await small("t", 768, 1024); },
  async phone() { await small("h", 390, 844); },
  async wide() {
    const { context, page } = await ctx({ width: 1920, height: 1080 });
    await go(page, "/admin/orders");
    await S(page, "w01-overview-enter", "1920: Overview enter", () => nav(page, "/admin").click(), { slow: 1, times: [0, 120, 240, 400, 700, 1200], settle: 1500 });
    await S(page, "w02-sidebar-collapse", "1920: Sidebar collapse", () => page.locator(".admin-sidebar-toggle").click(), { settle: 600, clip: { x: 0, y: 0, width: 960, height: 540 } });
    await page.locator(".admin-sidebar-toggle").click(); await sleep(500);
    await context.close();
  },
  async reduced() {
    const { context, page } = await ctx({ reduce: true });
    await go(page, "/admin/orders");
    await S(page, "x01-overview-enter", "REDUCED: Overview enter", () => nav(page, "/admin").click(), { slow: 1, times: [0, 120, 240, 400, 700, 1200], settle: 1500 });
    await S(page, "x02-sidebar-collapse", "REDUCED: Sidebar collapse", () => page.locator(".admin-sidebar-toggle").click(), { settle: 600, clip: LEFT });
    await page.locator(".admin-sidebar-toggle").click(); await sleep(500);
    await S(page, "x03-branch-fold", "REDUCED: Branched menu fold", () => page.locator(".admin-branch-head").first().click(), { clip: ".admin-sidebar", pad: 0, settle: 600 });
    await page.locator(".admin-branch-head").first().click(); await sleep(500);
    await S(page, "x04-route", "REDUCED: Route Overview -> Orders", () => nav(page, "/admin/orders").click(), ROUTE);
    await S(page, "x05-filters-open", "REDUCED: Filters open", () => btn(page, "Filters and sorting").click(), { settle: 600 });
    await page.keyboard.press("Escape");
    await go(page, "/admin/orders?stage=awaiting_confirmation");
    await go(page, await page.locator('a[href^="/admin/orders/"]').first().getAttribute("href"));
    await S(page, "x06-sheet-open", "REDUCED: Amend sheet open", () => btn(page, "Amend items").click(), { settle: 600 });
    await S(page, "x07-sheet-close", "REDUCED: Amend sheet close", () => page.keyboard.press("Escape"), { settle: 600 });
    await S(page, "x08-range", "REDUCED: Overview range change", async () => { await go(page, "/admin"); await btn(page, "30 days").click(); }, { settle: 3000 });
    await context.close();
  },
  async sw() {
    const { context, page } = await ctx();
    await S(page, "sw1-overview", "SW: Overview load", () => page.goto(base + "/admin?lang=sw", { waitUntil: "commit" }), { ...LOAD, settle: 2000 });
    await go(page, "/admin/orders?lang=sw");
    await S(page, "sw2-orders-filters", "SW: Orders filters open", () => page.locator('button[aria-expanded]').filter({ has: page.locator("svg") }).last().click(), { settle: 800 });
    await go(page, "/admin/more/catalogue-sync?lang=sw");
    await S(page, "sw3-sync-check", "SW: Catalogue Sync check", () => page.locator("main button").first().click(), { settle: 3000 });
    await context.close();
  },
};

async function small(p, width, height) {
  const { context, page } = await ctx({ width, height, mobile: true });
  await go(page, "/admin");
  await S(page, `${p}01-overview-load`, `${width}: Overview load`, () => page.goto(base + "/admin", { waitUntil: "commit" }), { ...LOAD, settle: 2000 });
  await S(page, `${p}02-menu-open`, `${width}: Navigation sheet open`, () => page.locator(".admin-mobile-menu").click(), { settle: 600 });
  await S(page, `${p}03-menu-branch-fold`, `${width}: Sheet branch fold`, () => page.getByRole("dialog").locator(".admin-branch-head").first().click(), { settle: 600 });
  await page.getByRole("dialog").locator(".admin-branch-head").first().click().catch(() => {}); await sleep(400);
  await S(page, `${p}04-menu-navigate`, `${width}: Sheet -> Customers`, () => page.getByRole("dialog").locator('a[href="/admin/customers"]').click(), ROUTE);
  await S(page, `${p}05-bottomnav-orders`, `${width}: Bottom nav -> Orders`, () => page.locator('.admin-bottom-nav a[href="/admin/orders"]').click(), ROUTE);
  await S(page, `${p}06-filters-open`, `${width}: Filters open`, () => btn(page, "Filters and sorting").click(), { settle: 600 });
  await page.keyboard.press("Escape"); await sleep(400);
  await go(page, "/admin/orders?stage=awaiting_confirmation");
  await go(page, await page.locator('a[href^="/admin/orders/"]').first().getAttribute("href"));
  await page.getByRole("button", { name: "Amend items" }).scrollIntoViewIfNeeded();
  await S(page, `${p}07-sheet-open`, `${width}: Amend sheet open`, () => btn(page, "Amend items").click(), { settle: 600 });
  await S(page, `${p}08-sheet-close`, `${width}: Amend sheet close`, () => page.keyboard.press("Escape"), { settle: 600 });
  await S(page, `${p}09-bottomnav-more`, `${width}: Bottom nav -> More`, () => page.locator('.admin-bottom-nav a[href="/admin/more"]').click(), ROUTE);
  await context.close();
}

await ensureState();
const pick = process.argv.slice(2);
for (const g of pick.length ? pick : Object.keys(groups)) {
  current = g; console.log("\n=== " + g);
  const start = results.length;
  try { await groups[g](); } catch (e) { console.log("GROUP FAILED " + g + ": " + e.message.split("\n")[0]); }
  writeFileSync(join(resultsDir, g + ".json"), JSON.stringify(results.slice(start), null, 1));
}
await browser.close();
