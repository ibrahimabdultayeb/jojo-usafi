// Run after scripts/dev/Use-LocalSupabase.ps1, against a local Next server built with the same environment.
import assert from "node:assert/strict";
import { chromium } from "playwright";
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
  await page.locator('[data-sidebar-ready=true] .admin-staff-details').waitFor();
  assert((await page.locator(".admin-sidebar").getAttribute("lang")).startsWith(lang));
  await page.evaluate(() => document.fonts.ready);
}

const ownerLinks = [
  "/admin", "/admin/orders", "/admin/order-issues", "/admin/products", "/admin/inventory",
  "/admin/customers", "/admin/more/analytics", "/admin/more/delivery-zones",
  "/admin/more/catalogue-sync", "/admin/more/media", "/admin/more/staff",
  "/admin/more/settings", "/admin/more/activity", "/admin/more/website",
];
const staffLinks = ["/admin", "/admin/orders", "/admin/order-issues", "/admin/customers", "/admin/more/activity"];

// Runs in the page, independently of screenshot capture. Sample every animation
// frame, including the first style change and the settled layout on either side.
async function record() {
  const sidebar = document.querySelector(".admin-sidebar");
  const nav = sidebar.querySelector("nav");
  const toggle = sidebar.querySelector(".admin-sidebar-toggle");
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const read = () => {
    const centres = {};
    const measure = (key, el) => {
      if (key !== "logo" && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
        throw Error("Hidden during transition: " + key);
      }
      const { x, y, width, height } = el.getBoundingClientRect();
      centres[key] = [x + width / 2, y + height / 2, width, height];
    };
    const rows = [...nav.querySelectorAll("a,.admin-branch-head")].filter(el => el.offsetHeight);
    const heads = rows.filter(row => row.matches("button"));
    for (const row of rows) {
      const name = row.getAttribute("href") ?? "chevron-" + heads.indexOf(row);
      measure(name, row.querySelector(":scope > svg"));
    }
    measure("logo", sidebar.querySelector(".admin-brand img"));
    measure("toggle", toggle.querySelector("svg"));
    measure("avatar", sidebar.querySelector(".admin-staff .admin-avatar"));
    const current = nav.querySelector('a[aria-current="page"]');
    const bar = nav.querySelector(".admin-glide");
    return {
      highlightOffset: bar ? bar.getBoundingClientRect().top - current.getBoundingClientRect().top : null,
      lines: [...nav.querySelectorAll(".admin-branch-lines")].map(el => Number(getComputedStyle(el).opacity)),
      width: sidebar.getBoundingClientRect().width, centres,
      rows: rows.map(row => row.getBoundingClientRect().height),
      labels: heads.map(row => Number(getComputedStyle(row.querySelector("span")).opacity)),
      badges: [...nav.querySelectorAll(".admin-nav-count")].map(el => [
        Number(getComputedStyle(el).opacity), getComputedStyle(el.parentElement, "::after").width,
      ]),
      scroll: [nav.scrollTop, nav.scrollHeight, nav.clientHeight,
        nav.hasAttribute("data-above"), nav.hasAttribute("data-below")],
    };
  };
  toggle.focus({ preventScroll: true });
  // A viewport resize delivers ResizeObserver after the first frame callback.
  // Require the correct scroll mask before taking the pre-click reference.
  const ready = () => nav.hasAttribute("data-above") === (nav.scrollTop > 1)
    && nav.hasAttribute("data-below") === (nav.scrollHeight - nav.clientHeight - nav.scrollTop > 1);
  await frame();
  for (let i = 0; i < 10 && !ready(); i++) await frame();
  if (!ready()) throw Error("Scroll mask did not match the resized navigation");
  const start = read();
  async function toggleAndSample(expanded) {
    const frames = [];
    toggle.click();
    await Promise.resolve();
    const deadline = performance.now() + 2500;
    let stable = 0;
    while (stable < 2) {
      if (performance.now() > deadline) throw Error("Sidebar failed to settle");
      frames.push(read());
      const done = toggle.getAttribute("aria-expanded") === String(expanded)
        && !sidebar.getAnimations({ subtree: true }).some(a => a.playState === "running");
      stable = done ? stable + 1 : 0;
      await frame();
    }
    return frames;
  }
  const collapse = await toggleAndSample(false);
  const expand = await toggleAndSample(true);
  return { start, collapse, expand };
}

