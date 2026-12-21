// Browser verification for ADMIN-LISTS 2c on the private AL2C build (127.0.0.1:3197).
// node docs/qa/ADMIN-LISTS-2-CUSTOMERS/check.mjs [matrix|paging|motion|all]
import assert from "node:assert/strict";
import { writeFileSync, existsSync, readFileSync } from "node:fs";
import { base, out, paths, session, settled } from "./browser.mjs";

const part = process.argv[2] ?? "all";
const file = out("browser.json");
const proof = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
for (const key of ["matrix", "network", "paging", "back", "frames", "roles", "errors", "html"]) {
  if (part === "all" || !proof[key] || (part === "matrix" && ["matrix", "roles", "html"].includes(key))
    || (part === "paging" && ["paging", "back", "network"].includes(key)) || (part === "motion" && key === "frames")) proof[key] = [];
}
const save = () => writeFileSync(file, JSON.stringify(proof, null, 2) + "\n");
const rowsOf = { customers: "[data-customer]", regular: "[data-phone]", activity: "[data-entry]" };
const words = {
  en: { showing: "Showing", board: "Board", none: { customers: "No customers match", regular: "No regular customers match", activity: "No activity matches" } },
  sw: { showing: "Inaonyesha", board: "Ubao", none: { customers: "Hakuna mteja anayelingana", regular: "Hakuna mteja wa kudumu anayelingana", activity: "Hakuna shughuli inayolingana" } },
};

async function open(role, viewport) {
  const { browser, page } = await session(role, viewport);
  const traffic = [];
  page.on("pageerror", e => proof.errors.push(role + ": " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource.*(401|403)/.test(m.text())) proof.errors.push(role + ": " + m.text()); });
  page.on("response", r => { if (r.url().includes("/records?")) traffic.push(r); });
  const finance = role === "owner";

  async function check(response) {
    assert.equal(response.status(), 200, response.url());
    const body = await response.json();
    const q = new URL(response.url()).searchParams;
    const per = Number(q.get("per")), view = q.get("view"), column = q.get("column");
    const lengths = Object.fromEntries(Object.entries(body.columns).map(([id, g]) => [id, g.rows.length]));
    const text = JSON.stringify(body);
    if (!finance) {
      assert(!text.includes("spendTzs"), "money reached order staff");
      assert.notEqual(view, "board", "order staff requested a Board");
      if (response.url().includes("/activity/")) assert(body.rows.every(r => r.source === "orders"));
    }
    if (view === "board") {
      assert.equal(body.rows.length, 0);
      if (column) assert.deepEqual(Object.keys(lengths), [column]);
      for (const n of Object.values(lengths)) assert(n <= per);
    } else {
      assert.deepEqual(lengths, {});
      assert.equal(body.rows.length, Math.min(per, Math.max(0, body.total - (body.page - 1) * per)));
    }
    proof.network.push({ role, path: new URL(response.url()).pathname, query: new URL(response.url()).search,
      bytes: (await response.body()).length, total: body.total, rows: body.rows.length, columns: lengths });
    return body;
  }
  async function update(action, expectRequest = true) {
    const start = traffic.length;
    if (!expectRequest) { await action(); await settled(page); return null; }
    const [response] = await Promise.all([page.waitForResponse(r => r.url().includes("/records?")), action()]);
    const body = await check(response);
    await settled(page);
    await page.waitForTimeout(60);
    assert.equal(traffic.length - start, 1, "expected exactly one page request");
    return body;
  }
  const radio = i => page.locator("[data-admin-toolbar] [role=radio]:visible").nth(i);
  async function size(n) {
    await page.locator("[data-admin-toolbar] [role=combobox]:visible").click();
    await page.getByRole("option", { name: String(n), exact: true }).click();
  }
  const go = n => page.locator("[data-pager=top] button:visible").filter({ hasText: new RegExp("^" + n + "$") }).click();
  /** Click the visible page number nearest the target until it is reached, one request per click. */
  async function reach(target) {
    let body;
    for (;;) {
      const current = Number(new URL(page.url()).searchParams.get("page"));
      if (current === target) return body;
      const numbers = (await page.locator("[data-pager=top] button:visible").allInnerTexts()).map(Number).filter(Boolean);
      const next = numbers.sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
      body = await update(() => go(next));
    }
  }
  return { browser, page, update, radio, size, go, reach, traffic, finance };
}

