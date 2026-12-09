// UX-01b: independent measurements of Frontend's UI-01 isolated fixture against
// docs/qa/UX-01/acceptance-spec.md. Read-only: opens the fixture page by file URL,
// types into its search box, presses Enter on Clear/Retry. No server, no database.
// Usage (repo root): node docs/qa/UX-01/review-ui-01.mjs
//   UX01B_RENDER=<path to docs/qa/UI-01/render/index.html>  (default: freshly built current checkout)
//   UX01B_WIDTHS=390,1440                                    (optional subset)
// UX-01d opt-in settings (defaults reproduce the UX-01b run unchanged):
//   UX01B_OUT=<folder>            write there instead of ui-01-review/
//   UX01B_RESULT=<file name>      result JSON name (default measurements.json)
//   UX01B_EXTRA_STATES=signed-out extra fixture states (UI-06 fixture supports "signed-out")
//   UX01B_SHOTS=a,b,...           replace the cited screenshot list; "<name>-afterclear" shoots after the card Clear
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.argv.includes("--help")) {
  console.log("node docs/qa/UX-01/review-ui-01.mjs  [env: UX01B_RENDER, UX01B_WIDTHS, UX01B_OUT, UX01B_RESULT, UX01B_EXTRA_STATES, UX01B_SHOTS]");
  process.exit(0);
}
if (!process.env.UX01B_RENDER) await import("../UI-01/build-fixture.mjs");
const RENDER = process.env.UX01B_RENDER ?? resolve("docs/qa/UI-01/render/index.html");
const OUT = process.env.UX01B_OUT ? resolve(process.env.UX01B_OUT) : join(dirname(fileURLToPath(import.meta.url)), "ui-01-review");
mkdirSync(OUT, { recursive: true });
const ONLY = (process.env.UX01B_WIDTHS ?? "").split(",").filter(Boolean).map(Number);
const VIEWPORTS = [[390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [3440, 1440]]
  .filter(([w]) => !ONLY.length || ONLY.includes(w));
const STATES = ["forbidden", "empty", "filtered", "error", "loading", "slow", ...(process.env.UX01B_EXTRA_STATES ?? "").split(",").filter(Boolean)];
// Only the screenshots cited in review-ui-01.md are written (UX-01c); every case is still measured.
const CITED = new Set(process.env.UX01B_SHOTS ? process.env.UX01B_SHOTS.split(",").filter(Boolean) : [
  "inventory-en-forbidden-1440", "inventory-sw-forbidden-390", "inventory-en-forbidden-3440-collapsed",
  "inventory-en-empty-1440", "media-sw-empty-390", "inventory-sw-empty-3440",
  "inventory-sw-filtered-1440-collapsed", "inventory-en-filtered-390", "inventory-en-filtered-3440",
  "inventory-sw-error-3440", "inventory-en-error-390", "inventory-en-error-1440-collapsed",
  "inventory-en-loading-1440", "inventory-sw-loading-390", "inventory-en-loading-3440-collapsed",
  "inventory-en-slow-1440-collapsed", "inventory-sw-slow-390", "inventory-en-slow-3440",
]);
const shotName = (w, mode, locale, state, collapsed) => `${mode}-${locale}-${state}-${w}${collapsed ? "-collapsed" : ""}`;

function measure() {
  const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
  const shown = (el) => el && getComputedStyle(el).display !== "none";
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return c.slice(0, 3); } return [255, 255, 255]; };
  const contrast = (el) => { const a = lum(rgb(getComputedStyle(el).color)), b = lum(bgOf(el)); return +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)); };
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const side = document.querySelector(".admin-sidebar"), head = document.querySelector(".admin-desktop-header");
  const sideOn = shown(side), headOn = shown(head);
  // Available workspace. Below 820 the real shell has a 68px bottom nav (admin.css:315);
  // the fixture has no mobile chrome, so the 66px top bar is not present here.
  const ws = { left: sideOn ? R(side).right : 0, right: vw, top: headOn ? R(head).bottom : 0, bottom: vw < 820 ? vh - 68 : vh };
  ws.cx = (ws.left + ws.right) / 2; ws.cy = (ws.top + ws.bottom) / 2;
  const out = { vw, vh, innerWidth, gutter: innerWidth - vw, scrollbarGutter: getComputedStyle(document.documentElement).scrollbarGutter,
    overflowX: document.documentElement.scrollWidth > vw, docHeight: document.documentElement.scrollHeight,
    sidebarWidth: sideOn ? R(side).w : 0, workspace: ws,
    mainColumn: R(document.querySelector(".admin-main-column")), content: R(document.querySelector(".admin-content")), routeContentX: R(document.querySelector(".admin-route-content"))?.x ?? null,
    h1: (() => { const h = document.querySelector(".admin-page-header h1"); return h ? { x: R(h).x, text: h.textContent } : null; })() };
  const loader = document.querySelector(".admin-loading-center");
  if (loader) {
    const sec = document.querySelector(".admin-loading-state"), lat = loader.firstElementChild;
    const lb = R(loader), lt = R(lat);
    const cs = getComputedStyle(sec);
    out.loader = { box: lb, lattice: lt,
      dxWorkspace: +((lb.x + lb.w / 2) - ws.cx).toFixed(1), dyWorkspace: +((lb.y + lb.h / 2) - ws.cy).toFixed(1),
      latticeDxWorkspace: +((lt.x + lt.w / 2) - ws.cx).toFixed(1), latticeDyWorkspace: +((lt.y + lt.h / 2) - ws.cy).toFixed(1),
      section: R(sec), sectionHasCard: sec.classList.contains("admin-card") || parseFloat(cs.borderTopWidth) > 0 || rgb(cs.backgroundColor)[3] !== 0 && cs.backgroundColor !== "rgba(0, 0, 0, 0)",
      label: loader.textContent.trim(), labelContrast: contrast(loader.querySelector("span")) };
    const slow = document.querySelector(".admin-loading-slow");
    if (slow) { const btn = slow.querySelector("button"); out.slow = { box: R(slow), text: slow.querySelector("p")?.textContent, button: R(btn), buttonText: btn?.textContent, buttonBg: getComputedStyle(btn).backgroundColor, insideViewport: R(slow).bottom <= vh, overlapsLoader: R(slow).y < lb.bottom }; }
  }
  const st = document.querySelector(".admin-state");
  if (st) {
    const content = st.querySelector(".admin-state-content"), icon = st.querySelector(".admin-state-icon"), h = st.querySelector("h1,h2"), p = st.querySelector("p");
    const sb = R(st), cb = R(content), prev = st.previousElementSibling, pr = R(prev);
    const css = getComputedStyle(st);
    const texts = [...st.querySelectorAll("h1,h2,p,a,button")].map((el) => ({ tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 80),
      clipped: el.scrollWidth > el.clientWidth + 1 || R(el).right > vw || R(el).x < 0, ellipsis: getComputedStyle(el).textOverflow === "ellipsis" }));
    const actions = [...st.querySelectorAll(".admin-state-actions a, .admin-state-actions button")].map((el) => { const c = getComputedStyle(el), b = R(el);
      return { text: el.textContent.trim(), tag: el.tagName.toLowerCase(), href: el.getAttribute("href"), box: b, bg: c.backgroundColor, color: c.color, contrast: contrast(el), bgLuminance: +lum(bgOf(el)).toFixed(3), classes: el.className.toString().slice(0, 140) }; });
    out.panel = { tone: st.dataset.tone, isCard: st.classList.contains("admin-card"), bg: css.backgroundColor, border: css.borderTopWidth + " " + css.borderTopColor,
      box: sb, contentBox: cb, contentDxState: +((cb.x + cb.w / 2) - (sb.x + sb.w / 2)).toFixed(1),
      contentDxWorkspace: +((cb.x + cb.w / 2) - ws.cx).toFixed(1), contentDyWorkspace: +((cb.y + cb.h / 2) - ws.cy).toFixed(1),
      previous: prev ? { cls: prev.className.toString().slice(0, 60), bottom: pr.bottom } : null,
      gapAbove: prev ? +(sb.y - pr.bottom).toFixed(1) : null, gapBelowToViewport: +(vh - sb.bottom).toFixed(1),
      iconDxHeading: +((R(icon).x + R(icon).w / 2) - (R(h).x + R(h).w / 2)).toFixed(1),
      heading: { tag: h.tagName.toLowerCase(), text: h.textContent, size: getComputedStyle(h).fontSize, contrast: contrast(h) },
      body: { text: p.textContent, size: getComputedStyle(p).fontSize, contrast: contrast(p), role: p.getAttribute("role") },
      texts, actions, actionsRowTopsEqual: new Set(actions.map((a) => Math.round(a.box.y))).size <= 1, actionHeights: actions.map((a) => a.box.h),
      iconPaths: [...icon.querySelectorAll("path")].map((pth) => pth.getAttribute("d")) };
  }
  return out;
}