function verify({ start, collapse, expand }, links, reduced, id) {
  const keys = Object.keys(start.centres);
  assert.deepEqual(keys.filter(k => k.startsWith("/")), links, id);
  assert.deepEqual(keys.filter(k => !k.startsWith("/")), ["chevron-0", "chevron-1", "logo", "toggle", "avatar"], id);
  assert(start.rows.every(height => height === 44), id + " incorrect row height");
  const rail = collapse.at(-1);
  const wide = expand.at(-1);
  assert.equal(start.width, 276);
  assert.equal(rail.width, 72);
  assert.equal(wide.width, start.width);
  let maxY = 0;
  const midpoints = [];
  for (const [direction, frames] of Object.entries({ collapse, expand })) {
    const middle = new Set(frames.map(f => f.width).filter(w => w > rail.width && w < start.width));
    midpoints.push(middle.size);
    if (reduced) assert.equal(middle.size, 0, id + " reduced motion");
    else assert(middle.size >= 3, id + " insufficient intermediate frames in " + direction);
    for (const [i, f] of frames.entries()) {
      const where = id + " " + direction + " frame " + i;
      assert.deepEqual(Object.keys(f.centres), keys, where);
      if (f.highlightOffset !== null) assert(Math.abs(f.highlightOffset) <= 0.5, where + " highlight");
      assert.deepEqual(f.rows, start.rows, where);
      assert.deepEqual(f.scroll, start.scroll, where);
      for (const key of keys) {
        const [x, y, w, h] = f.centres[key];
        const [x0, y0, w0, h0] = start.centres[key];
        const x1 = rail.centres[key][0];
        maxY = Math.max(maxY, Math.abs(y - y0));
        assert(w0 > 0 && h0 > 0 && w === w0 && h === h0, where + " size " + key);
        assert(Math.abs(y - y0) <= 0.5, where + " " + key + " Y " + y0 + " -> " + y);
        assert(x >= Math.min(x0, x1) - 0.5 && x <= Math.max(x0, x1) + 0.5, where + " X " + key);
      }
    }
  }
  for (const key of keys) {
    assert.equal(wide.centres[key][0], start.centres[key][0], id + " did not return " + key);
    if (key.startsWith("/") || key.startsWith("chevron")) {
      assert(Math.abs(rail.centres[key][0] - rail.width / 2) <= 0.5, id + " off-centre " + key);
    }
  }
  assert(rail.centres["/admin/orders"][0] < start.centres["/admin/orders"][0]);
  assert.deepEqual(start.labels, [1, 1]);
  assert.deepEqual(rail.labels, [0, 0]);
  assert.deepEqual(rail.lines, [0, 0]);
  assert.deepEqual(wide.lines, [1, 1]);
  assert.equal(rail.highlightOffset, 0);
  assert.deepEqual(wide.labels, start.labels);
  assert.equal(rail.badges.length, start.badges.length);
  assert(rail.badges.every(([opacity, dot]) => opacity === 0 && dot === "8px"));
  assert.deepEqual(wide.badges, start.badges);
  console.log(id, "frames", collapse.length, expand.length, "intermediate", ...midpoints,
    "badges", rail.badges.length, "maxY", maxY);
}

// Evidence only: seek the actual CSS transitions on a separate pass. Never
// pause or slow the live requestAnimationFrame assertions above.
async function capture(page) {
  const { default: sharp } = await import("sharp");
  const { fileURLToPath } = await import("node:url");
  const sidebar = page.locator(".admin-sidebar");
  await page.mouse.move(1000, 400);
  for (const direction of ["collapse", "expand"]) {
    const shots = [];
    const take = async label => {
      const { width, height } = await sidebar.boundingBox();
      const clip = { x: 0, y: 0, width: Math.round(width), height };
      const input = await page.screenshot({ clip });
      shots.push({ input, width: clip.width, label });
    };
    await take("Start");
    const motion = await sidebar.evaluateHandle(async el => {
      el.querySelector(".admin-sidebar-toggle").click();
      await Promise.resolve();
      const animations = el.getAnimations({ subtree: true });
      animations.forEach(a => { a.pause(); a.currentTime = 0; });
      return animations;
    });
    const duration = await motion.evaluate(list => list.find(a => a.transitionProperty === "width").effect.getTiming().duration);
    for (const position of [0.2, 0.4, 0.5, 0.6, 0.8]) {
      const ms = Math.round(duration * position);
      await motion.evaluate((list, time) => list.forEach(a => { a.currentTime = time; }), ms);
      await take(ms + " ms");
    }
    await motion.evaluate(list => list.forEach(a => a.finish()));
    await motion.dispose();
    await page.waitForFunction(() => !document.querySelector(".admin-sidebar").getAnimations({ subtree: true }).length);
    await take("End");
    let x = 18;
    const layers = [];
    for (const { input, width, label } of shots) {
      layers.push({ input, top: 62, left: x });
      const header = '<svg xmlns="http://www.w3.org/2000/svg" width="92" height="52">' +
        '<text x="0" y="21" font-family="Arial" font-size="13" fill="#405773">' + label + '</text>' +
        '<text x="0" y="44" font-family="Arial" font-size="16" font-weight="bold" fill="#12336B">' + width + ' px</text></svg>';
      layers.push({ input: Buffer.from(header), left: x, top: 4 });
      x += Math.max(width, 92) + 14;
    }
    const file = fileURLToPath(new URL(direction + ".png", import.meta.url));
    await sharp({ create: { width: x, height: 1160, channels: 3, background: "#F3F6FA" } })
      .composite(layers).png().toFile(file);
  }
}

