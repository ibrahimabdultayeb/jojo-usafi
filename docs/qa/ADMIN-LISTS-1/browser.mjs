import { createServerClient } from "@supabase/ssr";
import { login, base, env } from "./local.mjs";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
export const out = name => fileURLToPath(new URL(name,import.meta.url));
export const url = base + "/admin/more/analytics/reorder";
export async function session(role) {
  const {email,password} = await login(role);
  const browser = await chromium.launch({headless:true});
  const page = await browser.newPage({viewport:{width:1440,height:980}});
  await page.route("**/*", route => {
    const host = new URL(route.request().url()).hostname;
    return host === "127.0.0.1" || host === "localhost" ? route.continue() : route.abort();
  });
  const cookies = [];
  const auth = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
    cookies:{getAll:()=>[],setAll:values=>cookies.push(...values)},
  });
  const {error} = await auth.auth.signInWithPassword({email,password});
  if (error) throw error;
  await page.context().addCookies(cookies.map(({name,value})=>({name,value,url:base})));
  return {browser,page};
}
if (process.argv[2] === "before") {
  const {browser,page} = await session("owner");
  await page.goto(url);
  await page.locator("[data-sku]").first().waitFor();
  await page.waitForTimeout(750);
  console.log("Initial rendered rows",await page.locator("[data-sku]").count());
  await page.screenshot({path:out("before.jpg"),quality:80});
  await browser.close();
}
