// Screenshots of the APPROVED mockup's Track Order and Contact screens, for side-by-side
// comparison with the real build. Opens docs/design/mobile-redesign/index.html from disk.
//   node docs/qa/REDESIGN-SUPPORT-PAGES/tools/mockup.mjs [outDir] [sizes e.g. 320x568,390x844]
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const out = process.argv[2] ?? join(tmpdir(), "jojo-support", "mockup");
const sizes = (process.argv[3] ?? "320x568,390x844,820x1180").split(",").map(s => s.split("x").map(Number));
const url = pathToFileURL(resolve("docs/design/mobile-redesign/index.html")).href + "?app";
const screens = {
  track: "#/track",
  "track-result": "#/track?no=JU-10428",
  contact: "#/contact",
  "contact-report": "#/contact?open=report",
  "contact-where": "#/contact?open=where",
};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const lang of ["en", "sw"]) for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 1024, hasTouch: w < 1024, reducedMotion: "reduce" });
  await context.addInitScript(([l]) => { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: "a", reduce: true })); }, [lang]);
  const page = await context.newPage();
  for (const [name, hash] of Object.entries(screens)) {
    await page.goto(url + hash);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(out, `${name}-${lang}-${w}.png`), fullPage: true });
  }
  await context.close();
}
await browser.close();
console.log("mockup screens ->", out);
