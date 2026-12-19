// Item 29, measured from the PAINTED track (".showroom-step-line i"). Server on :3005.
//   node docs/qa/SF-HOME-A/ordering.mjs <frames|recheck>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = "http://localhost:3005";
const mode = process.argv[2] ?? "frames";
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (tag, name, value, ok = true) => { results.push({ item: 29, tag, name, value, ok }); console.log(ok ? "ok  " : "FAIL", tag, name, JSON.stringify(value)); };
const VIEWPORTS = [[390, 844], [768, 1024], [1440, 800], [1440, 900], [1440, 1200]];

async function jpeg(page, name) {
  const path = join(frames, name + ".jpg");
  for (const quality of [55, 42, 32, 24]) { await page.screenshot({ path, type: "jpeg", quality }); if (statSync(path).size < 150 * 1024) return; }
}

const browser = await chromium.launch();
for (const locale of mode === "frames" ? ["en", "sw"] : ["en", "sw"]) for (const [width, height] of VIEWPORTS) {
  const tag = `${width}x${height}-${locale}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  try {
    await page.goto(base + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
    const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
    if (await gate.count()) await gate.first().click().catch(() => {});
    await page.waitForTimeout(600);
    const geo = await page.evaluate(() => {
      const t = document.querySelector(".showroom-order-steps .showroom-step-line i").getBoundingClientRect();
      const wrap = document.querySelector(".showroom-order-steps .showroom-step-line").getBoundingClientRect();
      const s = document.querySelector("#how-ordering-works").getBoundingClientRect();
      return { trackTop: t.top + scrollY, trackH: t.height, trackW: t.width, wrapTop: wrap.top + scrollY, sectionBottom: s.bottom + scrollY };
    });
    const read = () => page.evaluate(() => {
      const list = document.querySelector(".showroom-order-steps");
      const lis = [...list.querySelectorAll("li")];
      const track = list.querySelector(".showroom-step-line i").getBoundingClientRect();
      const closing = document.querySelector(".showroom-closing")?.getBoundingClientRect();
      const fills = lis.map((l) => +(l.style.getPropertyValue("--fill") || "1"));
      return { scrollY: Math.round(scrollY), trackTop: Math.round(track.top * 10) / 10, vh: innerHeight, progress: +(list.style.getPropertyValue("--order-progress") || "NaN"), upcoming: lis.filter((l) => l.hasAttribute("data-upcoming")).length, firstConnectorFill: fills[0], lastUpcoming: lis.at(-1).hasAttribute("data-upcoming"), closingTop: closing ? Math.round(closing.top) : null, sectionBottom: Math.round(document.querySelector("#how-ordering-works").getBoundingClientRect().bottom) };
    });
    // Layout can shift after load (pinned sections size themselves), so every stop is placed by measuring the live position, never from a stale document offset.
    const place = async (which, target) => {
      for (let i = 0; i < 6; i++) {
        const cur = await page.evaluate((w) => (w === "track" ? document.querySelector(".showroom-order-steps .showroom-step-line i") : document.querySelector("#how-ordering-works")).getBoundingClientRect()[w === "track" ? "top" : "bottom"], which);
        const delta = cur - target;
        if (Math.abs(delta) < 0.6) break;
        await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: "instant" }), delta);
        await page.waitForTimeout(250);
      }
      await page.waitForTimeout(300);
      return read();
    };
    const vh = height;
    const painted = await page.evaluate(() => { const i = document.querySelector(".showroom-order-steps .showroom-step-line i"); const cs = getComputedStyle(i); return { h: cs.height, w: cs.width }; });
    note(tag, "painted track measured (2px bar)", painted, true);
    await place("track", vh + 400);
    const below = await place("track", vh + 10);
    const edge = await place("track", vh - 2);
    const visible = await place("track", vh - 24);
    note(tag, "first visible frame shows 0% (track just visible, nothing filled)", { below, edge, visible }, [below, edge, visible].every((s) => s.progress === 0 && s.upcoming === 5 && s.firstConnectorFill === 0));
    if (locale === "en") await jpeg(page, `item29-${tag}-first-visible`);
    const distance = visible.sectionBottom - visible.trackTop - 24;
    const first = await place("track", vh - 24 - 0.05 * distance);
    note(tag, "progress starts once the track is visible", { trackTop: first.trackTop, progress: first.progress }, first.progress > 0 && first.trackTop < vh - 24);
    const quarter = await place("track", vh - 24 - 0.25 * distance);
    const half = await place("track", vh - 24 - 0.5 * distance);
    note(tag, "rises monotonically", [first.progress, quarter.progress, half.progress], first.progress < quarter.progress && quarter.progress < half.progress);
    const full = await place("section", vh);
    note(tag, "100% when the whole section is in view, blue band starts below", { scrollY: full.scrollY, trackTop: full.trackTop, progress: full.progress, upcoming: full.upcoming, lastUpcoming: full.lastUpcoming, sectionBottom: full.sectionBottom, closingTop: full.closingTop, vh: full.vh }, full.progress === 1 && full.upcoming === 0 && !full.lastUpcoming && full.sectionBottom <= vh + 1 && full.closingTop >= vh - 2);
    if (locale === "en") await jpeg(page, `item29-${tag}-fully-in-view`);
  } catch (error) { note(tag, "run", String(error).slice(0, 300), false); }
  await context.close();
}
writeFileSync(join(here, `results-item29-${mode}.json`), JSON.stringify({ base, results }, null, 2));
await browser.close();
console.log(`\n${results.length} checks, ${results.filter((r) => !r.ok).length} failed`);
