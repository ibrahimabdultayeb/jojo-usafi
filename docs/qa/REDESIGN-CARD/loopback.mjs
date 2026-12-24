import assert from "node:assert/strict";

export const origin = "http://127.0.0.1:3405";
export const db = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(["http://127.0.0.1:54321", "http://127.0.0.1:3406"].includes(db));

export async function localOnly(page, engine) {
  page.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
  await page.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (![origin, db].includes(url.origin)) return route.abort();
    if (url.pathname === "/api/events") return route.fulfill({status: 204});
    // Windows WebKit otherwise upgrades loopback HTTP assets to HTTPS.
    if (engine.name() === "webkit" && req.resourceType() === "document") {
      const response = await route.fetch({maxRedirects: 0});
      const headers = response.headers();
      const csp = "content-security-policy";
      if (headers[csp]) headers[csp] = headers[csp].replace(/upgrade-insecure-requests;?/g, "");
      return route.fulfill({response, headers});
    }
    return route.continue();
  });
}
