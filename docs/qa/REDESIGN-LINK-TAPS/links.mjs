import assert from "node:assert/strict";

export const base = "http://127.0.0.1:3402";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);

export const kinds = ["checkout", "tile", "menu", "drawer"];
export const panel = kind => kind === "menu" || kind === "drawer";
export const prefix = locale => locale === "sw" ? "/sw" : "";
export const start = (kind, locale) => base + (prefix(locale) + (kind === "checkout" ? "/cart" : "") || "/");
export const selectors = {
  checkout: '[data-checkout-bar] a, main a[href$="/checkout"]',
  tile: "[data-category-tile]",
  menu: 'dialog[open] a[href$="/contact"]',
  drawer: 'dialog[open] a[href$="/cart"]',
};

export async function open(browser, locale, width = 390, transform = html => html) {
  const ctx = await browser.newContext({
    viewport: { width, height: width > 600 ? 1040 : 844 }, isMobile: true, hasTouch: true,
    serviceWorkers: "block",
  });
  let documents = 0;
  await ctx.route("**/*", async route => {
    const req = route.request(), u = new URL(req.url());
    if (![base, db].includes(u.origin)) return route.abort();
    if (u.pathname === "/api/events") return route.fulfill({ status: 204, body: "" });
    if (req.resourceType() !== "document") return route.continue();
    documents++;
    const res = await route.fetch({ maxRedirects: 0 });
    const headers = res.headers();
    const csp = headers["content-security-policy"];
    assert.ok(csp?.includes(db), "Expected local build");
    if (browser.browserType().name() === "webkit") {
      headers["content-security-policy"] = csp.replace(/upgrade-insecure-requests;?/g, "");
    }
    return route.fulfill({ response: res, headers, body: transform(await res.text()) });
  });
  await ctx.addInitScript(lang => {
    if (sessionStorage.getItem("jojo-usafi.locale.applied.v1")) return;
    sessionStorage.lt = 0;
    localStorage.setItem("jojo-usafi.locale.v1", lang);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-A02", quantity: 1 }]));
    sessionStorage.setItem("jojo-usafi.checkout-draft.v1", JSON.stringify({
      locale: lang, details: {fullName: "Link Test", phone: "", email: "", address: "", instructions: "Test draft"},
      zoneSlug: "", time: "", paymentPreference: "cash_on_delivery", remember: false, errors: {},
    }));
  }, locale);
  const page = await ctx.newPage();
  page.setDefaultTimeout(14000);
  return { page, documents: () => documents };
}

export async function prepare(page, kind, locale, idle) {
  const from = start(kind, locale);
  const res = await page.goto(from, { waitUntil: "networkidle" });
  assert.equal(res.status(), 200);
  const a = page.locator(selectors[kind]).filter({ visible: true }).first();
  if (panel(kind)) {
    const id = kind === "drawer" ? "cart" : "menu";
    await page.locator('[data-qa-anchor="' + id + '"]:visible').first().tap();
    await page.waitForFunction(key => history.state?.jojoPanel?.panel === key, id);
    await a.waitFor();
  }
  await page.waitForTimeout(idle);
  await a.scrollIntoViewIfNeeded();
  const to = new URL(await a.getAttribute("href"), from);
  assert.equal(to.origin, base);
  assert.equal(to.pathname, prefix(locale) + "/" + ({checkout:"checkout", tile:"shop", menu:"contact", drawer:"cart"})[kind]);
  return { a, to, from };
}

// Mark only the taken recovery branch in the test response, without installing
// a second click observer. Apply the same edit to the embedded Next payload.
export function countRecovery(html) {
  const branch = "if (history.state?.jojoPanel?.url === from)";
  assert.ok(html.includes(branch), "Missing recovery script");
  // Preserve the byte count of the length-prefixed Flight string.
  const result = html.replaceAll("          stop();", "stop();")
    .replaceAll("          " + branch, "++sessionStorage.lt;" + branch);
  assert.equal(result.length, html.length);
  assert.ok(result.includes("++sessionStorage.lt;"));
  return result;
}
export const retries = page => page.evaluate(() => +sessionStorage.lt);
