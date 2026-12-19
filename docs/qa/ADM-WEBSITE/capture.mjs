// LOCAL STACK ONLY. Drives the built app (next start on http://127.0.0.1:3111)
// against the local Supabase stack with the two throwaway logins created by
// seed-local-staff.mjs, and writes the JPEG proofs next to this file.
//
//   node docs/qa/ADM-WEBSITE/capture.mjs
//
// Every claim it makes is asserted; a failed assertion stops the run with its
// name, so a saved JPEG is never evidence of something that did not happen.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3111";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base)) throw new Error("BLOCKED: local app only");
const password = "Local-Proof-2026-x!";
const results = [];

const check = (name, ok) => { results.push({ name, ok: !!ok }); if (!ok) throw new Error("ASSERTION FAILED: " + name); console.log("ok  ", name); };
const gate = async (page) => { const sw = new URL(page.url()).pathname.startsWith("/sw"); const b = page.getByRole("button", { name: sw ? /Endelea kwa Kiswahili/ : /Continue in English/ }); if (await b.count()) await b.first().click().catch(() => {}); await page.waitForTimeout(700); };
const shot = (page, name, full = false) => page.screenshot({ path: join(here, name + ".jpg"), type: "jpeg", quality: 62, fullPage: full });

const browser = await chromium.launch();

async function signedIn(email) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin(?!\/sign-in)/, { timeout: 30000 });
  return { context, page };
}

// A small transparent PNG logo, drawn by the browser itself.
const logoPath = join(here, "fixture-logo.png");
{
  const context = await browser.newContext({ viewport: { width: 320, height: 96 } });
  const page = await context.newPage();
  await page.setContent('<body style="margin:0;background:transparent"><div style="width:320px;height:96px;display:flex;align-items:center;justify-content:center;font:800 40px Arial;color:#0a7a3b;letter-spacing:2px;border-radius:18px;border:6px solid #0a7a3b;box-sizing:border-box">PROOF&nbsp;LOGO</div></body>');
  await page.screenshot({ path: logoPath, omitBackground: true, type: "png" });
  await context.close();
}

const customerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const customer = await customerContext.newPage();
const home = async () => { await customer.goto(base + "/", { waitUntil: "networkidle" }); return customer.content(); };

/* ------------------------------------------------------------ the Owner */
const owner = await signedIn("proof.owner@example.test");
const site = owner.page;

await site.goto(base + "/admin/more/website", { waitUntil: "networkidle" });
// Re-runnable: throw away a draft an earlier, interrupted run left behind.
if (await site.getByRole("button", { name: /Discard draft/ }).isEnabled()) {
  await site.getByRole("button", { name: /Discard draft/ }).click();
  await site.getByRole("button", { name: "Discard draft" }).last().click();
  await site.getByText(/Draft discarded/).waitFor();
  await site.goto(base + "/admin/more/website", { waitUntil: "networkidle" });
}
check("page no longer claims changes appear straight away", !(await site.content()).includes("straight away"));
check("clean state says live, no unpublished changes", await site.getByText("Live — no unpublished changes").isVisible());
check("Publish is disabled with no draft", await site.getByRole("button", { name: /Publish/ }).isDisabled());
await shot(site, "01-website-clean", true);

const DRAFT = "PROOF DRAFT — Free delivery " + Date.now().toString(36);
await site.getByLabel("Announcement — English").fill(DRAFT);
await site.getByLabel("Announcement — English").press("Tab");
await site.getByText("Unpublished changes").first().waitFor({ timeout: 20000 });
check("editing shows Unpublished changes", true);
const waiting = await site.getByText(/Waiting to go live/).first().innerText();
check("the status names what is waiting (" + waiting.slice(-60) + ")", /Announcement \(English\)/.test(waiting));
await shot(site, "02-website-unpublished-changes", true);

check("customers do NOT see the draft (home page HTML)", !(await home()).includes(DRAFT));

// Preview: staff-only, shows the draft with the bar.
await site.goto(base + "/api/website-preview?mode=on&lang=en", { waitUntil: "networkidle" });
check("preview opens the homepage", new URL(site.url()).pathname === "/");
check("preview shows the draft announcement", (await site.content()).includes(DRAFT));
check("preview shows the 'Preview — not live' bar", await site.getByText("Preview — not live").isVisible());
await gate(site); await shot(site, "03-storefront-preview-bar");
await site.goto(base + "/api/website-preview?mode=on&lang=sw", { waitUntil: "networkidle" });
check("Kiswahili preview bar", await site.getByText("Hakiki — bado haijachapishwa").isVisible());
await gate(site); await shot(site, "04-storefront-preview-bar-kiswahili");

check("a customer still never sees the draft or the bar", !(await home()).includes(DRAFT) && !(await customer.content()).includes("Preview — not live"));
await gate(customer); await shot(customer, "05-customer-view-unchanged");

// A visitor with a COPIED preview cookie but no staff session sees nothing.
{
  const cookies = (await owner.context.cookies()).filter((c) => c.name.startsWith("__prerender_bypass") || c.name.startsWith("__next_preview_data"));
  const thief = await browser.newContext();
  await thief.addCookies(cookies.map((c) => ({ name: c.name, value: c.value, url: base })));
  const stolen = await thief.newPage();
  await stolen.goto(base + "/", { waitUntil: "networkidle" });
  check("a copied preview cookie without a staff login shows no draft and no bar",
    !(await stolen.content()).includes(DRAFT) && !(await stolen.content()).includes("Preview — not live"));
  await thief.close();
}