async function testControls(page, links) {
  const toggle = page.locator(".admin-sidebar-toggle");
  const nav = page.locator(".admin-sidebar-nav");
  const heads = nav.locator(".admin-branch-head");
  await toggle.press("Enter");
  await page.waitForFunction(() => document.querySelector(".admin-sidebar").offsetWidth === 72);
  await page.keyboard.press("Tab");
  assert(await nav.locator("a").first().evaluate(el => el === document.activeElement));
  await page.keyboard.press("Tab");
  assert(await heads.first().evaluate(el => el === document.activeElement));
  for (const head of await heads.all()) {
    await head.press("Space");
    assert.equal(await head.getAttribute("aria-expanded"), "false");
    await head.press("Enter");
    assert.equal(await head.getAttribute("aria-expanded"), "true");
  }
  for (const link of await nav.locator("a").all()) assert(await link.getAttribute("data-sidebar-tip"));
  await page.locator(".admin-staff > .admin-avatar").press("Enter");
  await page.locator(".admin-account:popover-open").waitFor();
  await page.keyboard.press("Escape");
  await toggle.press("Space");
  await page.waitForFunction(() => document.querySelector(".admin-sidebar").offsetWidth === 276);

  for (const width of [390, 430, 768, 819]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await page.locator(".admin-sidebar").isHidden());
    assert(await page.locator(".admin-bottom-nav").isVisible());
    await page.locator(".admin-mobile-menu").press("Enter");
    const sheet = page.locator(".admin-sheet-navigation");
    await sheet.waitFor();
    assert.deepEqual(await sheet.locator("a").evaluateAll(rows => rows.map(el => el.getAttribute("href"))), links);
    assert.equal(await sheet.locator(".admin-branch-head").count(), 2);
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
  }
  console.log("Keyboard, groups, account and phone navigation passed");
}

async function testScroll(page, links, id) {
  await page.setViewportSize({ width: 1024, height: 620 });
  const nav = page.locator(".admin-sidebar-nav");
  await page.locator(".admin-sidebar-nav[data-below]:not([data-above])").waitFor();
  for (const position of [0.5, 1]) {
    await nav.evaluate((el, pos) => { el.scrollTop = (el.scrollHeight - el.clientHeight) * pos; }, position);
    await page.locator(position === 1 ? ".admin-sidebar-nav[data-above]:not([data-below])"
      : ".admin-sidebar-nav[data-above][data-below]").waitFor();
    const mask = await nav.evaluate(el => {
      const css = getComputedStyle(el);
      return [css.maskImage !== "none", css.getPropertyValue("--top-edge"), css.getPropertyValue("--bottom-edge")];
    });
    assert.deepEqual(mask, [true, "24px", position === 1 ? "0px" : "24px"]);
    const trace = await page.evaluate(record);
    verify(trace, links, false, id + " scroll=" + position);
    if (position === 1) {
      const bottom = trace.start.centres["/admin/more/website"][1] + 22;
      assert(bottom <= (await nav.boundingBox()).y + trace.start.scroll[2]);
    }
  }
  await nav.evaluate(el => { el.scrollTop = 0; });
}

const browser = await chromium.launch();
try {
  for (const role of ["owner", "order_staff"]) {
    const context = await signIn(browser, role);
    const links = role === "owner" ? ownerLinks : staffLinks;
    const page = await context.newPage();
    for (const lang of ["en", "sw"]) {
      await page.setViewportSize({ width: 2560, height: 1080 });
      await load(page, lang);
      const id = role + " " + lang;
      if (role === "owner" && lang === "en" && process.argv.includes("--capture")) await capture(page);
      for (const reduced of [false, true]) {
        await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
        for (const width of (reduced ? [1024, 1440, 2560] : [820, 1024, 1440, 1920, 2560, 3440])) {
          await page.setViewportSize({ width, height: width < 1200 ? 768 : 1080 });
          const trace = await page.evaluate(record);
          verify(trace, links, reduced, id + " " + width + (reduced ? " reduced" : ""));
          if (width === 2560 && !reduced && lang === "en") console.log(role, JSON.stringify(trace.start.centres));
        }
      }
      await page.emulateMedia({ reducedMotion: "no-preference" });
      // Exercise the highlighted last link as well as Overview.
      await load(page, lang, links.at(-1));
      if (role === "owner") await testScroll(page, links, id);
      else verify(await page.evaluate(record), links, false, id + " activity");
      await testControls(page, links);
    }
    await context.close();
  }
  console.log("PASS sidebar motion");
} finally {
  await browser.close();
}
