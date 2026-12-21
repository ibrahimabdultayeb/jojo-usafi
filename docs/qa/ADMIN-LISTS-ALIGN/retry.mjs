import assert from "node:assert/strict";

// Pass a fresh authenticated Playwright page from the local staff harness.
// All writes are aborted before the server, including on a second click.
export async function checkDraftRetries(page, language = "en", capture = async () => {}) {
  const origin = "http://127.0.0.1:3014";
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
  assert.ok(["en", "sw"].includes(language));
  const cases = [
    ["edit", "delivery-zones", /^edit$|^hariri$/i, /save changes|hifadhi mabadiliko/i],
    ["new", "delivery-zones", /add a zone|ongeza eneo/i, /save inactive zone|hifadhi eneo likiwa/i],
    ["invite", "staff", /add someone|ongeza mtu/i, /add them|mwongeze/i],
  ];
  let attempts = 0;
  const block = route => {
    const request = route.request();
    if (request.method() === "GET" && new URL(request.url()).origin === origin) return route.fallback();
    if (request.headers()["next-action"]) attempts++;
    return route.abort("failed");
  };
  await page.route("**/*", block);
  try {
    for (const [kind, path, open, save] of cases) {
      attempts = 0;
      await page.goto(origin + "/admin/more/" + path + "?lang=" + language);
      await page.locator("main [data-admin-list]").first().waitFor({ state: "attached" });
      await page.getByRole("button", { name: open }).first().click();
      const sheet = page.getByRole("dialog");
      const name = sheet.locator("input").first();
      const draft = kind === "invite" ? "Example Staff" : "Test zone draft";
      await name.fill(draft);
      if (kind === "invite") {
        await sheet.locator("input[type=email]").fill("example@example.test");
        await sheet.locator("button[aria-pressed]").last().click();
      }
      const action = sheet.getByRole("button", { name: save });
      const retry = sheet.getByRole("button", { name: language === "en" ? /^retry$/i : /^jaribu tena$/i });
      await action.click();
      await retry.waitFor();
      assert.equal(attempts, 1);
      assert.equal(await action.count(), 0);
      assert.equal(await name.inputValue(), draft);
      await capture(kind, sheet);
      // Editing a field after a failure must not restore the previous payload.
      await name.fill(draft + " 2");
      await retry.click();
      await retry.waitFor();
      assert.equal(attempts, 2);
      assert.equal(await name.inputValue(), draft + " 2");
      if (kind === "invite") {
        assert.equal(await sheet.locator("input[type=email]").inputValue(), "example@example.test");
        assert.equal(await sheet.locator("button[aria-pressed]").last().getAttribute("aria-pressed"), "true");
      }
    }
  } finally {
    await page.unroute("**/*", block);
  }
}
