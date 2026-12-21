// Playwright sessions for the private AL2C app (127.0.0.1:3197). Real local Supabase sign-ins,
// cookies set directly (no sign-in form). Every request outside loopback is blocked.
import { createServerClient } from "@supabase/ssr";
import { login, base, env } from "./local.mjs";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
export { base };
export const out = name => fileURLToPath(new URL(name, import.meta.url));
export const paths = {
  customers: "/admin/customers",
  regular: "/admin/more/analytics/regular-customers",
  activity: "/admin/more/activity",
};
export async function session(role, viewport = { width: 1440, height: 980 }) {
  const { email, password } = await login(role);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport });
  await page.route("**/*", route => {
    const host = new URL(route.request().url()).hostname;
    return host === "127.0.0.1" || host === "localhost" ? route.continue() : route.abort();
  });
  const cookies = [];
  const auth = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: { getAll: () => [], setAll: values => cookies.push(...values) },
  });
  const { error } = await auth.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await page.context().addCookies(cookies.map(({ name, value }) => ({ name, value, url: base })));
  return { browser, page };
}
export async function settled(page) {
  await page.locator("[data-results][aria-busy=false]").first().waitFor();
  await page.waitForFunction(() => !document.querySelector("[data-page-frame] [inert]"));
  await page.waitForTimeout(80);
}