const results = { render: RENDER, capturedAt: new Date().toISOString(), cases: [] };
const browser = await chromium.launch();
try {
  for (const [w, h] of VIEWPORTS) for (const mode of ["inventory", "media"]) for (const locale of ["en", "sw"]) for (const collapsed of [false, true]) {
    if (collapsed && w < 820) continue; // no sidebar below 820 (admin.css:306)
    for (const state of STATES) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
      page.setDefaultTimeout(8000);
      await page.clock.install();
      const q = new URLSearchParams({ mode, locale, state: state === "slow" ? "loading" : state, ...(collapsed ? { collapsed: "true" } : {}) });
      await page.goto(pathToFileURL(RENDER).href + "?" + q);
      await page.locator(".admin-route-content").waitFor();
      if (state === "filtered") await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
      if (state === "slow") await page.clock.fastForward(12001);
      await page.locator(["loading", "slow"].includes(state) ? ".admin-loading-center" : ".admin-state").waitFor();
      if (state === "slow") await page.locator(".admin-loading-slow").waitFor();
      const m = await page.evaluate(measure);
      const c = { width: w, height: h, mode, locale, collapsed, state, ...m };
      if (CITED.has(shotName(w, mode, locale, state, collapsed))) {
        c.screenshot = `${shotName(w, mode, locale, state, collapsed)}.jpg`;
        await page.screenshot({ path: join(OUT, c.screenshot), type: "jpeg", quality: 72 });
      }
      if (state === "filtered") {
        await page.locator(".admin-state button").focus();
        await page.keyboard.press("Enter");
        await page.locator(".inventory-card").first().waitFor();
        const focusInfo = () => page.evaluate(() => { const a = document.activeElement; return { tag: a?.tagName.toLowerCase(), label: a?.getAttribute("aria-label") ?? a?.textContent?.trim().slice(0, 40), isBody: a === document.body, isSearch: !!a?.matches?.('.admin-order-search input[type="search"]'), cards: document.querySelectorAll(".inventory-card").length }; });
        c.afterClear = await focusInfo();
        if (CITED.has(`${shotName(w, mode, locale, state, collapsed)}-afterclear`)) {
          c.screenshotAfterClear = `${shotName(w, mode, locale, state, collapsed)}-afterclear.jpg`;
          await page.screenshot({ path: join(OUT, c.screenshotAfterClear), type: "jpeg", quality: 72 });
        }
        if (process.env.UX01B_OUT) {
          // UX-01d: the filter-row "Clear filters" control must behave the same (focus to search).
          await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
          await page.locator(".admin-state").waitFor();
          const rowClear = page.locator(".admin-order-filters > button").last();
          c.rowClearFound = (await rowClear.count()) > 0;
          if (c.rowClearFound) {
            await rowClear.focus();
            await page.keyboard.press("Enter");
            await page.locator(".inventory-card").first().waitFor();
            c.afterRowClear = await focusInfo();
          }
        }
      }
      if (state === "error") {
        await page.locator(".admin-state button").focus();
        await page.keyboard.press("Enter");
        c.afterRetryLoader = await page.locator(".admin-loading-center").waitFor({ timeout: 3000 }).then(() => true).catch(() => false);
      }
      c.pageErrors = errors;
      results.cases.push(c);
      await page.close();
    }
  }
} finally {
  await browser.close();
  const file = process.env.UX01B_RESULT ?? (ONLY.length ? `measurements-${ONLY.join("-")}.json` : "measurements.json");
  writeFileSync(join(OUT, file), JSON.stringify(results, null, 2));
  console.log(`cases: ${results.cases.length}`);
}