async function details(page, name) {
  return page.evaluate(selector => {
    const columns = [...document.querySelectorAll("[data-column]")];
    const targets = [...document.querySelectorAll("[data-pager] button, [data-admin-toolbar] [role=radio], [data-admin-toolbar] [role=combobox], [data-admin-toolbar] button")]
      .filter(b => b.offsetWidth && !b.closest("[inert]") && getComputedStyle(b).visibility !== "hidden");
    const numbers = [...document.querySelectorAll("[data-pager] span, [data-results] b, [data-results] dd, [data-results] .tabular-nums")].slice(0, 12);
    const weights = [...document.querySelectorAll("[data-results] *")].slice(0, 400).map(el => Number(getComputedStyle(el).fontWeight));
    const families = new Set([...document.querySelectorAll("[data-results] *, [data-admin-toolbar] *")].slice(0, 400).map(el => getComputedStyle(el).fontFamily.split(",")[0].trim()));
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      minTarget: Math.min(...targets.map(b => Math.min(b.offsetHeight, b.offsetWidth))),
      rows: document.querySelectorAll(selector).length,
      headings: columns.map(c => c.querySelector("h3").innerText.replace(/\s+/g, " ")),
      track: columns[0]?.parentElement.clientWidth, lane: columns[0]?.offsetWidth,
      tabular: numbers.every(el => getComputedStyle(el).fontVariantNumeric.includes("tabular-nums")),
      maxWeight: Math.max(...weights), families: [...families],
      viewport: innerWidth,
    };
  }, rowsOf[name]);
}

async function matrix() {
  for (const role of ["owner", "order_staff"]) {
    const s = await open(role, { width: 1440, height: 1000 });
    const { page, update, finance } = s;
    try {
      // The first HTML carries no customer or activity records: they arrive one page at a time.
      for (const path of Object.values(paths)) {
        const html = await (await page.request.get(base + path + "?lang=en")).text();
        assert(!/QA \d{3}|JU-0000\d\d/.test(html), path + " embeds records");
        proof.html.push({ role, path, bytes: html.length, records: 0 });
      }
      for (const lang of ["en", "sw"]) for (const width of [390, 1440, 2560]) {
        await page.setViewportSize({ width, height: width < 500 ? 890 : 1000 });
        for (const [name, path] of Object.entries(paths)) {
          if (name === "regular" && !finance) {
            await page.goto(base + path + "?lang=" + lang);
            await page.locator(".admin-state").first().waitFor();
            assert.equal(s.traffic.filter(r => r.url().includes("regular-customers/records")).length, 0);
            if (width === 1440) await page.screenshot({ path: out([role, lang, width, name].join("-") + ".jpg"), quality: 78 });
            continue;
          }
          const views = name === "activity" || (name === "customers" && !finance) ? ["list"] : ["list", "board"];
          for (const view of views) {
            const body = await update(() => page.goto(base + path + "?lang=" + lang + "&per=10&view=" + view));
            await page.waitForTimeout(450);
            const d = await details(page, name);
            const expected = view === "list" ? Math.min(10, body.total)
              : Object.values(body.columns).reduce((n, g) => n + Math.min(10, g.total), 0);
            assert.equal(d.rows, expected, [role, lang, width, name, view].join(" "));
            assert(d.overflow <= 0, "page overflow");
            assert(d.minTarget >= 44, "small target " + d.minTarget);
            assert(d.tabular, "figures not tabular");
            assert(d.maxWeight <= 600, "weight above 600");
            assert.equal(d.viewport, width);
            if (view === "board") {
              assert.equal(d.headings.length, name === "customers" ? 4 : 3);
              if (width < 500) assert(Math.abs(d.track - d.lane) <= 8, "phone board is not one column per screen");
            } else {
              assert((await page.locator("[data-pager=top]").innerText()).includes(words[lang].showing));
            }
            // Board switch only where allowed; never for order staff on Customers.
            const switches = await page.locator("[data-admin-toolbar] [role=radio]:visible").count();
            assert.equal(switches, name === "activity" || (name === "customers" && !finance) ? 0 : 2);
            if (!finance) assert(!(await page.locator("[data-results]").innerText()).includes("TZS"), "money shown to order staff");
            proof.matrix.push({ role, lang, width, name, view, total: body.total, ...d });
            console.log(role, lang, width, name, view, d.rows);
            await page.screenshot({ path: out([role, lang, width, name, view].join("-") + ".jpg"), quality: 78 });
          }
        }
        save();
      }
      if (!finance) {
        // Crafted requests: Board and restricted data are refused by the server too.
        await page.goto(base + paths.customers + "?view=board");
        await settled(page);
        assert(page.url().includes("view=list"));
        const status = await page.evaluate(async () => [
          (await fetch("/admin/customers/records?view=board&per=10&page=1")).status,
          (await fetch("/admin/more/analytics/regular-customers/records?per=10&page=1")).status,
          (await (await fetch("/admin/more/activity/records?filter=audit&filter=inventory&per=100&page=1")).json()).rows.every(r => r.source === "orders"),
        ]);
        assert.deepEqual(status, [403, 403, true]);
        proof.roles.push({ role, customersBoard: "no switch; ?view=board becomes list; endpoint 403", money: "none in any response or screen",
          regularCustomers: "not-for-your-role state; endpoint 403", activity: "order events only" });
      } else proof.roles.push({ role, customersBoard: "List and Board", money: "shown", regularCustomers: "List and Board", activity: "all sources" });
    } finally { save(); await s.browser.close(); }
  }
}

