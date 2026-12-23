// Mockup (left) and the real build (right) at the same CSS width, cropped to the top `height` px.
//   node side-by-side.mjs <out.png> <cssWidth> <height> <mockup.png> <real.png> [left label] [right label]
// Mockup shots are 2x (mockup.mjs), real shots are 1x CSS (capture.mjs); both are drawn at cssWidth.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const [out, width, height, left, right, leftLabel = "Approved mockup", rightLabel = "Real build"] = process.argv.slice(2);
const W = Number(width), H = Number(height);
const uri = file => `data:image/png;base64,${readFileSync(file).toString("base64")}`;
const panel = (src, label) => `<figure><figcaption>${label}</figcaption><div class="crop"><img src="${src}"></div></figure>`;
const html = `<!doctype html><style>
  body { margin: 0; padding: 16px; background: #e9eef5; font: 600 14px/1.3 system-ui, sans-serif; color: #0a1b3d; display: flex; gap: 16px; }
  figure { margin: 0; } figcaption { margin-bottom: 8px; }
  .crop { width: ${W}px; height: ${H}px; overflow: hidden; background: #fff; box-shadow: 0 2px 10px rgb(10 27 61 / 15%); }
  img { display: block; width: ${W}px; }
</style>${panel(uri(left), leftLabel)}${panel(uri(right), rightLabel)}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W * 2 + 48, height: H + 56 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log("side-by-side ->", out);
