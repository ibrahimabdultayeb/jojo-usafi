/** Blocks statistics. For WebKit on loopback http, drops the one CSP rule that would upgrade local assets to https. */
export async function prepare(page, site, engine) {
  await page.route("**/api/**", r => r.request().method() === "POST" ? r.abort() : r.continue());
  if (engine !== "webkit" || !site.startsWith("http://127.0.0.1")) return;
  await page.route("**/*", async route => {
    if (route.request().resourceType() !== "document") return route.fallback();
    const response = await route.fetch(), headers = response.headers();
    if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace(/;?\s*upgrade-insecure-requests/, "");
    return route.fulfill({ response, headers });
  });
}
