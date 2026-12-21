// Worktree-private Supabase only. The imported helper verifies the project ID,
// API URL and both loopback port bindings before reading local credentials.
import { env } from "../ADMIN-LISTS-2-PRODUCTS/local.mjs";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

export const base = "http://127.0.0.1:3379";
const api = env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(api,"http://127.0.0.1:62321");
export const out = file => fileURLToPath(new URL(file,import.meta.url));
export const save = (file,data) => writeFileSync(out(file),JSON.stringify(data,null,2)+"\n");
export const routes = {
  products:"products",inventory:"inventory",reorder:"more/analytics/reorder",
  orders:"orders",issues:"order-issues",goals:"more/analytics/progress",
};
export const combo = ".glide-select__trigger:visible";
export const menu = ".glide-select__menu[data-state=open]";
const sessions = new Map();
async function session(role) {
  if (role === "shop") return [];
  assert(["owner","order_staff"].includes(role));
  if (sessions.has(role)) return sessions.get(role);
  const admin = createClient(api,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const email = "glide."+role+"."+randomUUID()+"@example.test";
  const password = randomUUID()+"aA9!";
  const user = await admin.auth.admin.createUser({email,password,email_confirm:true});
  assert.ifError(user.error);
  const profile = await admin.from("admin_profiles").insert({
    email,role,full_name:"Local QA "+role,active:true,auth_user_id:user.data.user.id,
  });
  assert.ifError(profile.error);
  const cookies=[];
  const auth = createServerClient(api,env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
    cookies:{getAll:()=>[],setAll:items=>cookies.push(...items.map(({name,value})=>({name,value,url:base})))},
  });
  const login = await auth.auth.signInWithPassword({email,password});
  assert.ifError(login.error);
  sessions.set(role,cookies);
  return cookies;
}
export async function openPage(browser,role,width,reduced=false) {
  const ctx = await browser.newContext({
    viewport:{width,height:width<600?844:980}, hasTouch:width<600,
    reducedMotion:reduced?"reduce":"no-preference",
  });
  await ctx.route("**/*", route => [base,api].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  await ctx.addCookies(await session(role));
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror",e=>{ throw e; });
  return page;
}
export async function load(page,route,lang,query="") {
  const path = route==="contact" ? (lang==="sw"?"/sw":"")+"/contact"
    : "/admin/"+routes[route]+"?lang="+lang+"&per=25&page=1&view=list"+query;
  if (route==="contact") await page.addInitScript(locale=>localStorage.setItem("jojo-usafi.locale.v1",locale),lang);
  await page.goto(base+path+(route==="contact"?"#report":""),{waitUntil:"domcontentloaded",timeout:30000});
  assert.equal(new URL(page.url()).pathname,path.split("?")[0]);
  if (route==="goals") {
    await page.locator('[data-goals=full] button[aria-haspopup=dialog]').click();
    await page.locator("[data-goal-editor]").waitFor();
  } else if (route==="contact") {
    await page.locator(combo).first().waitFor();
    await page.waitForTimeout(450);
    await page.locator("#report").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  } else {
    await page.locator("[data-results][aria-busy=false]").first().waitFor();
  }
  await page.locator(combo).first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(520);
}
export async function run(fn) {
  mkdirSync(out("screens"),{recursive:true});
  const browser=await chromium.launch({headless:true});
  try { await fn(browser); } finally { await browser.close(); }
}