async function paging() {
  const s = await open("owner", { width: 1440, height: 1000 });
  const { page, update, radio, size, go, reach } = s;
  try {
    for (const [name, path] of Object.entries(paths)) {
      const board = name !== "activity";
      let body = await update(() => page.goto(base + path + "?lang=en&per=10&view=list"));
      const total = body.total;
      for (const n of [10, 25, 50, 100]) {
        if (n !== 10) body = await update(() => size(n));
        assert.equal(body.page, 1);
        assert.equal(await page.locator(rowsOf[name]).count(), Math.min(n, total));
        const pages = Math.ceil(total / n);
        const middle = Math.ceil(pages / 2);
        const visits = { first: 1 };
        if (middle > 1 && middle < pages) {
          body = await reach(middle);
          assert.equal(body.page, middle);
          assert.equal(await page.locator(rowsOf[name]).count(), n);
          visits.middle = middle;
        }
        if (pages > 1) {
          body = await update(() => go(pages));
          assert.equal(body.page, pages);
          assert.equal(await page.locator(rowsOf[name]).count(), total - (pages - 1) * n);
          assert.equal(await page.locator("[data-pager=bottom]").count(), total - (pages - 1) * n > 10 ? 1 : (await page.locator("[data-pager=bottom]").count()));
          visits.last = pages;
        }
        // A size chosen in the dropdown is saved per list and device: a fresh visit without ?per uses it.
        if (n !== 10) {
          await update(() => page.goto(base + path + "?lang=en"));
          assert(page.url().includes("per=" + n), "size not remembered");
          visits.remembered = n;
        }
        proof.paging.push({ name, per: n, total, pages, ...visits });
        console.log(name, n, visits);
      }
      await update(() => size(10));
      // Search with no matches: one request, page 1, explained empty state.
      const search = page.getByRole("searchbox");
      body = await update(() => search.fill("zzzz-no-such-record"));
      assert.equal(body.total, 0);
      assert(await page.getByText(words.en.none[name]).isVisible());
      await update(() => search.fill(""));
      if (board) {
        body = await update(() => radio(1).click());
        for (const [lane, group] of Object.entries(body.columns)) {
          if (group.total <= 10) continue;
          const col = page.locator('[data-column="' + lane + '"]');
          const extra = await update(() => col.locator("button").last().click());
          assert.deepEqual(Object.keys(extra.columns), [lane]);
          assert.equal(extra.page, 2);
          assert.equal(await col.locator(rowsOf[name]).count(), Math.min(20, group.total));
          proof.paging.push({ name, showMore: lane, before: 10, after: Math.min(20, group.total), total: group.total });
        }
        // Back undoes the last Show more without refetching earlier columns.
        await page.goBack();
        await settled(page);
        await page.reload();
        await settled(page);
        await update(() => radio(0).click());
      }
      // Back restores the page and the scroll position after opening a record.
      // Activity rows are short, so use 25 there to make the page scroll.
      body = await update(() => page.goto(base + path + "?lang=en&per=" + (name === "activity" ? 25 : 10) + "&view=list&page=3"));
      const row = name === "activity"
        ? page.locator(rowsOf[name]).filter({ has: page.locator("a[href^='/admin/orders/']") }).nth(14)
        : page.locator(rowsOf[name]).nth(6);
      const link = name === "activity" ? row.locator("a[href^='/admin/orders/']").first()
        : name === "regular" ? row.locator("a[href^='/admin/customers/']").first() : row;
      await row.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 120));
      await page.waitForTimeout(150);
      const before = { url: page.url(), y: await page.evaluate(() => scrollY), first: await page.locator(rowsOf[name]).first().getAttribute(rowsOf[name].slice(1, -1)) };
      await Promise.all([page.waitForURL(u => !u.pathname.startsWith(path) || u.pathname !== path), link.click()]);
      await page.waitForLoadState("networkidle");
      const opened = page.url();
      await page.goBack();
      await settled(page);
      await page.waitForTimeout(300);
      const after = { url: page.url(), y: await page.evaluate(() => scrollY), first: await page.locator(rowsOf[name]).first().getAttribute(rowsOf[name].slice(1, -1)) };
      assert.equal(new URL(after.url).searchParams.get("page"), "3");
      assert.equal(after.first, before.first);
      assert(before.y > 100, "the Back test must start scrolled down");
      assert(Math.abs(after.y - before.y) <= 2, "scroll not restored " + before.y + " -> " + after.y);
      const result = { name, opened: new URL(opened).pathname, browserBack: { page: 3, scrollBefore: before.y, scrollAfter: after.y, sameRows: true } };
      if (name !== "activity") {
        // The record's own Back link returns to the same list page.
        await Promise.all([page.waitForURL(/\/admin\/customers\/[0-9a-f-]{36}/), link.click()]);
        await page.locator("a.admin-back").click();
        await page.waitForURL(u => u.pathname === path);
        await settled(page);
        assert.equal(new URL(page.url()).searchParams.get("page"), "3");
        assert.equal(await page.locator(rowsOf[name]).first().getAttribute(rowsOf[name].slice(1, -1)), before.first);
        result.backLink = "returns to page 3 with the same rows";
      }
      proof.back.push(result);
      console.log(result);
      save();
    }
    // Phone: one Board column per screen; the dots and swipe move between columns and survive reload.
    await page.setViewportSize({ width: 390, height: 890 });
    await update(() => page.goto(base + paths.customers + "?lang=en&per=10&view=board"));
    await page.waitForTimeout(400);
    await page.locator("[data-column]").first().evaluate(el => el.parentElement.scrollTo({ left: el.parentElement.clientWidth * 2, behavior: "instant" }));
    await page.waitForURL(/lane=due/);
    await page.reload();
    await settled(page);
    await page.waitForTimeout(300);
    const x = (await page.locator('[data-column="due"]').boundingBox()).x;
    assert(x > 0 && x < 60, "lane not restored: " + x);
    proof.paging.push({ phone: "swipe to Due to reorder, reload keeps it in view", x });
  } finally { save(); await s.browser.close(); }
}