// Exit preview, publish with confirmation.
await site.goto(base + "/api/website-preview?mode=off", { waitUntil: "networkidle" });
check("leaving preview returns to the Website page", new URL(site.url()).pathname === "/admin/more/website");
await site.getByRole("button", { name: /Publish/ }).click();
await site.getByRole("dialog", { name: "Publish these changes?" }).waitFor();
check("confirm dialog lists what will change", await site.getByRole("dialog").getByText("Announcement (English)").isVisible());
await shot(site, "06-publish-confirm");
await site.getByRole("button", { name: "Publish now" }).click();
await site.getByText(/^Published\. Now live:/).waitFor({ timeout: 20000 });
check("publish reports success", true);
check("status returns to live", await site.getByText("Live — no unpublished changes").isVisible());
await shot(site, "07-website-published", true);
check("customers now see the published announcement", (await home()).includes(DRAFT));
await gate(customer); await shot(customer, "08-customer-view-published");

// Discard.
await site.getByLabel("Announcement — English").fill("PROOF second draft");
await site.getByLabel("Announcement — English").press("Tab");
await site.getByText("Unpublished changes").first().waitFor({ timeout: 20000 });
await site.getByRole("button", { name: /Discard draft/ }).click();
await site.getByRole("dialog", { name: "Discard the draft?" }).waitFor();
await site.getByRole("button", { name: "Discard draft" }).last().click();
await site.getByText(/Draft discarded/).waitFor({ timeout: 20000 });
check("discard restores the live words", (await site.getByLabel("Announcement — English").inputValue()) === DRAFT);
check("discard leaves the website untouched", (await home()).includes(DRAFT) && !(await customer.content()).includes("PROOF second draft"));
await shot(site, "09-website-discarded", true);

/* --------------------------------------------------------------- logo */
await site.goto(base + "/admin/more/settings", { waitUntil: "networkidle" });
check("misleading media-screen copy is gone", !(await site.content()).includes("comes with the media screen"));
check("an upload control exists", await site.getByRole("button", { name: "Choose a logo", exact: true }).isVisible());
await shot(site, "10-settings-logo-empty", true);

await site.locator("#shop-logo-file").setInputFiles(join(here, "fixture-logo.png"));
await site.getByRole("button", { name: "Save logo" }).waitFor();
await site.waitForFunction(() => document.querySelector('img[alt="Logo preview"]')?.src.startsWith("blob:"));
check("the chosen file is previewed before saving", (await site.locator('img[alt="Logo preview"]').getAttribute("src")).startsWith("blob:"));
await shot(site, "11-settings-logo-chosen", true);

// A wrong file type is refused with a plain sentence.
writeFileSync(join(here, "not-a-logo.svg"), "<svg xmlns='http://www.w3.org/2000/svg'></svg>");
await site.locator("#shop-logo-file").setInputFiles(join(here, "not-a-logo.svg"));
check("an SVG is refused", await site.getByText(/PNG or WebP picture/).isVisible());
await shot(site, "12-settings-logo-svg-refused", true);
await site.locator("#shop-logo-file").setInputFiles(join(here, "fixture-logo.png"));
await site.getByRole("button", { name: "Save logo" }).click();
await site.getByText(/Logo saved/).waitFor({ timeout: 30000 });
check("logo saved", true);
await shot(site, "13-settings-logo-saved", true);

await customer.goto(base + "/", { waitUntil: "networkidle" });
check("the storefront header uses the uploaded logo", (await customer.locator('header img[data-shop-logo="custom"]').count()) > 0);
check("the storefront footer uses the uploaded logo", (await customer.locator('footer img[data-shop-logo="custom"]').count()) > 0);
await gate(customer); await shot(customer, "14-storefront-header-logo");
await customer.locator("footer").scrollIntoViewIfNeeded();
await gate(customer); await shot(customer, "15-storefront-footer-logo");

await site.reload({ waitUntil: "networkidle" });
await site.getByRole("button", { name: "Remove logo" }).click();
await site.getByText(/Logo removed/).waitFor({ timeout: 30000 });
await customer.goto(base + "/", { waitUntil: "networkidle" });
check("after removal the built-in logo returns", (await customer.locator('header img[data-shop-logo="custom"]').count()) === 0 && (await customer.getByText("JOJO").first().isVisible()));
await gate(customer); await shot(customer, "16-storefront-builtin-logo-fallback");

/* ------------------------------------------------------------ Manager */
const manager = await signedIn("proof.manager@example.test");
await manager.page.goto(base + "/admin/more/settings", { waitUntil: "networkidle" });
check("a Manager can use the logo control", await manager.page.getByRole("button", { name: "Choose a logo", exact: true }).isVisible());
await shot(manager.page, "17-manager-settings-logo", true);
await manager.page.goto(base + "/admin/more/website", { waitUntil: "networkidle" });
check("a Manager cannot edit or publish the website", (await manager.page.getByRole("button", { name: /Publish/ }).count()) === 0 && await manager.page.getByLabel("Announcement — English").isDisabled());
await shot(manager.page, "18-manager-website-read-only", true);
const refused = await manager.page.goto(base + "/api/website-preview?mode=on", { waitUntil: "networkidle" });
check("a Manager cannot switch the preview on", new URL(manager.page.url()).pathname.startsWith("/admin/sign-in") || !(await manager.page.content()).includes("Preview — not live"));

writeFileSync(join(here, "capture-results.json"), JSON.stringify({ base, results }, null, 2));
await browser.close();
console.log(`\n${results.length} assertions passed`);
