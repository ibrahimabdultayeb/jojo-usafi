// Run after scripts/dev/Use-LocalSupabase.ps1, against a local Next server built with the same environment.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const base = process.env.SIDEBAR_ORIGIN ?? "http://127.0.0.1:34187";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(url ?? "", /^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/);
// Check the Next configuration before sending a session to the local server.
const probe = await fetch(base + "/showroom/jojo-usafi.webp", { method: "HEAD", redirect: "error" });
const csp = probe.headers.get("content-security-policy") ?? "";
assert(probe.ok && csp.split(";").some(rule => rule.trim().startsWith("connect-src ")
  && rule.split(/\s+/).includes(new URL(url).origin)), "Next server must also target local Supabase");

const local = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Only existing local proof accounts. Use a real Supabase session without sending
// mail, storing credentials or resetting the fixture's password.
async function signIn(browser, role) {
  const email = role === "owner" ? "proof.owner@example.test" : "proof.staff@example.test";
  const { data: profile } = await local.from("admin_profiles").select("auth_user_id")
    .eq("email", email).eq("active", true).eq("role", role).single();
  assert(profile?.auth_user_id, "Missing local proof profile for " + role);
  const { data: link } = await local.auth.admin.generateLink({ type: "magiclink", email });
  assert(link?.user?.id === profile.auth_user_id, "Unexpected local fixture identity");
  const jar = new Map();
  const client = createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: cookies => cookies.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { data } = await client.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "email" });
  assert(data.session && data.user.id === profile.auth_user_id, "Local sign-in failed");
  const context = await browser.newContext({ viewport: { width: 2560, height: 1080 } });
  await context.route("**/*", route => {
    const origin = new URL(route.request().url()).origin;
    return origin === base || origin === new URL(url).origin ? route.continue() : route.abort();
  });
  await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: base })));
  return context;
}

async function load(page, lang, path = "/admin") {
  const response = await page.goto(base + path + "?lang=" + lang, { waitUntil: "domcontentloaded", timeout: 90000 });
  assert(response.ok() && new URL(page.url()).pathname === path, "Expected authenticated admin");
  await page.locator('[data-sidebar-ready=true] .admin-staff-details').waitFor({ state: 'attached' });
  assert((await page.locator(".admin-sidebar").getAttribute("lang")).startsWith(lang));
  await page.evaluate(() => document.fonts.ready);
}

export { signIn, load, base };