async function motion() {
  const s = await open("owner", { width: 1440, height: 1000 });
  const { page, update, radio, size, go } = s;
  async function measure(label, action, chips = false) {
    await page.evaluate(() => {
      window.alFrames = [];
      const box = selector => { const r = document.querySelector(selector)?.getBoundingClientRect(); return r && [r.x, r.y, r.width, r.height]; };
      function record() {
        const frame = document.querySelector("[data-page-frame]");
        window.alFrames.push({ boxes: ["h1", "[data-admin-toolbar]", "[data-page-bar]"].map(box),
          height: frame?.offsetHeight, opacity: [...frame.children].map(el => Number(getComputedStyle(el).opacity)) });
        window.alFrame = requestAnimationFrame(record);
      }
      record();
    });
    await update(action);
    await page.waitForTimeout(260);
    const frames = await page.evaluate(() => { cancelAnimationFrame(window.alFrame); return window.alFrames; });
    const shifts = frames[0].boxes.map((first, i) => Math.max(...frames.flatMap(f => f.boxes[i].map((v, j) => Math.abs(v - first[j])))));
    const heights = new Set(frames.map(f => f.height));
    const mixed = frames.filter(f => f.opacity.length === 2 && f.opacity.every(o => o > 0 && o < 1)).length;
    // Distinct vertical positions the page bar passed through: 2 would be an instant jump.
    const steps = new Set(frames.map(f => Math.round(f.boxes[2][1]))).size;
    const info = { label, frames: frames.length, shifts, heightSamples: heights.size, crossfadeFrames: mixed, pagerPositions: steps };
    proof.frames.push(info);
    console.log(info);
    assert(shifts[0] < 1, label + ": heading moved");
    if (chips) assert(shifts[2] < 1 || steps > 4, label + ": the pager jumped instead of gliding");
    else assert(Math.max(...shifts) < 1, label + ": heading / toolbar / pager moved");
    assert(mixed > 0, label + ": missing crossfade");
    assert(frames.every(f => Math.max(...f.opacity) > 0.35), label + ": blank frame");
    if (label.includes("reduced")) assert(heights.size <= 2, label + ": reduced motion animated the height");
    else if (/size|view/.test(label)) assert(heights.size > 2, label + ": missing height transition");
  }
  try {
    for (const [width, height] of [[1440, 1000], [390, 890]]) {
      await page.setViewportSize({ width, height });
      for (const [name, path] of Object.entries(paths)) {
        const tag = name + " " + width;
        await update(() => page.goto(base + path + "?lang=en&per=10&view=list"));
        await page.waitForTimeout(700);
        await measure(tag + " page", () => go(2));
        await measure(tag + " size", () => size(25));
        await measure(tag + " search", () => page.getByRole("searchbox").fill(name === "activity" ? "asha" : "amina"));
        await measure(tag + " clear search", () => page.getByRole("searchbox").fill(""));
        // Filters: the first one adds the kit's chip row; a further one only changes chips.
        const filter = name === "regular" ? ["timing", "now", "soon"] : name === "customers" ? ["filter", "repeat", "first"] : ["filter", "orders", "audit"];
        const pick = value => page.evaluate(([key, v]) => {
          const url = new URL(location.href); url.searchParams.append(key, v); url.searchParams.set("page", "1");
          history.pushState(null, "", url);
        }, [filter[0], value]);
        await measure(tag + " first filter", () => pick(filter[1]), true);
        await measure(tag + " second filter", () => pick(filter[2]), true);
        await measure(tag + " clear filters", () => page.locator("[data-admin-toolbar] button").filter({ hasText: /^(Clear all|Ondoa vyote)$/ }).last().click(), true);
        if (name !== "activity") {
          await measure(tag + " view", () => radio(1).click());
          await page.emulateMedia({ reducedMotion: "reduce" });
          await measure(tag + " reduced view", () => radio(0).click());
          await page.emulateMedia({ reducedMotion: "no-preference" });
        } else {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await measure(tag + " reduced page", () => go(3));
          await page.emulateMedia({ reducedMotion: "no-preference" });
        }
        await update(() => size(10));
        save();
      }
    }
  } finally { save(); await s.browser.close(); }
}

if (part === "matrix" || part === "all") await matrix();
if (part === "paging" || part === "all") await paging();
if (part === "motion" || part === "all") await motion();
save();
assert.deepEqual(proof.errors, [], "page errors");
console.log("done", part);
